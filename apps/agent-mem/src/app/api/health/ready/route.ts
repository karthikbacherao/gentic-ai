import { NextResponse } from 'next/server';
import { getRedis } from '@/lib/redis';

/** Readiness: Redis **`PING`**. Liveness stays **`GET /api/health`**. */
export async function GET(): Promise<NextResponse> {
  try {
    const pong = await getRedis().ping();
    const redisOk = typeof pong === 'string' && pong.toUpperCase() === 'PONG';
    return NextResponse.json({ ok: redisOk, redis: redisOk }, { status: redisOk ? 200 : 503 });
  } catch {
    return NextResponse.json({ ok: false, redis: false }, { status: 503 });
  }
}
