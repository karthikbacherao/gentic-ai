import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { workflowManagerAuthHeaders, workflowManagerBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const startSchema = z.object({
  definitionKey: z.string().min(1),
  definitionVersion: z.string().min(1),
  task: z.string().optional(),
  inputPayloadJson: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return NextResponse.json(
      { success: false, error: 'WORKFLOW_MANAGER_BASE_URL is not configured' },
      { status: 503 },
    );
  }

  const parsed = startSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const idempotencyKey = `askable-manual-${session.tenantId}-${parsed.data.definitionKey}-${Date.now()}`;
  const res = await fetch(`${wmBase}/api/v1/instances`, {
    method: 'POST',
    headers: {
      ...workflowManagerAuthHeaders(),
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      tenantId: session.tenantId,
      userId: session.userId,
      definitionKey: parsed.data.definitionKey,
      definitionVersion: parsed.data.definitionVersion,
      task: parsed.data.task ?? 'Manual run from Askable dashboard',
      inputPayloadJson: parsed.data.inputPayloadJson ?? {},
      registrationSource: 'askable-dashboard',
    }),
  });

  const json = await res.json();
  return NextResponse.json({ success: res.ok, ...json }, { status: res.status });
}
