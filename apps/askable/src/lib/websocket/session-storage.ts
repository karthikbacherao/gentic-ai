/**
 * Session Storage Utilities
 *
 * Handles storing and retrieving WebSocket session information in Redis.
 * This module is separate from voice-proxy to avoid circular dependencies.
 */

import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';
import { SessionInfo, HandoffData } from './protocols/types';
import {
  DEFAULT_SESSION_POLICY,
  type ConversationTranscriptMessage,
} from './session-policy';

const logger = createLogger('session-storage');

const SESSION_KEY_PREFIX = 'askable:ws:session:';

function sessionKey(sessionId: string): string {
  return `${SESSION_KEY_PREFIX}${sessionId}`;
}

/** Redis TTL in seconds — at least resumeWindow, default 1h, capped at 24h. */
export function resolveSessionRedisTtlSeconds(info: Pick<SessionInfo, 'sessionPolicy'>): number {
  const resumeMs = info.sessionPolicy?.resumeWindowMs ?? DEFAULT_SESSION_POLICY.resumeWindowMs;
  const seconds = Math.ceil(resumeMs / 1000);
  return Math.min(86_400, Math.max(3600, seconds));
}

/**
 * Store session information (called from the proxy route)
 * Uses Redis for shared storage across processes
 */
export async function storeSession(sessionId: string, info: SessionInfo): Promise<void> {
  try {
    const key = sessionKey(sessionId);
    const ttl = resolveSessionRedisTtlSeconds(info);
    await redis.set(key, JSON.stringify(info), 'EX', ttl);
  } catch (error) {
    logger.error('Error storing session in Redis:', error);
    throw error;
  }
}

/**
 * Update session with partial data (merge). Used e.g. to set handoffData (AS-W-2-6) without overwriting the whole session.
 */
export async function updateSession(
  sessionId: string,
  updates: Partial<SessionInfo> & { handoffData?: HandoffData },
): Promise<SessionInfo | null> {
  try {
    const existing = await getSession(sessionId);
    if (!existing) return null;
    const merged: SessionInfo = {
      ...existing,
      ...updates,
      handoffData:
        updates.handoffData !== undefined
          ? { ...(existing.handoffData ?? {}), ...updates.handoffData }
          : existing.handoffData,
    };
    await storeSession(sessionId, merged);
    return merged;
  } catch (error) {
    logger.error('Error updating session in Redis:', error);
    throw error;
  }
}

/**
 * Persist soft-idle snapshot (transcript + resume window) without ending the conversation.
 */
export async function markSessionIdle(
  sessionId: string,
  params: {
    reason: string;
    transcript: ConversationTranscriptMessage[];
    resumptionHandle?: string;
    resumptionUpdatedAt?: number;
  },
): Promise<SessionInfo | null> {
  const existing = await getSession(sessionId);
  if (!existing) return null;
  const policy = existing.sessionPolicy ?? DEFAULT_SESSION_POLICY;
  const now = Date.now();
  return updateSession(sessionId, {
    lifecycleStatus: 'idle',
    idleAt: now,
    idleReason: params.reason,
    resumeUntil: now + policy.resumeWindowMs,
    conversationSnapshot: params.transcript.slice(-80),
    resumptionHandle: params.resumptionHandle ?? existing.resumptionHandle,
    resumptionUpdatedAt: params.resumptionUpdatedAt ?? existing.resumptionUpdatedAt,
  });
}

export async function markSessionActive(
  sessionId: string,
  updates?: Partial<SessionInfo>,
): Promise<SessionInfo | null> {
  return updateSession(sessionId, {
    lifecycleStatus: 'active',
    idleAt: undefined,
    idleReason: undefined,
    ...updates,
  });
}

export async function markSessionEnded(sessionId: string): Promise<SessionInfo | null> {
  return updateSession(sessionId, {
    lifecycleStatus: 'ended',
  });
}

/**
 * Get session information
 * Uses Redis for shared storage across processes
 */
export async function getSession(sessionId: string): Promise<SessionInfo | null> {
  try {
    const key = sessionKey(sessionId);
    const data = await redis.get(key);
    if (!data) {
      return null;
    }
    return JSON.parse(data) as SessionInfo;
  } catch (error) {
    logger.error('Error getting session from Redis:', error);
    return null;
  }
}
