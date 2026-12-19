const Donor = require('../models/Donor');
const BloodRequest = require('../models/BloodRequest');
const Appointment = require('../models/Appointment');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const { getCache, setCache, deleteCacheByPattern } = require('../services/redisService');
const { getCompatibleDonorGroups, calculateHaversineDistanceKm } = require('../utils/bloodCompatibility');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const maskPhone = (phone = '') => {
  if (phone.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, phone.length - 4))}${phone.slice(-4)}`;
};

const sanitizeDonorPublic = (donorDoc, distanceKm = null) => ({
  id: donorDoc._id,
  name: donorDoc.user?.name || 'Verified Donor',
  bloodGroup: donorDoc.bloodGroup,
  city: donorDoc.city,
  state: donorDoc.state,
  isAvailable: donorDoc.isAvailable,
  totalDonations: donorDoc.totalDonations,
  nextEligibleDate: donorDoc.nextEligibleDate,
  distanceKm,
  // Never expose donor phone/email/exact street address publicly
  contactProtected: true,
});

const searchDonors = asyncHandler(async (req, res) => {
  const { bloodGroup, city, availableOnly = 'true', compatible = 'true', lat, lng, radiusKm = 50 } = req.query;

  const cacheKey = `donors:search:${bloodGroup || 'all'}:${(city || '').toLowerCase()}:${availableOnly}:${compatible}:${lat || ''}:${lng || ''}:${radiusKm}`;
  const cached = await getCache(cacheKey);
  if (cached.hit) {
    return sendSuccess(res, {
      message: 'Donors fetched from cache.',
      data: cached.value,
      meta: { cache: 'HIT' },
    });
  }

  const query = {};
  if (bloodGroup) {
    query.bloodGroup =
      compatible === 'true' ? { $in: getCompatibleDonorGroups(bloodGroup) } : bloodGroup;
  }
  if (availableOnly === 'true') {
    query.isAvailable = true;
    query.$or = [{ nextEligibleDate: null }, { nextEligibleDate: { $lte: new Date() } }];
  }
  if (city) {
    query.city = new RegExp(city.trim(), 'i');
  }

  const parsedLat = lat !== undefined ? Number(lat) : null;
  const parsedLng = lng !== undefined ? Number(lng) : null;
  if (parsedLat !== null && parsedLng !== null && !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
    query.location = {
      $geoWithin: {
        $centerSphere: [[parsedLng, parsedLat], Number(radiusKm) / 6378.1],
      },
    };
  }

  const donors = await Donor.find(query)
    .populate({
      path: 'user',
      select: 'name isActive isBlocked',
      match: { isActive: true, isBlocked: false },
    })
    .limit(100)
    .lean();

  const results = donors
    .filter((d) => Boolean(d.user))
    .map((d) => {
      let distanceKm = null;
      if (parsedLat !== null && parsedLng !== null && d.location?.coordinates?.length === 2) {
        distanceKm = calculateHaversineDistanceKm(
          parsedLat,
          parsedLng,
          d.location.coordinates[1],
          d.location.coordinates[0]
        );
      }
      return sanitizeDonorPublic(d, distanceKm);
    })
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      return b.totalDonations - a.totalDonations;
    });

  await setCache(cacheKey, results, 90);

  return sendSuccess(res, {
    message: 'Available donors retrieved.',
    data: results,
    meta: { cache: 'MISS', total: results.length },
  });
});

const getDonorById = asyncHandler(async (req, res) => {
  const donor = await Donor.findById(req.params.id).populate('user', 'name email phone isActive isBlocked');
  if (!donor || !donor.user || donor.user.isBlocked) {
    throw new AppError('Donor not found.', 404);
  }

  const isSelf = req.user && String(req.user._id) === String(donor.user._id);
  const isAdmin = req.user && req.user.role === 'admin';

  let hasAuthorizedAcceptedRequest = false;
  if (req.user && (req.user.role === 'patient' || req.user.role === 'hospital')) {
    const acceptedRequest = await BloodRequest.findOne({
      requesterUser: req.user._id,
      matchedDonors: {
        $elemMatch: { donor: donor._id, responseStatus: 'Accepted' },
      },
    });
    hasAuthorizedAcceptedRequest = Boolean(acceptedRequest && donor.consentToShareContactOnAcceptance);
  }

  if (isSelf || isAdmin || hasAuthorizedAcceptedRequest) {
    return sendSuccess(res, {
      data: {
        id: donor._id,
        name: donor.user.name,
        email: donor.user.email,
        phone: donor.user.phone,
        bloodGroup: donor.bloodGroup,
        age: donor.age,
        gender: donor.gender,
        weightKg: donor.weightKg,
        hemoglobinLevel: donor.hemoglobinLevel,
        city: donor.city,
        state: donor.state,
        address: donor.address,
        isAvailable: donor.isAvailable,
        lastDonationDate: donor.lastDonationDate,
        nextEligibleDate: donor.nextEligibleDate,
        totalDonations: donor.totalDonations,
      },
    });
  }

  return sendSuccess(res, {
    data: {
      ...sanitizeDonorPublic(donor),
      maskedPhone: maskPhone(donor.user.phone),
    },
  });
});

const getMyDonorDashboard = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id }).populate('user', 'name email phone city state');
  if (!donor) {
    throw new AppError('Donor profile not found.', 404);
  }

  const [lng, lat] = donor.location?.coordinates || [77.209, 28.6139];

  const [matchedRequests, nearbyOpenRequests, appointments, donations, unreadNotifications] =
    await Promise.all([
      BloodRequest.find({
        'matchedDonors.donor': donor._id,
        status: { $nin: ['Cancelled', 'Expired'] },
      })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      BloodRequest.find({
        status: { $in: ['Pending', 'Matched', 'Partially_Fulfilled'] },
        bloodGroup: { $in: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
        location: {
          $geoWithin: {
            $centerSphere: [[lng, lat], 50 / 6378.1],
          },
        },
      })
        .sort({ urgency: 1, createdAt: -1 })
        .limit(15)
        .lean(),
      Appointment.find({ donor: donor._id })
        .populate('hospital', 'name city address phone')
        .sort({ scheduledDate: -1 })
        .limit(15)
        .lean(),
      Donation.find({ donor: donor._id })
        .populate('hospital', 'name city')
        .sort({ donationDate: -1 })
        .limit(20)
        .lean(),
      Notification.countDocuments({ recipientUser: req.user._id, isRead: false }),
    ]);

  const pendingRequests = matchedRequests.filter((r) =>
    r.matchedDonors.some((m) => String(m.donor) === String(donor._id) && m.responseStatus === 'Pending')
  );
  const acceptedRequests = matchedRequests.filter((r) =>
    r.matchedDonors.some((m) => String(m.donor) === String(donor._id) && m.responseStatus === 'Accepted')
  );

  return sendSuccess(res, {
    data: {
      donor,
      stats: {
        totalDonations: donor.totalDonations,
        isAvailable: donor.isAvailable,
        bloodGroup: donor.bloodGroup,
        nextEligibleDate: donor.nextEligibleDate,
        pendingRequestsCount: pendingRequests.length,
        acceptedRequestsCount: acceptedRequests.length,
        upcomingAppointmentsCount: appointments.filter((a) => a.status === 'Scheduled').length,
        unreadNotifications,
      },
      pendingRequests,
      acceptedRequests,
      nearbyRequests: nearbyOpenRequests,
      appointments,
      donations,
    },
  });
});

const updateDonorProfile = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) {
    throw new AppError('Donor profile not found.', 404);
  }

  const allowedDonorFields = [
    'bloodGroup',
    'age',
    'gender',
    'weightKg',
    'hemoglobinLevel',
    'address',
    'city',
    'state',
    'medicalNotes',
    'consentToShareContactOnAcceptance',
  ];

  allowedDonorFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      donor[field] = req.body[field];
    }
  });

  if (req.body.lat !== undefined && req.body.lng !== undefined) {
    donor.location = {
      type: 'Point',
      coordinates: [Number(req.body.lng), Number(req.body.lat)],
    };
  } else if (Array.isArray(req.body.coordinates) && req.body.coordinates.length === 2) {
    donor.location = {
      type: 'Point',
      coordinates: [Number(req.body.coordinates[0]), Number(req.body.coordinates[1])],
    };
  }

  if (req.body.name || req.body.phone) {
    if (req.body.name) req.user.name = req.body.name;
    if (req.body.phone) req.user.phone = req.body.phone;
    await req.user.save();
  }

  await donor.save();
  await deleteCacheByPattern('donors:*');

  return sendSuccess(res, {
    message: 'Donor profile updated successfully.',
    data: donor,
  });
});

const toggleAvailability = asyncHandler(async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) {
    throw new AppError('Donor profile not found.', 404);
  }

  donor.isAvailable =
    typeof req.body.isAvailable === 'boolean' ? req.body.isAvailable : !donor.isAvailable;
  await donor.save();
  await deleteCacheByPattern('donors:*');

  return sendSuccess(res, {
    message: `Availability updated to ${donor.isAvailable ? 'Available' : 'Unavailable'}.`,
    data: { isAvailable: donor.isAvailable },
  });
});

module.exports = {
  searchDonors,
  getDonorById,
  getMyDonorDashboard,
  updateDonorProfile,
  toggleAvailability,
};
