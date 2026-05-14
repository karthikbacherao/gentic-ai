import { NextResponse, type NextRequest } from 'next/server';
import prisma from '@repo/database';
import { assertCanRead, assertMutatingTenantIdAllowed } from '@/lib/api-auth';
import { getCorrelationId, requireTenantIdParam } from '@/lib/wm-http';

type RouteContext = { params: Promise<{ definitionKey: string; definitionVersion: string }> };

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

  const { definitionKey: rawKey, definitionVersion: rawVer } = await context.params;
  const definitionKey = decodeURIComponent(rawKey);
  const definitionVersion = decodeURIComponent(rawVer);

  try {
    const definition = await prisma.askableWmDefinition.findFirst({
      where: { tenantId, definitionKey, definitionVersion },
    });

    if (!definition) {
      return NextResponse.json(
        { error: 'Definition not found', correlationId },
        { status: 404, headers: { 'X-Correlation-Id': correlationId } },
      );
    }

    return NextResponse.json(
      { definition, correlationId },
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
