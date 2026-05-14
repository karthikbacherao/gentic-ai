import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { assertCanMutate, assertCanRead } from '@/lib/api-auth';
import { getCorrelationId, requireTenantIdParam } from '@/lib/wm-http';

const postBody = z.object({
  tenantId: z.string().min(1).max(256),
  definitionKey: z.string().min(1).max(256),
  definitionVersion: z.string().min(1).max(128),
  workflowClass: z.enum(['SYSTEM', 'TENANT']).optional(),
  sourceMarkdown: z.string().optional(),
  sourceArtifactRef: z.string().max(2048).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'DEPRECATED']).optional(),
});

export async function GET(request: NextRequest) {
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

  const definitionKey = searchParams.get('definitionKey')?.trim();
  const definitionVersion = searchParams.get('definitionVersion')?.trim();

  try {
    if (definitionKey && definitionVersion) {
      const one = await prisma.askableWmDefinition.findUnique({
        where: {
          askable_wm_def_tenant_key_version: {
            tenantId,
            definitionKey,
            definitionVersion,
          },
        },
      });
      if (!one) {
        return NextResponse.json(
          { error: 'Definition not found', correlationId },
          { status: 404, headers: { 'X-Correlation-Id': correlationId } },
        );
      }
      return NextResponse.json(
        { definition: one, correlationId },
        { headers: { 'X-Correlation-Id': correlationId } },
      );
    }

    const wc = searchParams.get('workflowClass')?.trim();
    const where = {
      tenantId,
      ...(wc === 'SYSTEM' || wc === 'TENANT'
        ? { workflowClass: wc as 'SYSTEM' | 'TENANT' }
        : {}),
    };

    const definitions = await prisma.askableWmDefinition.findMany({
      where,
      orderBy: [{ definitionKey: 'asc' }, { definitionVersion: 'asc' }],
      take: 200,
    });
    return NextResponse.json(
      { definitions, correlationId },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'List failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
  let body: z.infer<typeof postBody>;
  try {
    body = postBody.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: 'Invalid body', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  if (!body.sourceMarkdown?.trim() && !body.sourceArtifactRef?.trim()) {
    return NextResponse.json(
      { error: 'Provide sourceMarkdown and/or sourceArtifactRef', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const existing = await prisma.askableWmDefinition.findUnique({
    where: {
      askable_wm_def_tenant_key_version: {
        tenantId: body.tenantId,
        definitionKey: body.definitionKey,
        definitionVersion: body.definitionVersion,
      },
    },
  });

  if (existing) {
    return NextResponse.json(
      { definition: existing, created: false, correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  try {
    const definition = await prisma.askableWmDefinition.create({
      data: {
        tenantId: body.tenantId,
        definitionKey: body.definitionKey,
        definitionVersion: body.definitionVersion,
        workflowClass: body.workflowClass ?? 'TENANT',
        sourceMarkdown: body.sourceMarkdown,
        sourceArtifactRef: body.sourceArtifactRef,
        status: body.status ?? 'DRAFT',
      },
    });
    return NextResponse.json(
      { definition, created: true, correlationId },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Create failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}
