const crypto = require('crypto');
const { getRedisClient, isRedisReady } = require('../config/redis');

/**
 * Bounded in-memory fallback store used ONLY when Redis is temporarily unavailable.
 * MongoDB remains the persistent source of truth.
 */
const memoryFallback = new Map();

const setMemoryWithTTL = (key, value, ttlSeconds) => {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memoryFallback.set(key, { value, expiresAt });
};

const getMemoryWithTTL = (key) => {
  const entry = memoryFallback.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryFallback.delete(key);
    return null;
  }
  return entry.value;
};

const hashValue = (val) => crypto.createHash('sha256').update(String(val)).digest('hex');

// ==================== CACHE OPERATIONS ====================

const getCache = async (key) => {
  if (!isRedisReady()) {
    return { hit: false, value: null, source: 'fallback-bypass' };
  }
  try {
    const client = getRedisClient();
    const raw = await client.get(`cache:${key}`);
    if (raw === null) {
      return { hit: false, value: null, source: 'redis' };
    }
    return { hit: true, value: JSON.parse(raw), source: 'redis' };
  } catch (err) {
    console.warn('[RedisService] getCache error:', err.message);
    return { hit: false, value: null, source: 'error-fallback' };
  }
};

const setCache = async (key, value, ttlSeconds = 120) => {
  if (!isRedisReady()) return false;
  try {
    const client = getRedisClient();
    await client.set(`cache:${key}`, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (err) {
    console.warn('[RedisService] setCache error:', err.message);
    return false;
  }
};

const deleteCache = async (key) => {
  if (!isRedisReady()) return false;
  try {
    const client = getRedisClient();
    await client.del(`cache:${key}`);
    return true;
  } catch (err) {
    console.warn('[RedisService] deleteCache error:', err.message);
    return false;
  }
};

const deleteCacheByPattern = async (pattern) => {
  if (!isRedisReady()) return 0;
  try {
    const client = getRedisClient();
    const prefix = client.options.keyPrefix || '';
    const matchPattern = `${prefix}cache:${pattern}`;
    let cursor = '0';
    let deletedCount = 0;

    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', matchPattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        // Strip prefix before passing back to ioredis del()
        const unprefixed = keys.map((k) => (prefix && k.startsWith(prefix) ? k.slice(prefix.length) : k));
        deletedCount += await client.del(...unprefixed);
      }
    } while (cursor !== '0');

    return deletedCount;
  } catch (err) {
    console.warn('[RedisService] deleteCacheByPattern error:', err.message);
    return 0;
  }
};

// ==================== OTP TEMPORARY STORAGE ====================

const otpKey = (purpose, email) => `otp:${purpose}:${email.toLowerCase().trim()}`;
const otpCooldownKey = (purpose, email) => `otp:cooldown:${purpose}:${email.toLowerCase().trim()}`;

const checkOtpResendCooldown = async (email, purpose = 'reset-password') => {
  const key = otpCooldownKey(purpose, email);
  if (isRedisReady()) {
    try {
      const ttl = await getRedisClient().ttl(key);
      if (ttl > 0) return { allowed: false, retryAfterSeconds: ttl };
      return { allowed: true, retryAfterSeconds: 0 };
    } catch (err) {
      console.warn('[RedisService] checkOtpResendCooldown error:', err.message);
    }
  }
  const mem = getMemoryWithTTL(key);
  if (mem) {
    const remaining = Math.max(1, Math.ceil((mem.expiresAt - Date.now()) / 1000));
    return { allowed: false, retryAfterSeconds: remaining };
  }
  return { allowed: true, retryAfterSeconds: 0 };
};

const storeOtp = async ({
  email,
  purpose = 'reset-password',
  otp,
  ttlSeconds = Number(process.env.OTP_EXPIRY_SECONDS) || 300,
  cooldownSeconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60,
}) => {
  const key = otpKey(purpose, email);
  const cKey = otpCooldownKey(purpose, email);
  const record = {
    otpHash: hashValue(otp),
    attempts: 0,
    createdAt: Date.now(),
  };

  if (isRedisReady()) {
    try {
      const client = getRedisClient();
      const pipeline = client.pipeline();
      pipeline.set(key, JSON.stringify(record), 'EX', ttlSeconds);
      pipeline.set(cKey, '1', 'EX', cooldownSeconds);
      await pipeline.exec();
      return { storedIn: 'redis', ttlSeconds };
    } catch (err) {
      console.warn('[RedisService] storeOtp error, using fallback:', err.message);
    }
  }

  setMemoryWithTTL(key, record, ttlSeconds);
  setMemoryWithTTL(cKey, { expiresAt: Date.now() + cooldownSeconds * 1000 }, cooldownSeconds);
  return { storedIn: 'memory-fallback', ttlSeconds };
};

