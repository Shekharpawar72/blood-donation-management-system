const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const {
  checkOtpResendCooldown,
  storeOtp,
  deleteOtp,
  verifyAndConsumeOtp,
  storeResetToken,
  consumeResetToken,
  blacklistToken,
  deleteCacheByPattern,
} = require('../services/redisService');
const { sendOtpEmail } = require('../services/emailService');
const { notifyAdmins } = require('../services/notificationService');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const signAuthToken = (user) => {
  const secret = process.env.JWT_SECRET || 'dev_fallback_secret_change_me';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
};

const parseCoordinates = (coordinates, lat, lng) => {
  if (Array.isArray(coordinates) && coordinates.length === 2) {
    return [Number(coordinates[0]), Number(coordinates[1])];
  }
  if (lat !== undefined && lng !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
    return [Number(lng), Number(lat)];
  }
  return [77.209, 28.6139];
};

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    phone,
    city = '',
    state = '',
    // Donor fields
    bloodGroup,
    age,
    gender,
    weightKg,
    hemoglobinLevel,
    address,
    coordinates,
    lat,
    lng,
    // Hospital fields
    hospitalName,
    registrationNumber,
    licenseNumber,
    operatingHours,
    bedCount,
  } = req.body;

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    phone,
    city,
    state,
  });

  const geoCoords = parseCoordinates(coordinates, lat, lng);
  let profile = null;

  try {
    if (role === 'donor') {
      profile = await Donor.create({
        user: user._id,
        bloodGroup,
        age: Number(age),
        gender: gender || 'Male',
        weightKg: Number(weightKg),
        hemoglobinLevel: hemoglobinLevel ? Number(hemoglobinLevel) : 13.5,
        address: address || '',
        city: city || 'New Delhi',
        state: state || '',
        location: { type: 'Point', coordinates: geoCoords },
      });
      await deleteCacheByPattern('donors:*');
    } else if (role === 'hospital') {
      if (!registrationNumber || !licenseNumber || !address || !city || !state) {
        throw new AppError(
          'Hospital registration requires registrationNumber, licenseNumber, address, city, and state.',
          400
        );
      }
      profile = await Hospital.create({
        user: user._id,
        name: hospitalName || name,
        registrationNumber,
        licenseNumber,
        email: normalizedEmail,
        phone,
        address,
        city,
        state,
        operatingHours: operatingHours || '24/7 Emergency Services',
        bedCount: bedCount ? Number(bedCount) : 50,
        location: { type: 'Point', coordinates: geoCoords },
        verificationStatus: 'pending',
      });

      await notifyAdmins({
        title: 'New Hospital Verification Request',
        message: `${profile.name} (${profile.city}) registered and awaits admin verification.`,
        type: 'HOSPITAL_VERIFICATION',
        relatedId: profile._id,
        relatedModel: 'Hospital',
      });
      await deleteCacheByPattern('hospitals:*');
    }
  } catch (err) {
    // Rollback user if profile creation fails
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  await deleteCacheByPattern('stats:*');

  if (role === 'hospital') {
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Hospital registered successfully. You can log in once an administrator approves your verification.',
      data: {
        user: user.toSafeObject(),
        hospital: profile,
        requiresAdminApproval: true,
      },
    });
  }

  const token = signAuthToken(user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully.',
    data: {
      token,
      user: user.toSafeObject(),
      profile,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive || user.isBlocked) {
    throw new AppError(
      user.blockedReason
        ? `Account blocked: ${user.blockedReason}`
        : 'Your account is blocked or inactive.',
      403
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  let profile = null;
  if (user.role === 'donor') {
    profile = await Donor.findOne({ user: user._id });
  } else if (user.role === 'hospital') {
    profile = await Hospital.findOne({ user: user._id });
    if (!profile) {
      throw new AppError('Hospital profile missing. Please contact support.', 404);
    }
    if (profile.verificationStatus === 'pending') {
      throw new AppError(
        'Your hospital account is pending administrator verification.',
        403
      );
    }
    if (profile.verificationStatus === 'rejected') {
      throw new AppError(
        `Hospital registration was rejected${profile.rejectionReason ? `: ${profile.rejectionReason}` : '.'}`,
        403
      );
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  return sendSuccess(res, {
    message: 'Login successful.',
    data: {
      token,
      user: user.toSafeObject(),
      profile,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'donor') {
    profile = await Donor.findOne({ user: req.user._id });
  } else if (req.user.role === 'hospital') {
    profile = req.hospital || (await Hospital.findOne({ user: req.user._id }));
  }

  return sendSuccess(res, {
    message: 'Authenticated user fetched.',
    data: {
      user: req.user.toSafeObject(),
      profile,
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  if (req.token && req.tokenExp) {
    const remainingTtl = Math.max(1, req.tokenExp - Math.floor(Date.now() / 1000));
    await blacklistToken(req.token, remainingTtl);
  }

  return sendSuccess(res, {
    message: 'Logged out successfully.',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  // Return uniform response even if user not found to prevent email enumeration
  if (!user) {
    return sendSuccess(res, {
      message: 'If an account exists for this email, a 6-digit OTP has been generated and sent.',
      data: { expiresInSeconds: Number(process.env.OTP_EXPIRY_SECONDS) || 300 },
    });
  }

  const cooldown = await checkOtpResendCooldown(normalizedEmail, 'reset-password');
  if (!cooldown.allowed) {
    throw new AppError(
      `Please wait ${cooldown.retryAfterSeconds} seconds before requesting another OTP.`,
      429
    );
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const result = await storeOtp({
    email: normalizedEmail,
    purpose: 'reset-password',
    otp,
  });

  try {
    await sendOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      expiryMinutes: Math.max(1, Math.round(result.ttlSeconds / 60)),
    });
  } catch (err) {
    // Clean up stored OTP & cooldown if email delivery failed so user isn't stuck waiting
    await deleteOtp(normalizedEmail, 'reset-password', true);
    throw err;
  }

  // Never expose OTP in API response or logs (Section 13)
  return sendSuccess(res, {
    message: 'A 6-digit OTP has been sent to your registered email address (expires in 5 minutes).',
    data: {
      expiresInSeconds: result.ttlSeconds,
      storage: result.storedIn,
    },
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const { otp } = req.body;

  const verification = await verifyAndConsumeOtp({
    email: normalizedEmail,
    purpose: 'reset-password',
    otp,
    consumeOnSuccess: true,
  });

  if (!verification.valid) {
    throw new AppError(verification.reason, 400);
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  await storeResetToken(normalizedEmail, resetToken, 600);

  return sendSuccess(res, {
    message: 'OTP verified successfully. You may now reset your password.',
    data: {
      resetToken,
      expiresInSeconds: 600,
    },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  const email = await consumeResetToken(resetToken);
  if (!email) {
    throw new AppError('Password reset session is invalid or expired. Please request a new OTP.', 400);
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Account not found.', 404);
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
  user.passwordHash = await bcrypt.hash(newPassword, saltRounds);
  await user.save();

  return sendSuccess(res, {
    message: 'Password reset successfully. You can now log in with your new password.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  verifyOtp,
  resetPassword,
};
