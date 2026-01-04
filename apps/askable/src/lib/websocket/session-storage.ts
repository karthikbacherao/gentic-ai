/**
 * Session Storage Utilities
 * 
 * Handles storing and retrieving WebSocket session information in Redis.
 * This module is separate from voice-proxy to avoid circular dependencies.
 */

import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo } from './protocols/types';

const logger = createLogger('session-storage');

/**
 * Store session information (called from the proxy route)
 * Uses Redis for shared storage across processes
 */
export async function storeSession(sessionId: string, info: SessionInfo): Promise<void> {
  try {
    const key = `askable:ws:session:${sessionId}`;
    // Store for 1 hour
    await redis.set(key, JSON.stringify(info), { ex: 3600 });
  } catch (error) {
    logger.error('Error storing session in Redis:', error);
    throw error;
  }
}

/**
 * Get session information
 * Uses Redis for shared storage across processes
 */
export async function getSession(sessionId: string): Promise<SessionInfo | null> {
  try {
    const key = `askable:ws:session:${sessionId}`;
    const data = await redis.get<string | SessionInfo>(key);
    if (!data) {
      return null;
    }
    // Upstash Redis may auto-deserialize JSON, so handle both cases
    if (typeof data === 'string') {
      return JSON.parse(data) as SessionInfo;
    }
    // Already an object (auto-deserialized by Upstash)
    return data as SessionInfo;
  } catch (error) {
    logger.error('Error getting session from Redis:', error);
    return null;
  }
}

