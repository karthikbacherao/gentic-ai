/**
 * **`POST /api/wm/hitl/notify`** — Workflow Manager **`WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_URL`** target.
 * Sends reviewer approval email via **`askable.hitl`** when **`resumeToken`** is present (set **`WORKFLOW_MANAGER_HITL_NOTIFY_INCLUDE_RESUME_TOKEN=1`**).
 */

import { NextRequest, NextResponse } from 'next/server';

import { runHitlAgentFromDispatch } from '@/lib/wm/hitl-agent';

export const runtime = 'nodejs';

function verifyWebhookAuth(request: NextRequest): boolean {
  const expected =
    process.env.WORKFLOW_MANAGER_HITL_NOTIFY_WEBHOOK_BEARER?.trim() ||
    process.env.ASKABLE_WM_HITL_WEBHOOK_SECRET?.trim();
  if (!expected) return true;
  const raw = request.headers.get('authorization');
  const m = raw?.match(/^Bearer\s+(.+)$/i);
  return Boolean(m?.[1]?.trim() === expected);
}

export async function POST(request: NextRequest) {
  if (!verifyWebhookAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Body must be an object' }, { status: 400 });
  }

  const o = body as Record<string, unknown>;
  if (o.event !== 'hitl_requested') {
    return NextResponse.json({ error: 'Unsupported event' }, { status: 400 });
  }

  const tenantId = typeof o.tenantId === 'string' ? o.tenantId.trim() : '';
  const instanceId = typeof o.instanceId === 'string' ? o.instanceId.trim() : '';
  const stepId = typeof o.stepId === 'string' ? o.stepId.trim() : '';
  const resumeToken = typeof o.resumeToken === 'string' ? o.resumeToken.trim() : '';

  if (!tenantId || !instanceId || !stepId) {
    return NextResponse.json(
      { error: 'tenantId, instanceId, stepId required' },
      { status: 400 },
    );
  }

  if (!resumeToken) {
    return NextResponse.json(
      {
        error:
          'resumeToken required on webhook (enable WORKFLOW_MANAGER_HITL_NOTIFY_INCLUDE_RESUME_TOKEN=1 on WM)',
      },
      { status: 400 },
    );
  }

  const reviewers = Array.isArray(o.reviewers)
    ? o.reviewers.filter((e): e is string => typeof e === 'string' && e.includes('@'))
    : undefined;

  const stepConfig =
    reviewers && reviewers.length > 0
      ? {
          hitl: {
            reviewers,
            emailSubject: typeof o.emailSubject === 'string' ? o.emailSubject : undefined,
            requestTitle: typeof o.requestTitle === 'string' ? o.requestTitle : undefined,
            summary: typeof o.summary === 'string' ? o.summary : undefined,
          },
        }
      : undefined;

  const result = await runHitlAgentFromDispatch({
    tenantId,
    instanceId,
    stepId,
    definitionKey: typeof o.definitionKey === 'string' ? o.definitionKey : '',
    definitionVersion: typeof o.definitionVersion === 'string' ? o.definitionVersion : '',
    stepConfig,
    hitlResumeToken: resumeToken,
    hitlExpiresAt: typeof o.hitlExpiresAt === 'string' ? o.hitlExpiresAt : undefined,
  });

  if (result.ok === false) {
    return NextResponse.json({ error: result.code, message: result.message }, { status: 502 });
  }

  return NextResponse.json({ ok: true, sentTo: result.sentTo });
}
