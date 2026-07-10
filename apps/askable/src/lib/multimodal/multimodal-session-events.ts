/**
 * Redis-backed multimodal session event log for operator replay (Phase 5).
 */

import redis from '@/lib/redis';
import { createLogger } from '@/lib/utils/logger';
import type { InputModality } from '@/lib/multimodal/turn-envelope';

const logger = createLogger('multimodal-session-events');

const MAX_EVENTS_PER_SESSION = 1000;
const EVENT_TTL_SECONDS = 7 * 24 * 60 * 60;

export type MultimodalSessionEvent = {
  ts: number;
  type: string;
  turnId?: string;
  traceCorrelationId?: string;
  inputModality?: InputModality;
  payload: Record<string, unknown>;
};

export function getMultimodalSessionEventsKey(sessionId: string): string {
  return `multimodal:replay:${sessionId.trim()}`;
}

export async function appendMultimodalSessionEvent(
  sessionId: string,
  event: Omit<MultimodalSessionEvent, 'ts'> & { ts?: number },
): Promise<void> {
  if (!sessionId?.trim()) {
    return;
  }
  const key = getMultimodalSessionEventsKey(sessionId);
  const entry: MultimodalSessionEvent = {
    ts: event.ts ?? Date.now(),
    type: event.type,
    turnId: event.turnId,
    traceCorrelationId: event.traceCorrelationId,
    inputModality: event.inputModality,
    payload: redactReplayPayload(event.payload),
  };
  try {
    await redis
      .multi()
      .lpush(key, JSON.stringify(entry))
      .ltrim(key, 0, MAX_EVENTS_PER_SESSION - 1)
      .expire(key, EVENT_TTL_SECONDS)
      .exec();
  } catch (error) {
    logger.warn('Failed to append multimodal session event', {
      sessionId,
      type: event.type,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function getMultimodalSessionEvents(
  sessionId: string,
): Promise<MultimodalSessionEvent[]> {
  if (!sessionId?.trim()) {
    return [];
  }
  try {
    const raw = await redis.lrange(getMultimodalSessionEventsKey(sessionId), 0, -1);
    const events: MultimodalSessionEvent[] = [];
    for (const item of raw) {
      try {
        const parsed = JSON.parse(item) as MultimodalSessionEvent;
        if (parsed && typeof parsed.type === 'string') {
          events.push({
            ...parsed,
            payload: redactReplayPayload(parsed.payload ?? {}),
          });
        }
      } catch {
        // skip invalid entries
      }
    }
    return events.reverse();
  } catch (error) {
    logger.warn('Failed to read multimodal session events', {
      sessionId,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

/** Strip raw media bytes from replay payloads. */
export function redactReplayPayload(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (key === 'data' || key === 'base64' || key === 'bytes') {
      continue;
    }
    if (key === 'mimeType' || key === 'fileName' || key === 'sizeBytes' || key === 'attachmentId') {
      redacted[key] = value;
      continue;
    }
    if (typeof value === 'string' && value.length > 2048) {
      redacted[key] = `${value.slice(0, 128)}…[truncated]`;
      continue;
    }
    redacted[key] = value;
  }
  return redacted;
}
