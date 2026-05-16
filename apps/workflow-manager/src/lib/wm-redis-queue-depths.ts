import {
  createWmRedisClient,
  WM_COMPLETION_CONSUMER_GROUP,
  WM_COMPLETION_STREAM_KEY,
  WM_DISPATCH_STUB_CONSUMER_GROUP,
  WM_DISPATCH_STREAM_KEY,
  WM_DISPATCH_WORKER_CONSUMER_GROUP,
} from '@repo/lib/gentic/wm';

/** Snapshot for **W16** Prometheus / observability (best-effort; PEL counts may be **null** if the group is missing). */
export type WmRedisQueueDepthSnapshot = {
  probeOk: boolean;
  probeError?: string;
  completionStreamLength: number;
  dispatchStreamLength: number;
  completionGroupPending: number | null;
  dispatchWorkerGroupPending: number | null;
  dispatchStubGroupPending: number | null;
};

function readXpendingCount(raw: unknown): number | null {
  if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'number' && Number.isFinite(raw[0])) {
    return raw[0];
  }
  return null;
}

async function safeXlen(redis: ReturnType<typeof createWmRedisClient>, key: string): Promise<number> {
  try {
    const n = await redis.xlen(key);
    return typeof n === 'number' && Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

async function safeXpending(
  redis: ReturnType<typeof createWmRedisClient>,
  stream: string,
  group: string,
): Promise<number | null> {
  try {
    const raw = await redis.xpending(stream, group);
    return readXpendingCount(raw);
  } catch {
    return null;
  }
}

const REDIS_PROBE_TIMEOUT_MS = 4_000;

function withRedisProbeTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`redis_probe_timeout_${REDIS_PROBE_TIMEOUT_MS}ms`)),
      REDIS_PROBE_TIMEOUT_MS,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/** Reads stream lengths and consumer-group pending entry counts (no side effects besides a short-lived Redis client). */
export async function collectWmRedisQueueDepthSnapshot(redisUrl: string): Promise<WmRedisQueueDepthSnapshot> {
  const redis = createWmRedisClient(redisUrl);
  try {
    const [
      completionStreamLength,
      dispatchStreamLength,
      completionGroupPending,
      dispatchWorkerGroupPending,
      dispatchStubGroupPending,
    ] = await withRedisProbeTimeout(
      Promise.all([
        safeXlen(redis, WM_COMPLETION_STREAM_KEY),
        safeXlen(redis, WM_DISPATCH_STREAM_KEY),
        safeXpending(redis, WM_COMPLETION_STREAM_KEY, WM_COMPLETION_CONSUMER_GROUP),
        safeXpending(redis, WM_DISPATCH_STREAM_KEY, WM_DISPATCH_WORKER_CONSUMER_GROUP),
        safeXpending(redis, WM_DISPATCH_STREAM_KEY, WM_DISPATCH_STUB_CONSUMER_GROUP),
      ]),
    );
    return {
      probeOk: true,
      completionStreamLength,
      dispatchStreamLength,
      completionGroupPending,
      dispatchWorkerGroupPending,
      dispatchStubGroupPending,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      probeOk: false,
      probeError: msg,
      completionStreamLength: 0,
      dispatchStreamLength: 0,
      completionGroupPending: null,
      dispatchWorkerGroupPending: null,
      dispatchStubGroupPending: null,
    };
  } finally {
    await redis.quit().catch(() => undefined);
  }
}
