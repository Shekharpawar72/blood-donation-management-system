const { consumeRateLimit } = require('../services/redisService');
const { sendError } = require('../utils/apiResponse');

const createRedisRateLimiter = ({
  prefix = 'global',
  maxAttempts = 60,
  windowSeconds = 60,
  keyGenerator = null,
  message = 'Too many requests. Please try again later.',
} = {}) => {
  return async (req, res, next) => {
    try {
      const identifier = keyGenerator
        ? keyGenerator(req)
        : req.ip || req.headers['x-forwarded-for'] || 'unknown';

      const result = await consumeRateLimit({
        key: `${prefix}:${identifier}`,
        maxAttempts,
        windowSeconds,
      });

      res.setHeader('X-RateLimit-Limit', String(maxAttempts));
      res.setHeader('X-RateLimit-Remaining', String(result.remaining));

      if (!result.allowed) {
        res.setHeader('Retry-After', String(result.retryAfterSeconds));
        return sendError(res, {
          statusCode: 429,
          message: `${message} Try again in ${result.retryAfterSeconds} seconds.`,
        });
      }

      return next();
    } catch (err) {
      // Never block legitimate traffic on rate limiter unexpected error
      console.warn('[RateLimitMiddleware] Bypassed due to error:', err.message);
      return next();
    }
  };
};

const loginLimiter = createRedisRateLimiter({
  prefix: 'auth_login',
  maxAttempts: 10,
  windowSeconds: 900, // 15 minutes
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || '').toLowerCase().trim()}`,
  message: 'Too many login attempts.',
});

const registerLimiter = createRedisRateLimiter({
  prefix: 'auth_register',
  maxAttempts: 10,
  windowSeconds: 3600,
  message: 'Too many registration attempts from this IP.',
});

const otpRequestLimiter = createRedisRateLimiter({
  prefix: 'auth_otp_request',
  maxAttempts: 5,
  windowSeconds: 900,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || '').toLowerCase().trim()}`,
  message: 'Too many OTP requests.',
});

const otpVerifyLimiter = createRedisRateLimiter({
  prefix: 'auth_otp_verify',
  maxAttempts: 10,
  windowSeconds: 900,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || '').toLowerCase().trim()}`,
  message: 'Too many OTP verification attempts.',
});

const apiWriteLimiter = createRedisRateLimiter({
  prefix: 'api_write',
  maxAttempts: 40,
  windowSeconds: 60,
  message: 'Rate limit exceeded for write operations.',
});

module.exports = {
  createRedisRateLimiter,
  loginLimiter,
  registerLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  apiWriteLimiter,
};