const verifyAndConsumeOtp = async ({ email, purpose = 'reset-password', otp, consumeOnSuccess = true }) => {
  const key = otpKey(purpose, email);
  const maxAttempts = 5;
  let record = null;
  let usingRedis = false;

  if (isRedisReady()) {
    try {
      const raw = await getRedisClient().get(key);
      if (raw) record = JSON.parse(raw);
      usingRedis = true;
    } catch (err) {
      console.warn('[RedisService] verifyOtp read error:', err.message);
    }
  }

  if (!usingRedis) {
    record = getMemoryWithTTL(key);
  }

  if (!record) {
    return { valid: false, reason: 'OTP has expired or was not requested' };
  }

  if (record.attempts >= maxAttempts) {
    await deleteOtp(email, purpose);
    return { valid: false, reason: 'Maximum OTP attempts exceeded. Please request a new OTP.' };
  }

  const incomingHash = hashValue(otp);
  if (incomingHash !== record.otpHash) {
    record.attempts += 1;
    if (usingRedis && isRedisReady()) {
      const ttl = await getRedisClient().ttl(key);
      if (ttl > 0) {
        await getRedisClient().set(key, JSON.stringify(record), 'EX', ttl);
      }
    } else {
      setMemoryWithTTL(key, record, 120);
    }
    return {
      valid: false,
      reason: `Invalid OTP. ${maxAttempts - record.attempts} attempt(s) remaining.`,
    };
  }

  if (consumeOnSuccess) {
    await deleteOtp(email, purpose);
  }
  return { valid: true };
};

const deleteOtp = async (email, purpose = 'reset-password', clearCooldown = false) => {
  const key = otpKey(purpose, email);
  const cKey = otpCooldownKey(purpose, email);
  memoryFallback.delete(key);
  if (clearCooldown) memoryFallback.delete(cKey);
  if (isRedisReady()) {
    try {
      if (clearCooldown) {
        await getRedisClient().del(key, cKey);
      } else {
        await getRedisClient().del(key);
      }
    } catch (err) {
      console.warn('[RedisService] deleteOtp error:', err.message);
    }
  }
};

// ==================== TEMPORARY RESET TOKEN & LOGOUT BLACKLIST ====================

const storeResetToken = async (email, token, ttlSeconds = 600) => {
  const key = `reset_token:${hashValue(token)}`;
  const normalizedEmail = email.toLowerCase().trim();
  if (isRedisReady()) {
    try {
      await getRedisClient().set(key, normalizedEmail, 'EX', ttlSeconds);
      return true;
    } catch (err) {
      console.warn('[RedisService] storeResetToken error:', err.message);
    }
  }
  setMemoryWithTTL(key, normalizedEmail, ttlSeconds);
  return true;
};

const consumeResetToken = async (token) => {
  const key = `reset_token:${hashValue(token)}`;
  if (isRedisReady()) {
    try {
      const client = getRedisClient();
      const email = await client.get(key);
      if (email) {
        await client.del(key);
        return email;
      }
      return null;
    } catch (err) {
      console.warn('[RedisService] consumeResetToken error:', err.message);
    }
  }
  const email = getMemoryWithTTL(key);
  if (email) memoryFallback.delete(key);
  return email;
};

const blacklistToken = async (token, ttlSeconds = 7 * 24 * 60 * 60) => {
  const key = `jwt_blacklist:${hashValue(token)}`;
  if (ttlSeconds <= 0) return true;
  if (isRedisReady()) {
    try {
      await getRedisClient().set(key, '1', 'EX', ttlSeconds);
      return true;
    } catch (err) {
      console.warn('[RedisService] blacklistToken error:', err.message);
    }
  }
  setMemoryWithTTL(key, '1', ttlSeconds);
  return true;
};

const isTokenBlacklisted = async (token) => {
  const key = `jwt_blacklist:${hashValue(token)}`;
  if (isRedisReady()) {
    try {
      const exists = await getRedisClient().exists(key);
      return exists === 1;
    } catch (err) {
      console.warn('[RedisService] isTokenBlacklisted error:', err.message);
    }
  }
  return Boolean(getMemoryWithTTL(key));
};

// ==================== RATE LIMITING ====================

const consumeRateLimit = async ({ key, maxAttempts, windowSeconds }) => {
  const rlKey = `ratelimit:${key}`;
  if (isRedisReady()) {
    try {
      const client = getRedisClient();
      const current = await client.incr(rlKey);
      if (current === 1) {
        await client.expire(rlKey, windowSeconds);
      }
      const ttl = await client.ttl(rlKey);
      const retryAfterSeconds = ttl > 0 ? ttl : windowSeconds;
      return {
        allowed: current <= maxAttempts,
        current,
        remaining: Math.max(0, maxAttempts - current),
        retryAfterSeconds,
      };
    } catch (err) {
      console.warn('[RedisService] consumeRateLimit error, using fallback:', err.message);
    }
  }

  // Fallback in-memory counter
  const existing = getMemoryWithTTL(rlKey);
  if (!existing) {
    setMemoryWithTTL(rlKey, { count: 1, expiresAt: Date.now() + windowSeconds * 1000 }, windowSeconds);
    return { allowed: true, current: 1, remaining: maxAttempts - 1, retryAfterSeconds: windowSeconds };
  }
  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.expiresAt - Date.now()) / 1000));
  return {
    allowed: existing.count <= maxAttempts,
    current: existing.count,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSeconds,
  };
};

// ==================== REAL-TIME PRESENCE (TEMPORARY) ====================

const setOnlineSocket = async (userId, socketId) => {
  if (!isRedisReady()) return;
  try {
    await getRedisClient().set(`presence:user:${userId}`, socketId, 'EX', 3600);
  } catch {
    // Non-critical temporary presence
  }
};

const removeOnlineSocket = async (userId) => {
  if (!isRedisReady()) return;
  try {
    await getRedisClient().del(`presence:user:${userId}`);
  } catch {
    // Non-critical
  }
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deleteCacheByPattern,
  checkOtpResendCooldown,
  storeOtp,
  verifyAndConsumeOtp,
  deleteOtp,
  storeResetToken,
  consumeResetToken,
  blacklistToken,
  isTokenBlacklisted,
  consumeRateLimit,
  setOnlineSocket,
  removeOnlineSocket,
};
