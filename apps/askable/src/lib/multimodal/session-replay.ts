/**
 * Operator session replay assembly (Phase 5).
 */

import redis from '@/lib/redis';
import {
  getConversationSummaryBySessionId,
  getLiveChatConversationKey,
  type ConversationSummary,
} from '@/lib/conversation-summary';
import {
  getMultimodalSessionEvents,
  redactReplayPayload,
  type MultimodalSessionEvent,
} from '@/lib/multimodal/multimodal-session-events';

export type SessionReplayAttachmentMetadata = {
  attachmentId: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  timestamp?: number;
};

export type SessionReplayResponse = {
  sessionId: string;
  agentId?: string;
  summary: ConversationSummary | null;
  liveMarker: Record<string, unknown> | null;
  events: MultimodalSessionEvent[];
  attachmentMetadata: SessionReplayAttachmentMetadata[];
};

export async function buildSessionReplay(
  sessionId: string,
  options: { agentId?: string } = {},
): Promise<SessionReplayResponse | null> {
  if (!sessionId?.trim()) {
    return null;
  }

  const [summary, events] = await Promise.all([
    getConversationSummaryBySessionId(sessionId.trim()),
    getMultimodalSessionEvents(sessionId.trim()),
  ]);

  let liveMarker: Record<string, unknown> | null = null;
  const agentId = options.agentId?.trim() || summary?.agentId;
  if (agentId) {
    try {
      const raw = await redis.get(getLiveChatConversationKey(agentId, sessionId.trim()));
      if (raw) {
        liveMarker = JSON.parse(raw) as Record<string, unknown>;
      }
    } catch {
      liveMarker = null;
    }
  }

  const attachmentMetadata = extractAttachmentMetadata(events, summary);

  return {
    sessionId: sessionId.trim(),
    agentId,
    summary,
    liveMarker,
    events,
    attachmentMetadata,
  };
}

function extractAttachmentMetadata(
  events: MultimodalSessionEvent[],
  summary: ConversationSummary | null,
): SessionReplayAttachmentMetadata[] {
  const fromEvents: SessionReplayAttachmentMetadata[] = [];
  for (const event of events) {
    if (event.type !== 'attachment_accepted') {
      continue;
    }
    const payload = redactReplayPayload(event.payload);
    const attachmentId =
      typeof payload.attachmentId === 'string' ? payload.attachmentId : event.turnId || 'unknown';
    fromEvents.push({
      attachmentId,
      fileName: typeof payload.fileName === 'string' ? payload.fileName : undefined,
      mimeType: typeof payload.mimeType === 'string' ? payload.mimeType : undefined,
      sizeBytes: typeof payload.sizeBytes === 'number' ? payload.sizeBytes : undefined,
      timestamp: event.ts,
    });
  }

  const summaryExtras = summary as ConversationSummary & {
    attachmentMetadata?: SessionReplayAttachmentMetadata[];
  };
  if (Array.isArray(summaryExtras.attachmentMetadata)) {
    return [...fromEvents, ...summaryExtras.attachmentMetadata.map(redactAttachmentMeta)];
  }

  return fromEvents;
}

function redactAttachmentMeta(
  item: SessionReplayAttachmentMetadata,
): SessionReplayAttachmentMetadata {
  return {
    attachmentId: item.attachmentId,
    fileName: item.fileName,
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
    timestamp: item.timestamp,
  };
}
