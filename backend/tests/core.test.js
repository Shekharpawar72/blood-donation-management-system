const test = require('node:test');
const assert = require('node:assert/strict');

const {
  BLOOD_GROUPS,
  getCompatibleDonorGroups,
  isBloodCompatible,
  calculateHaversineDistanceKm,
} = require('../utils/bloodCompatibility');
const { isDonorMedicallyEligible } = require('../services/matchingService');
const redisService = require('../services/redisService');
const { isSmtpConfigured, sendOtpEmail } = require('../services/emailService');

test('Blood Group Compatibility - supports all 8 groups accurately', () => {
  assert.equal(BLOOD_GROUPS.length, 8);
  assert.deepEqual(getCompatibleDonorGroups('O-'), ['O-']);
  assert.deepEqual(getCompatibleDonorGroups('O+'), ['O+', 'O-']);
  assert.deepEqual(getCompatibleDonorGroups('AB+').length, 8);
  assert.equal(isBloodCompatible('O-', 'AB+'), true);
  assert.equal(isBloodCompatible('AB+', 'O-'), false);
  assert.equal(isBloodCompatible('A-', 'A+'), true);
  assert.equal(isBloodCompatible('B+', 'A+'), false);
});

test('Haversine Distance - calculates accurate distance between Delhi & Gurugram', () => {
  // Connaught Place (28.6315, 77.2167) to Gurugram Cyber City (28.4950, 77.0895)
  const km = calculateHaversineDistanceKm(28.6315, 77.2167, 28.495, 77.0895);
  assert.ok(km > 18 && km < 22, `Expected ~19.6 km, got ${km}`);
  assert.equal(calculateHaversineDistanceKm(28.6, 77.2, 28.6, 77.2), 0);
  assert.equal(calculateHaversineDistanceKm('bad', 77.2, 28.6, 77.2), null);
});

test('Donor Medical Eligibility - checks age, weight, hemoglobin, availability, and cooldown', () => {
  const config = {
    minAge: 18,
    maxAge: 65,
    minWeightKg: 50,
    minHemoglobinMale: 13.0,
    minHemoglobinFemale: 12.5,
    minHemoglobinDefault: 12.5,
  };

  const validDonor = {
    isAvailable: true,
    age: 26,
    weightKg: 65,
    gender: 'Male',
    hemoglobinLevel: 14.0,
    nextEligibleDate: null,
  };
  assert.equal(isDonorMedicallyEligible(validDonor, config), true);

  assert.equal(isDonorMedicallyEligible({ ...validDonor, isAvailable: false }, config), false);
  assert.equal(isDonorMedicallyEligible({ ...validDonor, age: 17 }, config), false);
  assert.equal(isDonorMedicallyEligible({ ...validDonor, weightKg: 48 }, config), false);
  assert.equal(isDonorMedicallyEligible({ ...validDonor, hemoglobinLevel: 11.8 }, config), false);

  const futureCooldown = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  assert.equal(
    isDonorMedicallyEligible({ ...validDonor, nextEligibleDate: futureCooldown }, config),
    false
  );
});

test('Redis Service Fallback - OTP lifecycle, reset token, JWT blacklist & rate limiting remain safe when Redis is offline', async () => {
  const email = 'testcase@vitallink.org';
  const stored = await redisService.storeOtp({
    email,
    purpose: 'reset-password',
    otp: '482910',
    ttlSeconds: 60,
    cooldownSeconds: 30,
  });
  assert.equal(stored.ttlSeconds, 60);

  const cooldown = await redisService.checkOtpResendCooldown(email, 'reset-password');
  assert.equal(cooldown.allowed, false);

  const wrong = await redisService.verifyAndConsumeOtp({
    email,
    purpose: 'reset-password',
    otp: '000000',
  });
  assert.equal(wrong.valid, false);

  const valid = await redisService.verifyAndConsumeOtp({
    email,
    purpose: 'reset-password',
    otp: '482910',
  });
  assert.equal(valid.valid, true);

  // OTP should be consumed and unusable again
  const reused = await redisService.verifyAndConsumeOtp({
    email,
    purpose: 'reset-password',
    otp: '482910',
  });
  assert.equal(reused.valid, false);

  // Reset token single-use
  await redisService.storeResetToken(email, 'reset-tok-123', 60);
  assert.equal(await redisService.consumeResetToken('reset-tok-123'), email);
  assert.equal(await redisService.consumeResetToken('reset-tok-123'), null);

  // JWT Blacklist
  await redisService.blacklistToken('sample.jwt.token', 60);
  assert.equal(await redisService.isTokenBlacklisted('sample.jwt.token'), true);

  // Rate limit
  const r1 = await redisService.consumeRateLimit({ key: 'test-rl', maxAttempts: 2, windowSeconds: 60 });
  const r2 = await redisService.consumeRateLimit({ key: 'test-rl', maxAttempts: 2, windowSeconds: 60 });
  const r3 = await redisService.consumeRateLimit({ key: 'test-rl', maxAttempts: 2, windowSeconds: 60 });
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
});

test('Email Service - detects missing SMTP config and supports test-mode delivery', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;

  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  assert.equal(isSmtpConfigured(), false);

  process.env.NODE_ENV = 'test';
  const res = await sendOtpEmail({ to: 'user@gmail.com', name: 'Test', otp: '123456' });
  assert.equal(res.sent, true);
  assert.equal(res.mode, 'test');

  process.env.NODE_ENV = prevNodeEnv;
  if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
  if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
});
