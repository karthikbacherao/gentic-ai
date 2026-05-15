import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { workflowIoSchemaDefinitionSchema } from '@repo/lib/gentic/wm';
import { registerAskableWmDefinition, type RegisterAskableWmDefinitionInput } from '@/lib/wm-register-definition';
import { assertCanMutate, assertCanRead, assertMutatingTenantIdAllowed } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { getWorkflowManagerMutatingTenantAllowlist } from '@/lib/env';
import { assertSystemWorkflowClassRegistrationAllowed } from '@/lib/wm-system-class';

const postBodySchema = z.object({
  tenantId: z.string().min(1),
  definitionKey: z.string().min(1),
  definitionVersion: z.string().min(1),
  workflowClass: z.enum(['SYSTEM', 'TENANT']).optional(),
  sourceMarkdown: z.string().optional().nullable(),
  sourceArtifactRef: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'DEPRECATED']).optional(),
  inputFormat: z.enum(['markdown', 'text', 'auto']).optional(),
  compilerModel: z.string().optional().nullable(),
  workflowInputSchema: workflowIoSchemaDefinitionSchema.optional(),
  workflowOutputSchema: workflowIoSchemaDefinitionSchema.optional(),
  compile: z.boolean().optional(),
  compiledGraphJson: z.unknown().optional(),
  /** W13 — owning component id (e.g. **`workflow-manager-dashboard`**, **`agent-mem`**). */
  registrationSource: z.string().min(1).max(256).optional(),
});

export async function GET(request: NextRequest) {
  const auth = assertCanRead(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
  const allow = getWorkflowManagerMutatingTenantAllowlist();
  const definitions = await prisma.askableWmDefinition.findMany({
    ...(allow?.length ? { where: { tenantId: { in: [...allow] } } } : {}),
    orderBy: [{ tenantId: 'asc' }, { definitionKey: 'asc' }, { definitionVersion: 'desc' }],
    take: 200,
  });

  return NextResponse.json(
    { definitions, correlationId },
    { headers: { 'X-Correlation-Id': correlationId } },
  );
}

export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const parsed = postBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid body', issues: parsed.error.flatten(), correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const tenantDenied = assertMutatingTenantIdAllowed(parsed.data.tenantId, correlationId);
  if (tenantDenied) return tenantDenied;

  const sysGate = assertSystemWorkflowClassRegistrationAllowed(
    request,
    parsed.data.workflowClass,
    correlationId,
  );
  if (sysGate) return sysGate;

  try {
    const result = await registerAskableWmDefinition(parsed.data as RegisterAskableWmDefinitionInput);
    if (result.ok === false) {
      if (result.error === 'missing_gemini_for_compile') {
        return NextResponse.json(
          {
            error:
              'Compilation requires a Gemini API key. Set WORKFLOW_MANAGER_GEMINI_API_KEY or GEMINI_API_KEY.',
            correlationId,
          },
          { status: 503, headers: { 'X-Correlation-Id': correlationId } },
        );
      }
      return NextResponse.json(
        {
          error: 'Workflow compilation failed',
          diagnostics: result.diagnostics,
          graph: result.graph,
          correlationId,
        },
        { status: 422, headers: { 'X-Correlation-Id': correlationId } },
      );
    }
    if (!result.created) {
      return NextResponse.json(
        {
          definition: result.definition,
          created: false,
          compileDiagnostics: result.compileDiagnostics,
          correlationId,
        },
        { status: 200, headers: { 'X-Correlation-Id': correlationId } },
      );
    }
    return NextResponse.json(
      {
        definition: result.definition,
        created: true,
        compileDiagnostics: result.compileDiagnostics,
        correlationId,
      },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json(
      { error: message, correlationId },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}
