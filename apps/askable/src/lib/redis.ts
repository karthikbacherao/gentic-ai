import Redis from 'ioredis'

import { isNextProductionBuild } from '@/lib/next-build'

/** Shared across API routes; matches voice-proxy.js so behavior stays consistent. */
const redisConnectionOptions = {
  connectTimeout: 10_000,
  lazyConnect: true,
  retryStrategy: (times: number) => Math.min(times * 50, 2000),
} as const

function createRedisClient(): Redis {
  const redisUrl = process.env.REDIS_URL?.trim()
  if (redisUrl) {
    return new Redis(redisUrl, { ...redisConnectionOptions, maxRetriesPerRequest: 2 })
  }

  const redisHost = process.env.REDIS_HOST ?? '127.0.0.1'
  const redisPort = Number(process.env.REDIS_PORT ?? 6379)
  const redisPassword = process.env.REDIS_PASSWORD

  return new Redis({
    ...redisConnectionOptions,
    host: redisHost,
    port: Number.isNaN(redisPort) ? 6379 : redisPort,
    ...(redisPassword ? { password: redisPassword } : {}),
  })
}

const redis = createRedisClient()

if (!isNextProductionBuild()) {
  redis.on('error', (error) => {
    console.error('[Redis] Client error:', error)
  })
}

export default redis;

/**
 * Check quota for a browser fingerprint
 * @param fingerprint - Browser fingerprint hash
 * @returns true if quota is available, false otherwise
 */
export async function checkQuota(fingerprint: string): Promise<boolean> {
  const key = `askable:widget:quota:${fingerprint}`;
  const today = new Date().toISOString().split('T')[0];
  const dailyKey = `${key}:${today}`;
  
  try {
    const countValue = await redis.get(dailyKey);
    const count = countValue ? Number.parseInt(countValue, 10) : 0;
    return count < 100; // Limit to 100 sessions per day
  } catch (error) {
    console.error('[Redis] Error checking quota:', error);
    // Fail open - allow request if Redis is unavailable
    return true;
  }
}

/**
 * Increment quota counter for a browser fingerprint
 * @param fingerprint - Browser fingerprint hash
 */
export async function incrementQuota(fingerprint: string): Promise<void> {
  const key = `askable:widget:quota:${fingerprint}`;
  const today = new Date().toISOString().split('T')[0];
  const dailyKey = `${key}:${today}`;
  
  try {
    const countValue = await redis.get(dailyKey);
    const count = countValue ? Number.parseInt(countValue, 10) : 0;
    // Set expiry to end of day (in seconds)
    const now = new Date();
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const ttl = Math.floor((endOfDay.getTime() - now.getTime()) / 1000);
    
    await redis.set(dailyKey, String(count + 1), 'EX', ttl);
  } catch (error) {
    console.error('[Redis] Error incrementing quota:', error);
    // Fail silently - quota check will handle errors
  }
}

