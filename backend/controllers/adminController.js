const User = require('../models/User');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const Inventory = require('../models/Inventory');
const EligibilityConfig = require('../models/EligibilityConfig');
const { createNotification } = require('../services/notificationService');
const { ELIGIBILITY_CACHE_KEY, getEligibilityConfig } = require('../services/matchingService');
const { getCache, setCache, deleteCache, deleteCacheByPattern } = require('../services/redisService');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const getAdminDashboard = asyncHandler(async (req, res) => {
  const cached = await getCache('stats:admin_dashboard');
  if (cached.hit) {
    return sendSuccess(res, {
      data: cached.value,
      meta: { cache: 'HIT' },
    });
  }

  const now = new Date();
  const [
    totalUsers,
    totalDonors,
    totalPatients,
    totalHospitals,
    pendingHospitals,
    totalRequests,
    pendingRequests,
    completedDonations,
    inventoryDocs,
    recentRequests,
    recentDonations,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'patient' }),
    Hospital.countDocuments({ verificationStatus: 'approved' }),
    Hospital.find({ verificationStatus: 'pending' }).populate('user', 'name email phone').lean(),
    BloodRequest.countDocuments({}),
    BloodRequest.countDocuments({ status: { $in: ['Pending', 'Matched', 'Partially_Fulfilled'] } }),
    Donation.countDocuments({}),
    Inventory.find({ expiryDate: { $gt: now }, unitsAvailable: { $gt: 0 } }).lean(),
    BloodRequest.find({}).sort({ createdAt: -1 }).limit(10).lean(),
    Donation.find({})
      .populate('donorUser', 'name')
      .populate('hospital', 'name city')
      .sort({ donationDate: -1 })
      .limit(10)
      .lean(),
  ]);

  const bloodGroupAvailability = Object.fromEntries(BLOOD_GROUPS.map((bg) => [bg, 0]));
  inventoryDocs.forEach((doc) => {
    bloodGroupAvailability[doc.bloodGroup] =
      (bloodGroupAvailability[doc.bloodGroup] || 0) + doc.unitsAvailable;
  });

  const payload = {
    stats: {
      totalUsers,
      totalDonors,
      totalPatients,
      totalHospitals,
      pendingHospitalsCount: pendingHospitals.length,
      totalRequests,
      pendingRequests,
      completedDonations,
      totalInventoryUnits: Object.values(bloodGroupAvailability).reduce((a, b) => a + b, 0),
    },
    bloodGroupAvailability,
    pendingHospitals,
    recentRequests,
    recentDonations,
  };

  await setCache('stats:admin_dashboard', payload, 60);

  return sendSuccess(res, {
    data: payload,
    meta: { cache: 'MISS' },
  });
});

const getPublicOverviewStats = asyncHandler(async (req, res) => {
  const cached = await getCache('stats:public_overview');
  if (cached.hit) {
    return sendSuccess(res, { data: cached.value, meta: { cache: 'HIT' } });
  }

  const now = new Date();
  const [totalDonors, verifiedHospitals, completedDonations, activeRequests, inventoryDocs] =
    await Promise.all([
      Donor.countDocuments({}),
      Hospital.countDocuments({ verificationStatus: 'approved' }),
      Donation.countDocuments({}),
      BloodRequest.countDocuments({ status: { $in: ['Pending', 'Matched', 'Partially_Fulfilled'] } }),
      Inventory.find({ expiryDate: { $gt: now }, unitsAvailable: { $gt: 0 } }).lean(),
    ]);

  const availableBloodGroups = Object.fromEntries(BLOOD_GROUPS.map((bg) => [bg, 0]));
  inventoryDocs.forEach((item) => {
    availableBloodGroups[item.bloodGroup] =
      (availableBloodGroups[item.bloodGroup] || 0) + item.unitsAvailable;
  });

  const payload = {
    totalDonors,
    verifiedHospitals,
    completedDonations,
    activeRequests,
    availableBloodGroups,
  };

  await setCache('stats:public_overview', payload, 90);
  return sendSuccess(res, { data: payload, meta: { cache: 'MISS' } });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const query = {};
  if (role && role !== 'all') query.role = role;
  if (search) {
    query.$or = [
      { name: new RegExp(search.trim(), 'i') },
      { email: new RegExp(search.trim(), 'i') },
      { city: new RegExp(search.trim(), 'i') },
    ];
  }

  const users = await User.find(query).sort({ createdAt: -1 }).limit(150).lean();
  const hospitals = await Hospital.find({}).lean();
  const hospitalByUser = Object.fromEntries(hospitals.map((h) => [String(h.user), h]));

  const enriched = users.map((u) => ({
    ...u,
    hospitalProfile: hospitalByUser[String(u._id)] || null,
  }));

  return sendSuccess(res, { data: enriched });
});

