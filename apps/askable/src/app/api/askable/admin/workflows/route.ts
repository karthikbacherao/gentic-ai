import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { workflowManagerAuthHeaders, workflowManagerBaseUrl } from '@/lib/admin/service-urls';
import { filterTenantWorkflowDefinitions } from '@/lib/admin/tenant-workflows';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const compileSchema = z.object({
  action: z.literal('compile'),
  workflowSource: z.string().min(1),
  inputFormat: z.enum(['markdown', 'text', 'auto']).optional(),
});

type CompileDiagnostic = { level?: string; message?: string };

function summarizeCompileDiagnostics(diagnostics: CompileDiagnostic[]): string {
  const errors = diagnostics
    .filter((d) => d.level === 'error')
    .map((d) => d.message?.trim())
    .filter((m): m is string => Boolean(m));
  if (errors.length > 0) {
    return errors.join(' ');
  }
  return 'Workflow validation failed.';
}

function stripCompiledGraph<T extends { compiledGraphJson?: unknown }>(definition: T) {
  const { compiledGraphJson: _compiledGraphJson, ...rest } = definition;
  return rest;
}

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
      const definitions = filterTenantWorkflowDefinitions(
        (json.definitions ?? [])
          .filter((d: { tenantId?: string }) => d.tenantId === session.tenantId)
          .map(stripCompiledGraph),
      );
      return NextResponse.json({ success: true, definitions, source: 'workflow-manager' });
    }
  }

  const definitions = filterTenantWorkflowDefinitions(
    await prisma.askableWmDefinition.findMany({
      where: { tenantId: session.tenantId, workflowClass: 'TENANT' },
      orderBy: [{ definitionKey: 'asc' }, { definitionVersion: 'desc' }],
      take: 100,
      select: {
        id: true,
        tenantId: true,
        definitionKey: true,
        definitionVersion: true,
        workflowClass: true,
        status: true,
        policySnapshotHash: true,
        sourceMarkdown: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  );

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
    const diagnostics = Array.isArray(json.diagnostics)
      ? (json.diagnostics as CompileDiagnostic[])
      : [];
    const compileErrors = diagnostics.filter((d) => d.level === 'error');
    const ok = res.ok && compileErrors.length === 0;
    const failureMessage = summarizeCompileDiagnostics(diagnostics);
    const successMessage =
      'Workflow source validated successfully. You can register it when ready.';

    return NextResponse.json(
      {
        success: ok,
        message: ok ? successMessage : failureMessage,
        ...(ok ? {} : { error: failureMessage }),
        diagnostics: diagnostics.map((d) => ({
          level: d.level,
          message: d.message,
        })),
        correlationId: json.correlationId,
        model: json.model,
      },
      { status: ok ? 200 : 422 },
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
