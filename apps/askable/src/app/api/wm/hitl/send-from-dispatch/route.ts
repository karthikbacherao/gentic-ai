/**
 * **`POST /api/wm/hitl/send-from-dispatch`** — agent-runtime invokes **`askable.hitl`** to email reviewers.
 */

import { NextRequest, NextResponse } from 'next/server';
import { workflowDispatchPayloadSchema } from '@repo/lib/gentic/wm';

import { runHitlAgentFromDispatch } from '@/lib/wm/hitl-agent';

export const runtime = 'nodejs';

function verifyInternalAuth(request: NextRequest): boolean {
  const expected =
    process.env.ASKABLE_WM_HITL_INTERNAL_TOKEN?.trim() ||
    process.env.AGENT_MEM_API_TOKEN?.trim();
  if (!expected) return false;
  const raw = request.headers.get('authorization');
  const m = raw?.match(/^Bearer\s+(.+)$/i);
  return Boolean(m?.[1]?.trim() === expected);
}

export async function POST(request: NextRequest) {
  if (!verifyInternalAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = workflowDispatchPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid_dispatch', details: parsed.error.message },
      { status: 400 },
    );
  }

  if (parsed.data.stepKind !== 'human_approval') {
    return NextResponse.json({ error: 'stepKind must be human_approval' }, { status: 400 });
  }

  const result = await runHitlAgentFromDispatch(parsed.data);
  if (result.ok === false) {
    return NextResponse.json({ error: result.code, message: result.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true, sentTo: result.sentTo });
}
