const Hospital = require('../models/Hospital');
const Inventory = require('../models/Inventory');
const BloodRequest = require('../models/BloodRequest');
const Appointment = require('../models/Appointment');
const Donation = require('../models/Donation');
const DonationCamp = require('../models/DonationCamp');
const { getCache, setCache, deleteCacheByPattern } = require('../services/redisService');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const getHospitals = asyncHandler(async (req, res) => {
  const { city, bloodGroup } = req.query;
  const cacheKey = `hospitals:public:${(city || '').toLowerCase()}:${bloodGroup || 'all'}`;

  const cached = await getCache(cacheKey);
  if (cached.hit) {
    return sendSuccess(res, {
      message: 'Verified blood banks retrieved from cache.',
      data: cached.value,
      meta: { cache: 'HIT' },
    });
  }

  const query = { verificationStatus: 'approved' };
  if (city) query.city = new RegExp(city.trim(), 'i');

  const hospitals = await Hospital.find(query).sort({ name: 1 }).lean();
  const hospitalIds = hospitals.map((h) => h._id);

  const inventoryDocs = await Inventory.find({
    hospital: { $in: hospitalIds },
    unitsAvailable: { $gt: 0 },
    expiryDate: { $gt: new Date() },
  }).lean();

  const inventoryByHospital = {};
  inventoryDocs.forEach((item) => {
    const hId = String(item.hospital);
    if (!inventoryByHospital[hId]) {
      inventoryByHospital[hId] = {};
      BLOOD_GROUPS.forEach((bg) => {
        inventoryByHospital[hId][bg] = 0;
      });
    }
    inventoryByHospital[hId][item.bloodGroup] =
      (inventoryByHospital[hId][item.bloodGroup] || 0) + item.unitsAvailable;
  });

  let enriched = hospitals.map((h) => {
    const stockSummary = inventoryByHospital[String(h._id)] || Object.fromEntries(BLOOD_GROUPS.map((bg) => [bg, 0]));
    const totalUnits = Object.values(stockSummary).reduce((sum, u) => sum + u, 0);
    return {
      ...h,
      stockSummary,
      totalUnits,
    };
  });

  if (bloodGroup) {
    enriched = enriched.filter((h) => (h.stockSummary[bloodGroup] || 0) > 0);
  }

  await setCache(cacheKey, enriched, 120);

  return sendSuccess(res, {
    message: 'Verified blood banks retrieved.',
    data: enriched,
    meta: { cache: 'MISS', total: enriched.length },
  });
});

