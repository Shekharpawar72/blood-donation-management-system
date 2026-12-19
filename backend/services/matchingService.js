const Donor = require('../models/Donor');
const EligibilityConfig = require('../models/EligibilityConfig');
const { getCache, setCache } = require('./redisService');
const {
  getCompatibleDonorGroups,
  calculateHaversineDistanceKm,
} = require('../utils/bloodCompatibility');

const ELIGIBILITY_CACHE_KEY = 'config:eligibility';

const getEligibilityConfig = async () => {
  const cached = await getCache(ELIGIBILITY_CACHE_KEY);
  if (cached.hit && cached.value) return cached.value;

  let config = await EligibilityConfig.findOne({ key: 'default' }).lean();
  if (!config) {
    config = await EligibilityConfig.create({ key: 'default' });
    config = config.toObject();
  }
  await setCache(ELIGIBILITY_CACHE_KEY, config, 300);
  return config;
};

const isDonorMedicallyEligible = (donor, config) => {
  if (!donor || !donor.isAvailable) return false;
  if (donor.age < config.minAge || donor.age > config.maxAge) return false;
  if (donor.weightKg < config.minWeightKg) return false;

  const minHb =
    donor.gender === 'Male'
      ? config.minHemoglobinMale
      : donor.gender === 'Female'
      ? config.minHemoglobinFemale
      : config.minHemoglobinDefault;
  if (typeof donor.hemoglobinLevel === 'number' && donor.hemoglobinLevel < minHb) {
    return false;
  }

  if (donor.nextEligibleDate && new Date(donor.nextEligibleDate) > new Date()) {
    return false;
  }
  return true;
};

/**
 * Smart Blood Donor Matching Algorithm:
 * 1. Identify RBC-compatible blood groups.
 * 2. Filter active, unblocked, available, medically eligible donors.
 * 3. Search within initial radius using geospatial query + exact Haversine distance.
 * 4. Sort ascending by distance.
 * 5. Automatically expand search radius (e.g. 25km -> 50km -> 100km) if matches < unitsRequired.
 */
const findSmartMatchedDonors = async ({
  bloodGroup,
  coordinates, // [lng, lat]
  unitsRequired = 1,
  initialRadiusKm = null,
  excludeUserId = null,
}) => {
  const config = await getEligibilityConfig();
  const compatibleGroups = getCompatibleDonorGroups(bloodGroup);

  if (!compatibleGroups.length) {
    return { matches: [], radiusUsedKm: 0, expansionRounds: 0, compatibleGroups: [] };
  }

  const [targetLng, targetLat] = Array.isArray(coordinates) && coordinates.length === 2
    ? coordinates
    : [77.209, 28.6139];

  const startRadius = initialRadiusKm || config.defaultSearchRadiusKm || 25;
  const maxRadius = config.maxSearchRadiusKm || 100;

  // Build progressive radius expansion stages
  const radiusStages = [...new Set([startRadius, Math.min(startRadius * 2, maxRadius), maxRadius])]
    .filter((r) => r >= startRadius)
    .sort((a, b) => a - b);

  const now = new Date();
  let finalMatches = [];
  let radiusUsedKm = startRadius;
  let expansionRounds = 0;

  for (let i = 0; i < radiusStages.length; i += 1) {
    const radiusKm = radiusStages[i];
    expansionRounds = i + 1;
    radiusUsedKm = radiusKm;

    const candidates = await Donor.find({
      bloodGroup: { $in: compatibleGroups },
      isAvailable: true,
      age: { $gte: config.minAge, $lte: config.maxAge },
      weightKg: { $gte: config.minWeightKg },
      $or: [{ nextEligibleDate: null }, { nextEligibleDate: { $lte: now } }],
      location: {
        $geoWithin: {
          $centerSphere: [[targetLng, targetLat], radiusKm / 6378.1],
        },
      },
    })
      .populate({
        path: 'user',
        select: 'name city state isActive isBlocked',
        match: { isActive: true, isBlocked: false },
      })
      .lean();

    const filteredWithDistance = [];
    for (const donor of candidates) {
      if (!donor.user) continue;
      if (excludeUserId && String(donor.user._id) === String(excludeUserId)) continue;
      if (!isDonorMedicallyEligible(donor, config)) continue;

      const [dLng, dLat] = donor.location?.coordinates || [];
      const distanceKm = calculateHaversineDistanceKm(targetLat, targetLng, dLat, dLng);
      if (distanceKm === null) continue;

      filteredWithDistance.push({
        donorId: donor._id,
        userId: donor.user._id,
        donorName: donor.user.name,
        bloodGroup: donor.bloodGroup,
        city: donor.city,
        state: donor.state,
        totalDonations: donor.totalDonations,
        distanceKm,
        radiusKm,
      });
    }

    filteredWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);
    finalMatches = filteredWithDistance;

    // Stop expanding if we found enough donors (aim for at least 3x units or >= 3 donors)
    if (finalMatches.length >= Math.max(unitsRequired * 2, 3)) {
      break;
    }
  }

  return {
    matches: finalMatches,
    radiusUsedKm,
    expansionRounds,
    compatibleGroups,
  };
};

module.exports = {
  ELIGIBILITY_CACHE_KEY,
  getEligibilityConfig,
  isDonorMedicallyEligible,
  findSmartMatchedDonors,
};