const toggleBlockUser = asyncHandler(async (req, res) => {
  const { isBlocked, blockedReason = '' } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (user.role === 'admin') {
    throw new AppError('Administrator accounts cannot be blocked.', 400);
  }

  user.isBlocked = typeof isBlocked === 'boolean' ? isBlocked : !user.isBlocked;
  user.blockedReason = user.isBlocked ? blockedReason || 'Blocked by administrator' : '';
  await user.save();

  await Promise.all([deleteCacheByPattern('donors:*'), deleteCacheByPattern('stats:*')]);

  return sendSuccess(res, {
    message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully.`,
    data: user.toSafeObject(),
  });
});

const verifyHospital = asyncHandler(async (req, res) => {
  const { verificationStatus, rejectionReason = '' } = req.body;
  if (!['approved', 'rejected'].includes(verificationStatus)) {
    throw new AppError('verificationStatus must be approved or rejected.', 400);
  }

  const hospital = await Hospital.findById(req.params.id);
  if (!hospital) {
    throw new AppError('Hospital not found.', 404);
  }

  hospital.verificationStatus = verificationStatus;
  hospital.verifiedBy = req.user._id;
  hospital.verifiedAt = new Date();
  hospital.rejectionReason = verificationStatus === 'rejected' ? rejectionReason : '';
  await hospital.save();

  await createNotification({
    recipientUser: hospital.user,
    title:
      verificationStatus === 'approved'
        ? 'Hospital Verification Approved'
        : 'Hospital Verification Rejected',
    message:
      verificationStatus === 'approved'
        ? `${hospital.name} has been verified. You can now log in and manage blood inventory.`
        : `${hospital.name} verification was rejected${rejectionReason ? `: ${rejectionReason}` : '.'}`,
    type: 'HOSPITAL_VERIFICATION',
    relatedId: hospital._id,
    relatedModel: 'Hospital',
  });

  await Promise.all([deleteCacheByPattern('hospitals:*'), deleteCacheByPattern('stats:*')]);

  return sendSuccess(res, {
    message: `Hospital ${verificationStatus} successfully.`,
    data: hospital,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [monthlyDonations, requestsByGroup, requestsByUrgency, donorGroupCounts] = await Promise.all([
    Donation.aggregate([
      { $match: { donationDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$donationDate' }, month: { $month: '$donationDate' } },
          donations: { $sum: 1 },
          units: { $sum: '$unitsDonated' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    BloodRequest.aggregate([
      { $group: { _id: '$bloodGroup', count: { $sum: 1 }, totalUnits: { $sum: '$unitsRequired' } } },
    ]),
    BloodRequest.aggregate([{ $group: { _id: '$urgency', count: { $sum: 1 } } }]),
    Donor.aggregate([{ $group: { _id: '$bloodGroup', count: { $sum: 1 } } }]),
  ]);

  return sendSuccess(res, {
    data: {
      monthlyDonations,
      requestsByGroup,
      requestsByUrgency,
      donorGroupCounts,
    },
  });
});

const getEligibilitySettings = asyncHandler(async (req, res) => {
  const config = await getEligibilityConfig();
  return sendSuccess(res, { data: config });
});

const updateEligibilitySettings = asyncHandler(async (req, res) => {
  const allowed = [
    'minAge',
    'maxAge',
    'minWeightKg',
    'minHemoglobinMale',
    'minHemoglobinFemale',
    'minHemoglobinDefault',
    'donationCooldownDays',
    'defaultSearchRadiusKm',
    'maxSearchRadiusKm',
    'lowStockThresholdUnits',
    'expiryAlertDays',
  ];

  const update = { updatedBy: req.user._id };
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) update[field] = Number(req.body[field]);
  });

  const config = await EligibilityConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: update },
    { new: true, upsert: true, runValidators: true }
  );

  await deleteCache(ELIGIBILITY_CACHE_KEY);

  return sendSuccess(res, {
    message: 'Eligibility rules updated.',
    data: config,
  });
});

module.exports = {
  getAdminDashboard,
  getPublicOverviewStats,
  getAllUsers,
  toggleBlockUser,
  verifyHospital,
  getAnalytics,
  getEligibilitySettings,
  updateEligibilitySettings,
};
