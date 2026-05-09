import Redis from 'ioredis';
import type { Redis as RedisClient } from 'ioredis';
import { parseAgentMemEnv } from './env';

let cached: RedisClient | null = null;

export function getRedis(): RedisClient {
  if (!cached) {
    const { REDIS_URL } = parseAgentMemEnv();
    cached = new Redis(REDIS_URL, { maxRetriesPerRequest: 2 });
  }
  return cached;
}
