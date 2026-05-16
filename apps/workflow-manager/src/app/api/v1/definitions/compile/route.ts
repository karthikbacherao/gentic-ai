import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  compileWorkflowWithLlm,
  hasCompileErrors,
  workflowIoSchemaDefinitionSchema,
} from '@repo/lib/gentic/wm';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { getWorkflowCompilerGeminiApiKey, getWorkflowCompilerGeminiModel, getWorkflowCompilerMode } from '@/lib/env';

const postBody = z
  .object({
    workflowSource: z.string().min(1).optional(),
    /** @deprecated use workflowSource — same field stored as definition source */
    sourceMarkdown: z.string().min(1).optional(),
    inputFormat: z.enum(['markdown', 'text', 'auto']).optional(),
    model: z.string().max(128).optional(),
    /** **D1.2** — override **`WORKFLOW_MANAGER_WORKFLOW_COMPILER_MODE`** for this request. */
    compilerMode: z.enum(['legacy_json', 'registry_tools']).optional(),
    /** WM spec **D10** — optional workflow instance input schema for the compiled graph. */
    inputSchema: workflowIoSchemaDefinitionSchema.optional(),
    /** WM spec **D10** — optional workflow instance output schema for the compiled graph. */
    outputSchema: workflowIoSchemaDefinitionSchema.optional(),
  })
  .refine((d) => Boolean((d.workflowSource ?? d.sourceMarkdown)?.trim()), {
    message: 'Provide workflowSource or sourceMarkdown',
  });

/** Preview Markdown or plain text → compiled graph via LLM (no DB write). WM spec §7. */
export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);

  let body: z.infer<typeof postBody>;
  try {
    body = postBody.parse(await request.json());
  } catch {
    return NextResponse.json(
      {
        error:
          'Invalid body: { workflowSource | sourceMarkdown, inputFormat?, model?, compilerMode?, inputSchema?, outputSchema? }',
        correlationId,
      },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const apiKey = getWorkflowCompilerGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'No Gemini API key configured. Set WORKFLOW_MANAGER_GEMINI_API_KEY, GEMINI_API_KEY, or GOOGLE_GENERATIVE_AI_API_KEY.',
        correlationId,
      },
      { status: 503, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const source = (body.workflowSource ?? body.sourceMarkdown)!.trim();
  const model = body.model?.trim() || getWorkflowCompilerGeminiModel();

  const { graph, diagnostics } = await compileWorkflowWithLlm({
    source,
    inputFormat: body.inputFormat ?? 'auto',
    geminiApiKey: apiKey,
    model,
    compilerMode: body.compilerMode ?? getWorkflowCompilerMode(),
    workflowInputSchema: body.inputSchema,
    workflowOutputSchema: body.outputSchema,
  });

  const status = hasCompileErrors(diagnostics) ? 422 : 200;

  return NextResponse.json(
    { graph, diagnostics, correlationId, model },
    { status, headers: { 'X-Correlation-Id': correlationId } },
  );
}
