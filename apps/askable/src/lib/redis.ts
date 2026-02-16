import { Redis } from '@upstash/redis'

const redis = new Redis({
    url: 'https://frank-bonefish-33271.upstash.io',
    token: 'AYH3AAIncDE1NTI2MTUzNGEyMjg0ODYwYWM5YzlmYWU4MDU2OGNjYnAxMzMyNzE',
})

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
    const count = await redis.get<number>(dailyKey) || 0;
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
    const count = await redis.get<number>(dailyKey) || 0;
    // Set expiry to end of day (in seconds)
    const now = new Date();
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const ttl = Math.floor((endOfDay.getTime() - now.getTime()) / 1000);
    
    await redis.set(dailyKey, count + 1, { ex: ttl });
  } catch (error) {
    console.error('[Redis] Error incrementing quota:', error);
    // Fail silently - quota check will handle errors
  }
}

