import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@repo/database';
import { assertCanRead, assertMutatingTenantIdAllowed } from '@/lib/api-auth';
import { getCorrelationId, requireTenantIdParam } from '@/lib/wm-http';

type RouteContext = { params: Promise<{ instanceId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const auth = assertCanRead(request);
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

  const transitionTake = Math.min(
    Math.max(Number(searchParams.get('transitionLimit') ?? '500') || 500, 1),
    500,
  );

  const { instanceId } = await context.params;

  try {
    const instance = await prisma.askableWmInstance.findFirst({
      where: { id: instanceId, tenantId },
      include: {
        transitions: { orderBy: { seq: 'asc' }, take: transitionTake },
      },
    });

    if (!instance) {
      return NextResponse.json(
        { error: 'Instance not found', correlationId },
        { status: 404, headers: { 'X-Correlation-Id': correlationId } },
      );
    }

    return NextResponse.json(
      { instance, correlationId },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Get failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}
