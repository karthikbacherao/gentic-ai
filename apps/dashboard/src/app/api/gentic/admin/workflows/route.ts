/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/api/admin/workflows
 *
 * Wave 2 (P1X-4): compile + register proxy to Workflow Manager with
 * {@link validateWorkflowDependencies} gate before tenant definition register.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import {
  hasWorkflowDependencyErrors,
  validateWorkflowDependencies,
} from '@repo/lib/gentic/wm';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { workflowManagerAuthHeaders, workflowManagerBaseUrl } from '@/lib/gentic/admin/service-urls';
import { filterTenantWorkflowDefinitions } from '@/lib/gentic/admin/tenant-workflows';
import { loadWorkflowDependencyContext } from '@/lib/gentic/admin/workflow-dependency-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const compileSchema = z.object({
  action: z.literal('compile'),
  workflowSource: z.string().min(1),
  inputFormat: z.enum(['markdown', 'text', 'auto']).optional(),
});

type CompileDiagnostic = { level?: string; message?: string };
type DependencyIssue = { level: string; stepId?: string; code: string; message: string };

function summarizeCompileDiagnostics(
  diagnostics: CompileDiagnostic[],
  upstream?: { error?: unknown; status?: number },
): string {
  const errors = diagnostics
    .filter((d) => d.level === 'error')
    .map((d) => d.message?.trim())
    .filter((m): m is string => Boolean(m));
  if (errors.length > 0) {
    return errors.join(' ');
  }
  if (typeof upstream?.error === 'string' && upstream.error.trim()) {
    return upstream.error.trim();
  }
  if (upstream?.status === 401) {
    return 'Workflow Manager rejected the compile request (unauthorized). Check WORKFLOW_MANAGER_API_TOKEN matches on dashboard and Workflow Manager.';
  }
  if (upstream?.status === 503) {
    return 'Workflow Manager compile service is unavailable. Ensure Workflow Manager is running and a Gemini API key is configured.';
  }
  if (upstream?.status) {
    return `Workflow compile failed (HTTP ${upstream.status}).`;
  }
  return 'Workflow validation failed.';
}

function summarizeDependencyIssues(issues: DependencyIssue[]): string {
  const errors = issues
    .filter((i) => i.level === 'error')
    .map((i) => i.message.trim())
    .filter(Boolean);
  if (errors.length > 0) {
    return errors.join(' ');
  }
  return 'Workflow dependency validation failed.';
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

async function compileWorkflowSource(
  wmBase: string,
  workflowSource: string,
  inputFormat: 'markdown' | 'text' | 'auto' = 'markdown',
) {
  let res: Response;
  try {
    res = await fetch(`${wmBase}/api/v1/definitions/compile`, {
      method: 'POST',
      headers: workflowManagerAuthHeaders(),
      body: JSON.stringify({ workflowSource, inputFormat }),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to reach Workflow Manager';
    return {
      ok: false,
      graph: undefined,
      diagnostics: [{ level: 'error', message }],
      correlationId: undefined,
      model: undefined,
      failureMessage: `Could not reach Workflow Manager at ${wmBase}. ${message}`,
    };
  }

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const diagnostics = Array.isArray(json.diagnostics)
    ? (json.diagnostics as CompileDiagnostic[])
    : [];
  const compileErrors = diagnostics.filter((d) => d.level === 'error');
  return {
    ok: res.ok && compileErrors.length === 0,
    graph: json.graph,
    diagnostics,
    correlationId: json.correlationId as string | undefined,
    model: json.model as string | undefined,
    failureMessage: summarizeCompileDiagnostics(diagnostics, {
      error: json.error,
      status: res.status,
    }),
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  // Tenant-scoped DB read — do not proxy WM GET /definitions (global take:200 omit new tenants).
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
        compiledGraphJson: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  );

  return NextResponse.json({ success: true, definitions, source: 'database' });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return NextResponse.json(
      { success: false, error: 'WORKFLOW_MANAGER_BASE_URL is not configured' },
      { status: 503 },
    );
  }

  const body = await request.json();
  const action = body?.action;
  const depCtx = await loadWorkflowDependencyContext(session.tenantId);

  if (action === 'compile') {
    const parsed = compileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid compile body' }, { status: 400 });
    }

    const compiled = await compileWorkflowSource(
      wmBase,
      parsed.data.workflowSource,
      parsed.data.inputFormat ?? 'markdown',
    );

    const dependencyIssues: DependencyIssue[] = compiled.ok
      ? // P1X-4c–d: integration + knowledge scope checks after LLM compile.
        validateWorkflowDependencies(compiled.graph, depCtx).map((i) => ({
          level: i.level,
          stepId: i.stepId,
          code: i.code,
          message: i.message,
        }))
      : [];

    const dependencyErrors = dependencyIssues.filter((i) => i.level === 'error');
    const ok = compiled.ok && dependencyErrors.length === 0;
    const failureMessage = !compiled.ok
      ? compiled.failureMessage
      : summarizeDependencyIssues(dependencyIssues);

    return NextResponse.json(
      {
        success: ok,
        message: ok
          ? 'Workflow source validated successfully. You can register it when ready.'
          : failureMessage,
        ...(ok ? {} : { error: failureMessage }),
        ...(ok && compiled.graph ? { compiledGraph: compiled.graph } : {}),
        diagnostics: compiled.diagnostics.map((d) => ({
          level: d.level,
          message: d.message,
        })),
        dependencyIssues,
        correlationId: compiled.correlationId,
        model: compiled.model,
      },
      { status: ok ? 200 : 422 },
    );
  }

  if (action === 'register') {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid register body' }, { status: 400 });
    }

    const shouldCompile = parsed.data.compile ?? !parsed.data.compiledGraphJson;
    let compiledGraphJson = parsed.data.compiledGraphJson;

    if (shouldCompile) {
      const compiled = await compileWorkflowSource(wmBase, parsed.data.workflowSource);
      if (!compiled.ok) {
        return NextResponse.json(
          {
            success: false,
            error: compiled.failureMessage,
            diagnostics: compiled.diagnostics,
          },
          { status: 422 },
        );
      }

      const dependencyIssues = validateWorkflowDependencies(compiled.graph, depCtx);
      // P1X-4e: block register until dependency validation passes.
      if (hasWorkflowDependencyErrors(dependencyIssues)) {
        return NextResponse.json(
          {
            success: false,
            error: summarizeDependencyIssues(dependencyIssues),
            dependencyIssues,
          },
          { status: 422 },
        );
      }

      compiledGraphJson = compiled.graph;
    } else if (compiledGraphJson) {
      const dependencyIssues = validateWorkflowDependencies(compiledGraphJson, depCtx);
      if (hasWorkflowDependencyErrors(dependencyIssues)) {
        return NextResponse.json(
          {
            success: false,
            error: summarizeDependencyIssues(dependencyIssues),
            dependencyIssues,
          },
          { status: 422 },
        );
      }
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
        compile: false,
        compiledGraphJson,
        registrationSource: 'gentic-dashboard',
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
