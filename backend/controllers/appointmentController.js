const crypto = require('crypto');
const QRCode = require('qrcode');
const Appointment = require('../models/Appointment');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const Donation = require('../models/Donation');
const Inventory = require('../models/Inventory');
const BloodRequest = require('../models/BloodRequest');
const { getEligibilityConfig } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');
const { deleteCacheByPattern } = require('../services/redisService');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const bookAppointment = asyncHandler(async (req, res) => {
  const { hospitalId, bloodRequestId = null, scheduledDate, timeSlot, notes = '' } = req.body;

  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) {
    throw new AppError('Donor profile not found.', 404);
  }

  if (donor.nextEligibleDate && new Date(donor.nextEligibleDate) > new Date()) {
    throw new AppError(
      `You are currently in your donation cooldown period. Next eligible date: ${new Date(
        donor.nextEligibleDate
      ).toDateString()}.`,
      400
    );
  }

  const hospital = await Hospital.findOne({ _id: hospitalId, verificationStatus: 'approved' });
  if (!hospital) {
    throw new AppError('Selected hospital was not found or is not verified.', 404);
  }

  const parsedDate = new Date(scheduledDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('Invalid scheduled date.', 400);
  }

  // Prevent duplicate active appointment for the same blood request or same slot
  if (bloodRequestId) {
    const existingForRequest = await Appointment.findOne({
      donor: donor._id,
      bloodRequest: bloodRequestId,
      status: { $in: ['Scheduled', 'Verified', 'Completed'] },
    });
    if (existingForRequest) {
      throw new AppError('You already have an appointment for this blood request.', 409);
    }
  }

  const dayStart = new Date(parsedDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(parsedDate);
  dayEnd.setHours(23, 59, 59, 999);

  const duplicateSlot = await Appointment.findOne({
    donor: donor._id,
    scheduledDate: { $gte: dayStart, $lte: dayEnd },
    timeSlot,
    status: { $in: ['Scheduled', 'Verified'] },
  });
  if (duplicateSlot) {
    throw new AppError('You already have an active appointment booked for this date and time slot.', 409);
  }

  const appointmentCode = `APT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const qrToken = crypto.randomBytes(16).toString('hex');
  const qrTokenHash = hashToken(qrToken);

  const qrPayload = JSON.stringify({ appointmentCode, qrToken });
  const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 2,
    color: { dark: '#1F2937', light: '#FFFFFF' },
  });

  const appointment = await Appointment.create({
    donor: donor._id,
    donorUser: req.user._id,
    hospital: hospital._id,
    bloodRequest: bloodRequestId || null,
    scheduledDate: parsedDate,
    timeSlot,
    appointmentCode,
    qrTokenHash,
    qrCodeDataUrl,
    notes,
  });

  await Promise.all([
    createNotification({
      recipientUser: req.user._id,
      title: 'Donation Appointment Confirmed',
      message: `Your appointment (${appointmentCode}) at ${hospital.name} on ${parsedDate.toDateString()} (${timeSlot}) is confirmed.`,
      type: 'APPOINTMENT_CONFIRMED',
      relatedId: appointment._id,
      relatedModel: 'Appointment',
    }),
    createNotification({
      recipientUser: hospital.user,
      title: 'New Donor Appointment Booked',
      message: `${req.user.name} (${donor.bloodGroup}) booked an appointment (${appointmentCode}) for ${parsedDate.toDateString()} at ${timeSlot}.`,
      type: 'APPOINTMENT_CONFIRMED',
      relatedId: appointment._id,
      relatedModel: 'Appointment',
    }),
  ]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Donation appointment booked with QR pass.',
    data: {
      appointment,
      qrVerificationPayload: qrPayload,
    },
  });
});

const getAppointments = asyncHandler(async (req, res) => {
  const query = {};
  if (req.user.role === 'donor') {
    query.donorUser = req.user._id;
  } else if (req.user.role === 'hospital') {
    query.hospital = req.hospital?._id;
  }

  const appointments = await Appointment.find(query)
    .populate('hospital', 'name city address phone')
    .populate('donorUser', 'name phone email')
    .populate('donor', 'bloodGroup age weightKg')
    .populate('bloodRequest', 'patientName bloodGroup urgency')
    .sort({ scheduledDate: -1 })
    .limit(100)
    .lean();

  return sendSuccess(res, { data: appointments });
});

const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['Scheduled', 'Verified', 'Cancelled', 'NoShow'];
  if (!allowed.includes(status)) {
    throw new AppError(
      `Invalid status. Use QR verification to mark an appointment Completed.`,
      400
    );
  }

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404);
  }

  const isDonorOwner = String(appointment.donorUser) === String(req.user._id);
  const isHospitalOwner = req.hospital && String(appointment.hospital) === String(req.hospital._id);

  if (!isDonorOwner && !isHospitalOwner && req.user.role !== 'admin') {
    throw new AppError('Unauthorized to update this appointment.', 403);
  }

  if (appointment.status === 'Completed') {
    throw new AppError('Completed appointments cannot be modified.', 400);
  }

  appointment.status = status;
  await appointment.save();

  return sendSuccess(res, {
    message: `Appointment status updated to ${status}.`,
    data: appointment,
  });
});

const verifyQrAndCompleteDonation = asyncHandler(async (req, res) => {
  const {
    appointmentCode,
    qrToken,
    qrPayload,
    unitsDonated = 1,
    hemoglobinAtDonation,
    bloodPressure = '120/80 mmHg',
    verifiedByStaffName = 'Authorized Blood Bank Staff',
    notes = '',
  } = req.body;

  let code = appointmentCode;
  let token = qrToken;

  if (qrPayload && (!code || !token)) {
    try {
      const parsed = typeof qrPayload === 'string' ? JSON.parse(qrPayload) : qrPayload;
      code = parsed.appointmentCode;
      token = parsed.qrToken;
    } catch {
      throw new AppError('Invalid QR payload JSON format.', 400);
    }
  }

  if (!code || !token) {
    throw new AppError('Both appointmentCode and qrToken (or valid qrPayload) are required.', 400);
  }

  const qrTokenHash = hashToken(token);

  // Atomic check-and-consume prevents duplicate completion or QR token reuse
  const appointment = await Appointment.findOneAndUpdate(
    {
      appointmentCode: code.trim(),
      hospital: req.hospital._id,
      qrTokenHash,
      qrTokenUsed: false,
      status: { $in: ['Scheduled', 'Verified'] },
    },
    {
      $set: {
        qrTokenUsed: true,
        status: 'Completed',
        qrVerifiedAt: new Date(),
        qrVerifiedBy: req.user._id,
      },
    },
    { new: true }
  );

  if (!appointment) {
    throw new AppError(
      'QR verification failed. Token may be invalid, belong to another hospital, or already used.',
      400
    );
  }

  const donor = await Donor.findById(appointment.donor).populate('user', 'name email');
  if (!donor) {
    throw new AppError('Associated donor record not found.', 404);
  }

  const config = await getEligibilityConfig();
  const cooldownDays = config.donationCooldownDays || 90;
  const now = new Date();
  const nextEligible = new Date(now.getTime() + cooldownDays * 24 * 60 * 60 * 1000);
  const units = Math.min(2, Math.max(1, Number(unitsDonated) || 1));

  const certificateNumber = `CERT-${now.getFullYear()}-${crypto
    .randomBytes(4)
    .toString('hex')
    .toUpperCase()}`;

  const donation = await Donation.create({
    donor: donor._id,
    donorUser: donor.user._id,
    hospital: req.hospital._id,
    bloodRequest: appointment.bloodRequest || null,
    appointment: appointment._id,
    bloodGroup: donor.bloodGroup,
    unitsDonated: units,
    donationDate: now,
    hemoglobinAtDonation: hemoglobinAtDonation ? Number(hemoglobinAtDonation) : donor.hemoglobinLevel,
    bloodPressure,
    verifiedByStaffName,
    certificateNumber,
    notes,
  });

  // Update donor history and next eligible date
  donor.totalDonations += 1;
  donor.lastDonationDate = now;
  donor.nextEligibleDate = nextEligible;
  if (hemoglobinAtDonation) donor.hemoglobinLevel = Number(hemoglobinAtDonation);
  await donor.save();

  // Add donated blood to hospital inventory with 35-day standard RBC shelf life
  const expiryDate = new Date(now.getTime() + 35 * 24 * 60 * 60 * 1000);
  const batchNumber = `DON-${appointment.appointmentCode}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  await Inventory.create({
    hospital: req.hospital._id,
    bloodGroup: donor.bloodGroup,
    componentType: 'Whole Blood',
    batchNumber,
    unitsAvailable: units,
    lowStockThreshold: config.lowStockThresholdUnits || 5,
    collectionDate: now,
    expiryDate,
    transactions: [
      {
        type: 'DONATION',
        unitsChange: units,
        previousUnits: 0,
        newUnits: units,
        reason: `Completed donation (${certificateNumber}) via ${appointment.appointmentCode}`,
        performedBy: req.user._id,
      },
    ],
  });

  // Update linked BloodRequest if present
  if (appointment.bloodRequest) {
    const reqDoc = await BloodRequest.findById(appointment.bloodRequest);
    if (reqDoc) {
      reqDoc.unitsFulfilled += units;
      reqDoc.status =
        reqDoc.unitsFulfilled >= reqDoc.unitsRequired ? 'Fulfilled' : 'Partially_Fulfilled';
      await reqDoc.save();
    }
  }

  await createNotification({
    recipientUser: donor.user._id,
    title: 'Donation Completed & Certificate Ready',
    message: `Thank you for donating ${units} unit(s) of ${donor.bloodGroup} at ${req.hospital.name}. Certificate #${certificateNumber} is ready.`,
    type: 'DONATION_COMPLETED',
    relatedId: donation._id,
    relatedModel: 'Donation',
    metadata: {
      certificateNumber,
      nextEligibleDate: nextEligible,
    },
  });

  await Promise.all([
    deleteCacheByPattern('hospitals:*'),
    deleteCacheByPattern('donors:*'),
    deleteCacheByPattern('stats:*'),
  ]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'QR verified and donation completed. Inventory and certificate generated.',
    data: {
      donation,
      nextEligibleDate: nextEligible,
      inventoryBatch: batchNumber,
    },
  });
});

