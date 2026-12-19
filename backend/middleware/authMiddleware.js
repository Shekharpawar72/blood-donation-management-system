const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const { isTokenBlacklisted } = require('../services/redisService');
const { AppError, asyncHandler } = require('../utils/apiResponse');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const blacklisted = await isTokenBlacklisted(token);
  if (blacklisted) {
    throw new AppError('Session has been logged out. Please log in again.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_fallback_secret_change_me');
  } catch (err) {
    throw new AppError('Invalid or expired authentication token.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }
  if (!user.isActive || user.isBlocked) {
    throw new AppError(
      user.blockedReason
        ? `Account blocked: ${user.blockedReason}`
        : 'Your account has been deactivated or blocked. Contact an administrator.',
      403
    );
  }

  req.user = user;
  req.token = token;
  req.tokenExp = decoded.exp;

  if (user.role === 'hospital') {
    req.hospital = await Hospital.findOne({ user: user._id });
  }

  next();
});

const optionalAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_fallback_secret_change_me');
    const user = await User.findById(decoded.id);
    if (user && user.isActive && !user.isBlocked) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token for public endpoints
  }
  next();
};

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(`Access denied. Required role: ${allowedRoles.join(' or ')}.`, 403)
    );
  }
  return next();
};

const requireVerifiedHospital = (req, res, next) => {
  if (!req.user || req.user.role !== 'hospital') {
    return next(new AppError('Hospital access required.', 403));
  }
  if (!req.hospital) {
    return next(new AppError('Hospital profile not found.', 404));
  }
  if (req.hospital.verificationStatus !== 'approved') {
    return next(
      new AppError(
        `Hospital verification status is "${req.hospital.verificationStatus}". Admin approval is required before performing this action.`,
        403
      )
    );
  }
  return next();
};

module.exports = {
  authenticate,
  optionalAuth,
  authorizeRoles,
  requireVerifiedHospital,
};
