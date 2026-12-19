const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const { findSmartMatchedDonors } = require('../services/matchingService');
const { createNotification, notifyManyUsers, emitToUser } = require('../services/notificationService');
const { deleteCacheByPattern } = require('../services/redisService');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const createBloodRequest = asyncHandler(async (req, res) => {
  const {
    patientName,
    patientAge,
    bloodGroup,
    unitsRequired,
    urgency,
    hospitalName,
    contactPhone,
    address = '',
    city,
    reason = '',
    coordinates,
    lat,
    lng,
    initialRadiusKm,
  } = req.body;

  if (req.user.role === 'hospital' && (!req.hospital || req.hospital.verificationStatus !== 'approved')) {
    throw new AppError('Only verified hospitals can create hospital blood requests.', 403);
  }

  let geoCoords = [77.209, 28.6139];
  if (Array.isArray(coordinates) && coordinates.length === 2) {
    geoCoords = [Number(coordinates[0]), Number(coordinates[1])];
  } else if (lat !== undefined && lng !== undefined) {
    geoCoords = [Number(lng), Number(lat)];
  } else if (req.hospital?.location?.coordinates?.length === 2) {
    geoCoords = req.hospital.location.coordinates;
  }

  const requesterRole = req.user.role === 'hospital' ? 'hospital' : 'patient';

  // Run Smart Blood Donor Matching Algorithm
  const matchingResult = await findSmartMatchedDonors({
    bloodGroup,
    coordinates: geoCoords,
    unitsRequired: Number(unitsRequired),
    initialRadiusKm: initialRadiusKm ? Number(initialRadiusKm) : null,
    excludeUserId: req.user._id,
  });

  const matchedDonorsPayload = matchingResult.matches.slice(0, 25).map((m) => ({
    donor: m.donorId,
    user: m.userId,
    distanceKm: m.distanceKm,
    radiusKm: m.radiusKm,
    responseStatus: 'Pending',
  }));

  const bloodRequest = await BloodRequest.create({
    requesterUser: req.user._id,
    requesterRole,
    hospital: req.hospital?._id || null,
    patientName,
    patientAge: patientAge ? Number(patientAge) : null,
    bloodGroup,
    unitsRequired: Number(unitsRequired),
    urgency,
    hospitalName,
    contactPhone,
    address,
    city,
    reason,
    location: { type: 'Point', coordinates: geoCoords },
    status: matchedDonorsPayload.length > 0 ? 'Matched' : 'Pending',
    matchedDonors: matchedDonorsPayload,
    searchRadiusKm: matchingResult.radiusUsedKm,
    expansionRound: matchingResult.expansionRounds,
  });

  // Notify matched donors in real time via Socket.IO + persistent MongoDB notification
  if (matchedDonorsPayload.length > 0) {
    await notifyManyUsers(
      matchedDonorsPayload.map((m) => m.user),
      () => ({
        title: `${urgency} Blood Alert: ${bloodGroup} Needed`,
        message: `${unitsRequired} unit(s) of ${bloodGroup} needed at ${hospitalName}, ${city}.`,
        type: 'DONOR_ALERT',
        relatedId: bloodRequest._id,
        relatedModel: 'BloodRequest',
        metadata: {
          bloodGroup,
          urgency,
          city,
          hospitalName,
        },
      })
    );
  }

  await deleteCacheByPattern('stats:*');

  return sendSuccess(res, {
    statusCode: 201,
    message:
      matchedDonorsPayload.length > 0
        ? `Blood request created and ${matchedDonorsPayload.length} compatible nearby donor(s) alerted.`
        : 'Blood request created. No eligible nearby donors found yet; you can expand search radius.',
    data: {
      request: bloodRequest,
      matchingSummary: {
        compatibleBloodGroups: matchingResult.compatibleGroups,
        matchedCount: matchedDonorsPayload.length,
        radiusUsedKm: matchingResult.radiusUsedKm,
        expansionRounds: matchingResult.expansionRounds,
      },
    },
  });
});

