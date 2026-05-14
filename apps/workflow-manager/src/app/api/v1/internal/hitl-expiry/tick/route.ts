import { NextResponse, type NextRequest } from 'next/server';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { tickHitlTimeouts } from '@/lib/wm-hitl-expiry';

/**
 * Scans **`AWAITING_HUMAN`** instances whose **`HITL_REQUESTED.hitlExpiresAt`** is in the past and applies
 * **`onTimeout`** from the compiled step (**reject** default). Requires Bearer when `WORKFLOW_MANAGER_API_TOKEN` is set.
 */
export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get('limit') ?? '25') || 25, 100);

  try {
    const summary = await tickHitlTimeouts({ limit });
    return NextResponse.json(
      { ok: true, correlationId, summary },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'hitl_expiry_tick_failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}
