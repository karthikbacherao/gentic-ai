import Redis from 'ioredis';
import {
  WM_DISPATCH_STREAM_KEY,
  workflowDispatchPayloadSchema,
  type WorkflowDispatchPayload,
} from './redis-dispatch-stream';

const WM_DISPATCH_CONSUMER_COUNT_DEFAULT = 20;
const WM_DISPATCH_CONSUMER_BLOCK_MS_DEFAULT = 5000;

/**
 * Consumer group for the workflow-manager **sequential dispatch stub** tick only.
 * Real executors should use **`WM_DISPATCH_WORKER_CONSUMER_GROUP`** (or another name) so the same stream entries are not load-balanced away from workers.
 */
export const WM_DISPATCH_STUB_CONSUMER_GROUP = 'askable-wm-dispatch-stub';

/** Default consumer group for executor / sample worker **`XREADGROUP`** on **`askable:wm:dispatch:v1`**. */
export const WM_DISPATCH_WORKER_CONSUMER_GROUP = 'askable-wm-dispatch-workers';

export type WmDispatchStreamEntry =
  | { kind: 'ok'; id: string; payload: WorkflowDispatchPayload }
  | { kind: 'invalid'; id: string };

export async function ensureWmDispatchConsumerGroup(
  redis: Redis,
  streamKey: string = WM_DISPATCH_STREAM_KEY,
  groupName: string,
): Promise<void> {
  try {
    await redis.xgroup('CREATE', streamKey, groupName, '0', 'MKSTREAM');
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('BUSYGROUP')) return;
    throw e;
  }
}

/** Ensures the stub tick consumer group exists (see **`WM_DISPATCH_STUB_CONSUMER_GROUP`**). */
export async function ensureWmDispatchStubConsumerGroup(
  redis: Redis,
  streamKey: string = WM_DISPATCH_STREAM_KEY,
): Promise<void> {
  await ensureWmDispatchConsumerGroup(redis, streamKey, WM_DISPATCH_STUB_CONSUMER_GROUP);
}

function parseDispatchEntryJson(rawJson: string, id: string): WmDispatchStreamEntry {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { kind: 'invalid', id };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { kind: 'invalid', id };
  }
  const rec = parsed as Record<string, unknown>;
  if (rec.schemaVersion !== 2) {
    return { kind: 'invalid', id };
  }
  const { schemaVersion: _sv, ...rest } = rec;
  const payload = workflowDispatchPayloadSchema.safeParse(rest);
  if (!payload.success) {
    return { kind: 'invalid', id };
  }
  return { kind: 'ok', id, payload: payload.data };
}

/**
 * Read new entries for this consumer (id `>`). Caller should XACK after durable apply (or after dropping invalid payloads).
 */
export async function readWmDispatchStubGroupMessages(
  redis: Redis,
  opts: {
    streamKey?: string;
    groupName?: string;
    consumerName: string;
    count?: number;
    blockMs?: number;
  },
): Promise<{ streamKey: string; entries: WmDispatchStreamEntry[] }> {
  const streamKey = opts.streamKey ?? WM_DISPATCH_STREAM_KEY;
  const groupName = opts.groupName ?? WM_DISPATCH_STUB_CONSUMER_GROUP;
  const count = opts.count ?? WM_DISPATCH_CONSUMER_COUNT_DEFAULT;
  const blockMs = opts.blockMs ?? WM_DISPATCH_CONSUMER_BLOCK_MS_DEFAULT;

  await ensureWmDispatchConsumerGroup(redis, streamKey, groupName);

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

  const entries: WmDispatchStreamEntry[] = [];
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
      if (!rawJson) {
        entries.push({ kind: 'invalid', id });
        continue;
      }
      entries.push(parseDispatchEntryJson(rawJson, id));
    }
  }

  return { streamKey, entries };
}

/** Read new entries for **`WM_DISPATCH_WORKER_CONSUMER_GROUP`** (executor / sidecar). */
export async function readWmDispatchWorkerGroupMessages(
  redis: Redis,
  opts: {
    streamKey?: string;
    consumerName: string;
    count?: number;
    blockMs?: number;
  },
): Promise<{ streamKey: string; entries: WmDispatchStreamEntry[] }> {
  return readWmDispatchStubGroupMessages(redis, {
    ...opts,
    groupName: WM_DISPATCH_WORKER_CONSUMER_GROUP,
  });
}

export async function ackWmDispatchMessages(
  redis: Redis,
  streamKey: string,
  groupName: string,
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  await redis.xack(streamKey, groupName, ...ids);
}
