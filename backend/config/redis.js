const Redis = require('ioredis');

let redisClient = null;
let redisReady = false;
let hasLoggedUnavailable = false;

const getRedisConfig = () => ({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB) || 0,
  keyPrefix: process.env.REDIS_KEY_PREFIX || 'bdms:',
  maxRetriesPerRequest: 2,
  enableReadyCheck: true,
  lazyConnect: true,
  retryStrategy(times) {
    // Exponential backoff capped at 5s so app remains responsive if Redis is down
    const delay = Math.min(times * 250, 5000);
    return delay;
  },
});

const getRedisClient = () => {
  if (!redisClient) {
    redisClient = new Redis(getRedisConfig());

    redisClient.on('connect', () => {
      console.log('[Redis] TCP connection established');
    });

    redisClient.on('ready', () => {
      redisReady = true;
      hasLoggedUnavailable = false;
      console.log('[Redis] Ready to accept commands');
    });

    redisClient.on('reconnecting', () => {
      redisReady = false;
      if (!hasLoggedUnavailable) {
        console.warn('[Redis] Reconnecting...');
      }
    });

    redisClient.on('error', (err) => {
      redisReady = false;
      if (!hasLoggedUnavailable) {
        console.error('[Redis] Error (falling back safely where supported):', err.message);
        hasLoggedUnavailable = true;
      }
    });

    redisClient.on('end', () => {
      redisReady = false;
      console.warn('[Redis] Connection closed');
    });
  }

  return redisClient;
};

const connectRedis = async () => {
  const client = getRedisClient();
  try {
    await client.connect();
    await client.ping();
    redisReady = true;
    return true;
  } catch (err) {
    redisReady = false;
    console.warn('[Redis] Initial connection unavailable. Server will run with safe fallback:', err.message);
    return false;
  }
};

const isRedisReady = () => Boolean(redisClient && redisReady && redisClient.status === 'ready');

const closeRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    } finally {
      redisReady = false;
      redisClient = null;
      console.log('[Redis] Connection closed gracefully');
    }
  }
};

module.exports = {
  getRedisClient,
  connectRedis,
  isRedisReady,
  closeRedis,
};
