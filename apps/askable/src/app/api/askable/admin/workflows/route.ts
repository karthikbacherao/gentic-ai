import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { workflowManagerAuthHeaders, workflowManagerBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const compileSchema = z.object({
  action: z.literal('compile'),
  workflowSource: z.string().min(1),
  inputFormat: z.enum(['markdown', 'text', 'auto']).optional(),
});

const registerSchema = z.object({
  action: z.literal('register'),
  definitionKey: z.string().min(1),
  definitionVersion: z.string().min(1),
  workflowSource: z.string().min(1),
  status: z.enum(['DRAFT', 'PUBLISHED', 'DEPRECATED']).optional(),
  compiledGraphJson: z.unknown().optional(),
  compile: z.boolean().optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const wmBase = workflowManagerBaseUrl();
  if (wmBase) {
    const res = await fetch(`${wmBase}/api/v1/definitions`, {
      headers: workflowManagerAuthHeaders(),
    });
    if (res.ok) {
      const json = await res.json();
      const definitions = (json.definitions ?? []).filter(
        (d: { tenantId?: string }) => d.tenantId === session.tenantId,
      );
      return NextResponse.json({ success: true, definitions, source: 'workflow-manager' });
    }
  }

  const definitions = await prisma.askableWmDefinition.findMany({
    where: { tenantId: session.tenantId },
    orderBy: [{ definitionKey: 'asc' }, { definitionVersion: 'desc' }],
    take: 100,
  });

  return NextResponse.json({ success: true, definitions, source: 'database' });
}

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

  const body = await request.json();
  const action = body?.action;

  if (action === 'compile') {
    const parsed = compileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid compile body' }, { status: 400 });
    }
    const res = await fetch(`${wmBase}/api/v1/definitions/compile`, {
      method: 'POST',
      headers: workflowManagerAuthHeaders(),
      body: JSON.stringify({
        workflowSource: parsed.data.workflowSource,
        inputFormat: parsed.data.inputFormat ?? 'markdown',
      }),
    });
    const json = await res.json();
    return NextResponse.json(
      { success: res.ok, ...json },
      { status: res.status },
    );
  }

  if (action === 'register') {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid register body' }, { status: 400 });
    }
    const res = await fetch(`${wmBase}/api/v1/definitions`, {
      method: 'POST',
      headers: workflowManagerAuthHeaders(),
      body: JSON.stringify({
        tenantId: session.tenantId,
        definitionKey: parsed.data.definitionKey,
        definitionVersion: parsed.data.definitionVersion,
        workflowClass: 'TENANT',
        sourceMarkdown: parsed.data.workflowSource,
        status: parsed.data.status ?? 'PUBLISHED',
        compile: parsed.data.compile ?? !parsed.data.compiledGraphJson,
        compiledGraphJson: parsed.data.compiledGraphJson,
        registrationSource: 'askable-dashboard',
      }),
    });
    const json = await res.json();
    return NextResponse.json(
      { success: res.ok, ...json },
      { status: res.status },
    );
  }

  return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
}