const getHospitalDashboard = asyncHandler(async (req, res) => {
  const hospital = req.hospital || (await Hospital.findOne({ user: req.user._id }));
  if (!hospital) {
    throw new AppError('Hospital profile not found.', 404);
  }

  const now = new Date();
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [inventoryItems, pendingRequests, appointments, donations, camps] = await Promise.all([
    Inventory.find({ hospital: hospital._id }).sort({ expiryDate: 1 }).lean(),
    BloodRequest.find({
      $or: [{ hospital: hospital._id }, { city: new RegExp(hospital.city, 'i') }],
      status: { $in: ['Pending', 'Matched', 'Accepted', 'Partially_Fulfilled'] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Appointment.find({ hospital: hospital._id })
      .populate('donorUser', 'name phone email')
      .populate('donor', 'bloodGroup age weightKg')
      .sort({ scheduledDate: 1 })
      .limit(30)
      .lean(),
    Donation.find({ hospital: hospital._id })
      .populate('donorUser', 'name')
      .sort({ donationDate: -1 })
      .limit(25)
      .lean(),
    DonationCamp.find({ hospital: hospital._id }).sort({ campDate: 1 }).lean(),
  ]);

  const groupWiseStock = Object.fromEntries(BLOOD_GROUPS.map((bg) => [bg, 0]));
  let totalStockUnits = 0;

  inventoryItems.forEach((item) => {
    if (new Date(item.expiryDate) > now && item.unitsAvailable > 0) {
      groupWiseStock[item.bloodGroup] = (groupWiseStock[item.bloodGroup] || 0) + item.unitsAvailable;
      totalStockUnits += item.unitsAvailable;
    }
  });

  const lowStockAlerts = BLOOD_GROUPS.filter((bg) => groupWiseStock[bg] <= 5).map((bg) => ({
    bloodGroup: bg,
    unitsAvailable: groupWiseStock[bg],
  }));

  const expiryAlerts = inventoryItems.filter(
    (item) =>
      item.unitsAvailable > 0 &&
      new Date(item.expiryDate) <= sevenDaysLater &&
      new Date(item.expiryDate) > now
  );

  return sendSuccess(res, {
    data: {
      hospital,
      stats: {
        totalStockUnits,
        pendingRequestsCount: pendingRequests.length,
        upcomingAppointmentsCount: appointments.filter((a) => a.status === 'Scheduled').length,
        completedDonationsCount: donations.length,
        lowStockAlertCount: lowStockAlerts.length,
        expiryAlertCount: expiryAlerts.length,
      },
      groupWiseStock,
      lowStockAlerts,
      expiryAlerts,
      inventoryItems,
      pendingRequests,
      appointments,
      donations,
      camps,
    },
  });
});

const updateHospitalProfile = asyncHandler(async (req, res) => {
  const hospital = req.hospital || (await Hospital.findOne({ user: req.user._id }));
  if (!hospital) {
    throw new AppError('Hospital profile not found.', 404);
  }

  const allowed = ['name', 'phone', 'address', 'city', 'state', 'operatingHours', 'bedCount', 'hasBloodBank'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) hospital[field] = req.body[field];
  });

  if (req.body.lat !== undefined && req.body.lng !== undefined) {
    hospital.location = {
      type: 'Point',
      coordinates: [Number(req.body.lng), Number(req.body.lat)],
    };
  }

  await hospital.save();
  await deleteCacheByPattern('hospitals:*');

  return sendSuccess(res, {
    message: 'Hospital profile updated.',
    data: hospital,
  });
});

const createDonationCamp = asyncHandler(async (req, res) => {
  const hospital = req.hospital;
  const { title, description, campDate, startTime, endTime, venue, city, targetUnits } = req.body;

  if (!title || !campDate || !venue) {
    throw new AppError('Camp title, date, and venue are required.', 400);
  }

  const camp = await DonationCamp.create({
    hospital: hospital._id,
    title,
    description: description || '',
    campDate,
    startTime: startTime || '09:00 AM',
    endTime: endTime || '04:00 PM',
    venue,
    city: city || hospital.city,
    location: hospital.location,
    targetUnits: targetUnits ? Number(targetUnits) : 50,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Blood donation camp scheduled successfully.',
    data: camp,
  });
});

const getDonationCamps = asyncHandler(async (req, res) => {
  const camps = await DonationCamp.find({ status: { $in: ['Upcoming', 'Ongoing'] } })
    .populate('hospital', 'name city address phone')
    .sort({ campDate: 1 })
    .limit(50)
    .lean();

  return sendSuccess(res, { data: camps });
});

const registerForCamp = asyncHandler(async (req, res) => {
  const camp = await DonationCamp.findById(req.params.id);
  if (!camp) {
    throw new AppError('Donation camp not found.', 404);
  }
  const alreadyRegistered = camp.registeredDonors.some((id) => String(id) === String(req.user._id));
  if (alreadyRegistered) {
    throw new AppError('You are already registered for this donation camp.', 409);
  }
  camp.registeredDonors.push(req.user._id);
  await camp.save();

  return sendSuccess(res, {
    message: 'Registered for blood donation camp successfully.',
    data: camp,
  });
});

module.exports = {
  getHospitals,
  getHospitalDashboard,
  updateHospitalProfile,
  createDonationCamp,
  getDonationCamps,
  registerForCamp,
};
