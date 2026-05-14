import Redis from 'ioredis';
import { WM_COMPLETION_STREAM_KEY } from './redis-completion-stream';
import type { WorkflowCompletionEnvelope } from './workflow-completion-message';
import { workflowCompletionEnvelopeSchema } from './workflow-completion-message';

/** Consumer group for XREADGROUP (WM spec §12.3). */
export const WM_COMPLETION_CONSUMER_GROUP = 'askable-wm-completion';

export const WM_CONSUMER_COUNT_DEFAULT = 20;
export const WM_CONSUMER_BLOCK_MS_DEFAULT = 5000;

export async function ensureWmCompletionConsumerGroup(
  redis: Redis,
  streamKey: string = WM_COMPLETION_STREAM_KEY,
  groupName: string = WM_COMPLETION_CONSUMER_GROUP,
): Promise<void> {
  try {
    await redis.xgroup('CREATE', streamKey, groupName, '0', 'MKSTREAM');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('BUSYGROUP')) return;
    throw e;
  }
}

export type WmCompletionStreamEntry = { id: string; envelope: WorkflowCompletionEnvelope };

/**
 * Read new entries for this consumer (id `>`). Caller should XACK after durable apply.
 */
export async function readWmCompletionGroupMessages(
  redis: Redis,
  opts: {
    streamKey?: string;
    groupName?: string;
    consumerName: string;
    count?: number;
    blockMs?: number;
  },
): Promise<{ streamKey: string; entries: WmCompletionStreamEntry[] }> {
  const streamKey = opts.streamKey ?? WM_COMPLETION_STREAM_KEY;
  const groupName = opts.groupName ?? WM_COMPLETION_CONSUMER_GROUP;
  const count = opts.count ?? WM_CONSUMER_COUNT_DEFAULT;
  const blockMs = opts.blockMs ?? WM_CONSUMER_BLOCK_MS_DEFAULT;

  await ensureWmCompletionConsumerGroup(redis, streamKey, groupName);

  const res = (await redis.xreadgroup(
    'GROUP',
    groupName,
    opts.consumerName,
    'COUNT',
    String(count),
    'BLOCK',
    String(blockMs),
    'STREAMS',
    streamKey,
    '>',
  )) as unknown;

  const entries: WmCompletionStreamEntry[] = [];
  if (!Array.isArray(res)) {
    return { streamKey, entries };
  }

  for (const streamChunk of res) {
    if (!Array.isArray(streamChunk) || streamChunk.length < 2) continue;
    const messages = streamChunk[1] as unknown;
    if (!Array.isArray(messages)) continue;
    for (const msg of messages) {
      if (!Array.isArray(msg) || msg.length < 2) continue;
      const id = String(msg[0]);
      const flat = msg[1] as unknown;
      if (!Array.isArray(flat)) continue;
      const map: Record<string, string> = {};
      for (let i = 0; i < flat.length; i += 2) {
        map[String(flat[i])] = String(flat[i + 1] ?? '');
      }
      const rawJson = map.json;
      if (!rawJson) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        continue;
      }
      const parsedEnvelope = workflowCompletionEnvelopeSchema.safeParse(parsed);
      if (!parsedEnvelope.success) continue;
      entries.push({ id, envelope: parsedEnvelope.data });
    }
  }

  return { streamKey, entries };
}

export async function ackWmCompletionMessages(
  redis: Redis,
  streamKey: string,
  groupName: string,
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  await redis.xack(streamKey, groupName, ...ids);
}