const getBloodRequests = asyncHandler(async (req, res) => {
  const { status, bloodGroup, urgency, scope } = req.query;
  const query = {};

  if (status) query.status = status;
  if (bloodGroup) query.bloodGroup = bloodGroup;
  if (urgency) query.urgency = urgency;

  if (req.user.role === 'patient') {
    query.requesterUser = req.user._id;
  } else if (req.user.role === 'hospital') {
    if (scope === 'mine') {
      query.requesterUser = req.user._id;
    } else if (scope !== 'all') {
      query.$or = [
        { requesterUser: req.user._id },
        { status: { $in: ['Pending', 'Matched', 'Partially_Fulfilled'] } },
      ];
    }
  } else if (req.user.role === 'donor') {
    const donor = await Donor.findOne({ user: req.user._id });
    if (scope === 'matched' && donor) {
      query['matchedDonors.donor'] = donor._id;
    } else {
      query.status = query.status || { $in: ['Pending', 'Matched', 'Partially_Fulfilled'] };
    }
  }

  const requests = await BloodRequest.find(query)
    .populate('requesterUser', 'name role city')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return sendSuccess(res, {
    data: requests,
  });
});

const getBloodRequestById = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id)
    .populate('requesterUser', 'name role email phone city')
    .populate({
      path: 'matchedDonors.donor',
      select: 'bloodGroup city state totalDonations consentToShareContactOnAcceptance',
    })
    .populate({
      path: 'matchedDonors.user',
      select: 'name phone email',
    })
    .lean();

  if (!request) {
    throw new AppError('Blood request not found.', 404);
  }

  const isRequester = String(request.requesterUser?._id) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  // Protect donor contact info unless requester/admin AND donor accepted with consent
  const sanitizedMatched = (request.matchedDonors || []).map((entry) => {
    const canRevealContact =
      isAdmin ||
      (isRequester &&
        entry.responseStatus === 'Accepted' &&
        entry.donor?.consentToShareContactOnAcceptance !== false);

    return {
      donorId: entry.donor?._id,
      userId: entry.user?._id,
      donorName: entry.user?.name || 'Verified Donor',
      bloodGroup: entry.donor?.bloodGroup,
      city: entry.donor?.city,
      distanceKm: entry.distanceKm,
      responseStatus: entry.responseStatus,
      notifiedAt: entry.notifiedAt,
      respondedAt: entry.respondedAt,
      phone: canRevealContact ? entry.user?.phone : undefined,
      email: canRevealContact ? entry.user?.email : undefined,
      contactProtected: !canRevealContact,
    };
  });

  return sendSuccess(res, {
    data: {
      ...request,
      matchedDonors: sanitizedMatched,
    },
  });
});

const respondToBloodRequest = asyncHandler(async (req, res) => {
  const { responseStatus } = req.body; // 'Accepted' | 'Rejected'
  if (!['Accepted', 'Rejected'].includes(responseStatus)) {
    throw new AppError('responseStatus must be Accepted or Rejected.', 400);
  }

  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) {
    throw new AppError('Donor profile not found.', 404);
  }

  const request = await BloodRequest.findById(req.params.id);
  if (!request) {
    throw new AppError('Blood request not found.', 404);
  }

  if (['Cancelled', 'Fulfilled', 'Expired'].includes(request.status)) {
    throw new AppError(`Cannot respond to a request with status "${request.status}".`, 400);
  }

  const existingMatch = request.matchedDonors.find(
    (m) => String(m.donor) === String(donor._id)
  );

  if (existingMatch) {
    existingMatch.responseStatus = responseStatus;
    existingMatch.respondedAt = new Date();
  } else {
    request.matchedDonors.push({
      donor: donor._id,
      user: req.user._id,
      distanceKm: 0,
      radiusKm: request.searchRadiusKm,
      responseStatus,
      respondedAt: new Date(),
    });
  }

  if (responseStatus === 'Accepted') {
    if (!request.acceptedByDonors.some((id) => String(id) === String(donor._id))) {
      request.acceptedByDonors.push(donor._id);
    }
    if (request.status === 'Pending' || request.status === 'Matched') {
      request.status = 'Accepted';
    }
  }

  await request.save();

  await createNotification({
    recipientUser: request.requesterUser,
    title:
      responseStatus === 'Accepted'
        ? `Donor Accepted ${request.bloodGroup} Request`
        : `Donor Declined ${request.bloodGroup} Request`,
    message:
      responseStatus === 'Accepted'
        ? `${req.user.name} (${donor.bloodGroup}) accepted your blood request for ${request.patientName}.`
        : `A matched donor was unavailable for ${request.patientName}. You can expand the search radius if needed.`,
    type: responseStatus === 'Accepted' ? 'REQUEST_ACCEPTED' : 'REQUEST_REJECTED',
    relatedId: request._id,
    relatedModel: 'BloodRequest',
    metadata: {
      donorId: donor._id,
      donorName: req.user.name,
      bloodGroup: donor.bloodGroup,
    },
  });

  emitToUser(request.requesterUser, 'request:updated', {
    requestId: request._id,
    status: request.status,
    responseStatus,
  });

  return sendSuccess(res, {
    message: `Blood request ${responseStatus.toLowerCase()} successfully.`,
    data: request,
  });
});

const updateBloodRequestStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['Pending', 'Matched', 'Accepted', 'Partially_Fulfilled', 'Fulfilled', 'Cancelled'];
  if (!allowed.includes(status)) {
    throw new AppError(`Invalid status. Allowed: ${allowed.join(', ')}`, 400);
  }

  const request = await BloodRequest.findById(req.params.id);
  if (!request) {
    throw new AppError('Blood request not found.', 404);
  }

  const isOwner = String(request.requesterUser) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to update this blood request.', 403);
  }

  request.status = status;
  await request.save();
  await deleteCacheByPattern('stats:*');

  return sendSuccess(res, {
    message: `Request status updated to ${status}.`,
    data: request,
  });
});

const expandSearchRadius = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) {
    throw new AppError('Blood request not found.', 404);
  }

  const isOwner = String(request.requesterUser) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Unauthorized to expand this request.', 403);
  }

  const nextRadius = Math.min((request.searchRadiusKm || 25) * 2, 150);
  const matchingResult = await findSmartMatchedDonors({
    bloodGroup: request.bloodGroup,
    coordinates: request.location.coordinates,
    unitsRequired: request.unitsRequired,
    initialRadiusKm: nextRadius,
    excludeUserId: request.requesterUser,
  });

  const existingDonorIds = new Set(request.matchedDonors.map((m) => String(m.donor)));
  const newlyMatched = matchingResult.matches.filter((m) => !existingDonorIds.has(String(m.donorId)));

  newlyMatched.slice(0, 20).forEach((m) => {
    request.matchedDonors.push({
      donor: m.donorId,
      user: m.userId,
      distanceKm: m.distanceKm,
      radiusKm: nextRadius,
      responseStatus: 'Pending',
    });
  });

  request.searchRadiusKm = matchingResult.radiusUsedKm;
  request.expansionRound += 1;
  if (request.matchedDonors.length > 0 && request.status === 'Pending') {
    request.status = 'Matched';
  }
  await request.save();

  if (newlyMatched.length > 0) {
    await notifyManyUsers(
      newlyMatched.slice(0, 20).map((m) => m.userId),
      () => ({
        title: `Expanded Urgent Alert: ${request.bloodGroup} Needed`,
        message: `${request.unitsRequired} unit(s) needed at ${request.hospitalName}, ${request.city}.`,
        type: 'DONOR_ALERT',
        relatedId: request._id,
        relatedModel: 'BloodRequest',
      })
    );
  }

  return sendSuccess(res, {
    message: `Search expanded to ${request.searchRadiusKm} km. ${newlyMatched.length} additional donor(s) notified.`,
    data: {
      request,
      newlyNotifiedCount: newlyMatched.length,
    },
  });
});

const getNearbyDonorsForRequest = asyncHandler(async (req, res) => {
  const { bloodGroup, lat = 28.6139, lng = 77.209, radiusKm = 25, unitsRequired = 1 } = req.query;
  if (!bloodGroup) {
    throw new AppError('bloodGroup query parameter is required.', 400);
  }

  const result = await findSmartMatchedDonors({
    bloodGroup,
    coordinates: [Number(lng), Number(lat)],
    unitsRequired: Number(unitsRequired),
    initialRadiusKm: Number(radiusKm),
    excludeUserId: req.user?._id,
  });

  return sendSuccess(res, {
    message: 'Compatible nearby donors calculated.',
    data: result,
  });
});

module.exports = {
  createBloodRequest,
  getBloodRequests,
  getBloodRequestById,
  respondToBloodRequest,
  updateBloodRequestStatus,
  expandSearchRadius,
  getNearbyDonorsForRequest,
};
