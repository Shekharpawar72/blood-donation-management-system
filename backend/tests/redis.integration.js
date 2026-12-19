require('dotenv').config();
const assert = require('node:assert/strict');
const { connectRedis, closeRedis, isRedisReady } = require('../config/redis');
const redisService = require('../services/redisService');

const runRedisIntegrationTest = async () => {
  console.log('--- VitalLink Redis Integration Check ---');
  const connected = await connectRedis();
  if (!connected || !isRedisReady()) {
    console.error('Redis is not reachable on configured host/port. Start Redis and re-run.');
    process.exit(1);
  }

  // 1. Cache HIT / MISS / Invalidation
  await redisService.deleteCache('test:bloodbanks');
  const miss = await redisService.getCache('test:bloodbanks');
  assert.equal(miss.hit, false);

  await redisService.setCache('test:bloodbanks', { count: 4 }, 30);
  const hit = await redisService.getCache('test:bloodbanks');
  assert.equal(hit.hit, true);
  assert.equal(hit.value.count, 4);

  await redisService.deleteCache('test:bloodbanks');
  const afterDelete = await redisService.getCache('test:bloodbanks');
  assert.equal(afterDelete.hit, false);
  console.log('[PASS] Cache HIT / MISS / Invalidation');

  // 2. OTP storage & verification
  await redisService.storeOtp({
    email: 'redis.test@vitallink.org',
    purpose: 'test',
    otp: '918273',
    ttlSeconds: 30,
    cooldownSeconds: 10,
  });
  const ok = await redisService.verifyAndConsumeOtp({
    email: 'redis.test@vitallink.org',
    purpose: 'test',
    otp: '918273',
  });
  assert.equal(ok.valid, true);
  console.log('[PASS] Redis OTP Store / Verify / Consume');

  // 3. Rate Limiting
  const rlKey = `integration:${Date.now()}`;
  const a1 = await redisService.consumeRateLimit({ key: rlKey, maxAttempts: 2, windowSeconds: 15 });
  const a2 = await redisService.consumeRateLimit({ key: rlKey, maxAttempts: 2, windowSeconds: 15 });
  const a3 = await redisService.consumeRateLimit({ key: rlKey, maxAttempts: 2, windowSeconds: 15 });
  assert.equal(a1.allowed, true);
  assert.equal(a2.allowed, true);
  assert.equal(a3.allowed, false);
  console.log('[PASS] Redis Rate Limiting');

  await closeRedis();
  console.log('--- All Redis Integration Tests Passed ---');
};

runRedisIntegrationTest().catch(async (err) => {
  console.error('Redis integration test failed:', err);
  await closeRedis();
  process.exit(1);
});