const getMyDonations = asyncHandler(async (req, res) => {
  const query = req.user.role === 'hospital' ? { hospital: req.hospital?._id } : { donorUser: req.user._id };
  const donations = await Donation.find(query)
    .populate('hospital', 'name city address phone')
    .populate('donorUser', 'name email')
    .sort({ donationDate: -1 })
    .lean();

  return sendSuccess(res, { data: donations });
});

const getDonationCertificate = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id)
    .populate('hospital', 'name city state address licenseNumber phone')
    .populate('donorUser', 'name email')
    .populate('donor', 'bloodGroup');

  if (!donation) {
    throw new AppError('Donation record not found.', 404);
  }

  const isDonor = String(donation.donorUser?._id) === String(req.user._id);
  const isHospital = req.hospital && String(donation.hospital?._id) === String(req.hospital._id);
  if (!isDonor && !isHospital && req.user.role !== 'admin') {
    throw new AppError('Unauthorized to view this certificate.', 403);
  }

  return sendSuccess(res, {
    data: {
      certificateNumber: donation.certificateNumber,
      donorName: donation.donorUser?.name,
      bloodGroup: donation.bloodGroup,
      unitsDonated: donation.unitsDonated,
      donationDate: donation.donationDate,
      hospitalName: donation.hospital?.name,
      hospitalCity: donation.hospital?.city,
      hospitalLicense: donation.hospital?.licenseNumber,
      verifiedByStaffName: donation.verifiedByStaffName,
      issuedAt: donation.createdAt,
    },
  });
});

module.exports = {
  bookAppointment,
  getAppointments,
  updateAppointmentStatus,
  verifyQrAndCompleteDonation,
  getMyDonations,
  getDonationCertificate,
};
