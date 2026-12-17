import { Redis } from '@upstash/redis'

/**
 * Upstash Redis client for @repo/lib.
 * Requires UPSTASH_REDIS_URL + UPSTASH_REDIS_TOKEN (or KV_REST_API_URL + KV_REST_API_TOKEN).
 * No credential defaults — fail closed if unset.
 */
function requireUpstashEnv() {
  const url =
    process.env.UPSTASH_REDIS_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim() ||
    ''
  const token =
    process.env.UPSTASH_REDIS_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim() ||
    ''

  if (!url || !token) {
    throw new Error(
      '@repo/lib/redis: set UPSTASH_REDIS_URL and UPSTASH_REDIS_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN)',
    )
  }

  return { url, token }
}

const redis = new Redis(requireUpstashEnv())

export default redis
