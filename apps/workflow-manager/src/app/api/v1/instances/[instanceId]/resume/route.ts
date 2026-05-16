import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { assertCanMutate, assertMutatingTenantIdAllowed } from '@/lib/api-auth';
import { getCorrelationId, requireTenantIdParam } from '@/lib/wm-http';
import { resumeAskableWmInstance } from '@/lib/wm-instance-lifecycle';

const bodySchema = z.object({
  reason: z.string().max(512).optional(),
  actorType: z.enum(['system', 'user', 'executor']).default('user'),
  actorId: z.string().max(256).optional(),
});

type RouteContext = { params: Promise<{ instanceId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
  const { searchParams } = new URL(request.url);
  const tenantId = requireTenantIdParam(searchParams);
  if (!tenantId) {
    return NextResponse.json(
      { error: 'Missing tenantId query parameter', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const tenantDenied = assertMutatingTenantIdAllowed(tenantId, correlationId);
  if (tenantDenied) return tenantDenied;

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json().catch(() => ({})));
  } catch {
    return NextResponse.json(
      { error: 'Invalid body', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const { instanceId } = await context.params;
  const out = await resumeAskableWmInstance({
    tenantId,
    instanceId,
    correlationId,
    reason: body.reason,
    actorType: body.actorType,
    actorId: body.actorId,
  });

  if (out.ok === false) {
    return NextResponse.json(
      { error: out.error, correlationId },
      { status: out.httpStatus, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  return NextResponse.json(
    {
      instance: out.instance,
      correlationId,
      redisDispatch: out.redisDispatch,
      redisWake: out.redisWake,
    },
    { headers: { 'X-Correlation-Id': correlationId } },
  );
}
