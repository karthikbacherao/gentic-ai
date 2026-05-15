import { createHash } from 'node:crypto';
import type { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  compileWorkflowWithLlm,
  compiledWorkflowGraphSchema,
  computePolicySnapshotHashFromCompiledGraph,
  hasCompileErrors,
  type CompileDiagnostic,
  type CompiledWorkflowGraph,
  type WorkflowIoSchemaDefinition,
} from '@repo/lib/gentic/wm';
import { getWorkflowCompilerGeminiApiKey, getWorkflowCompilerGeminiModel, getWorkflowCompilerMode } from '@/lib/env';

export type WmDefinitionRow = Awaited<ReturnType<typeof prisma.askableWmDefinition.create>>;

export type RegisterAskableWmDefinitionInput = {
  tenantId: string;
  definitionKey: string;
  definitionVersion: string;
  workflowClass?: 'SYSTEM' | 'TENANT';
  sourceMarkdown?: string | null;
  sourceArtifactRef?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'DEPRECATED';
  inputFormat?: 'markdown' | 'text' | 'auto';
  compilerModel?: string | null;
  /** Applied when compiling from `sourceMarkdown`; overrides model I/O hints. */
  workflowInputSchema?: WorkflowIoSchemaDefinition;
  workflowOutputSchema?: WorkflowIoSchemaDefinition;
  compile?: boolean;
  /**
   * **W5** bind path: validated graph JSON without LLM. Use with **`compile: false`**, or send **graph-only**
   * (no **`sourceMarkdown`** / **`sourceArtifactRef`**) to bind automatically.
   */
  compiledGraphJson?: unknown;
  /** W13 — owning component id (e.g. **`workflow-manager-dashboard`**, **`agent-mem`**). */
  registrationSource?: string | null;
};

export type RegisterAskableWmDefinitionResult =
  | {
      ok: true;
      created: boolean;
      definition: WmDefinitionRow;
      compileDiagnostics?: CompileDiagnostic[];
    }
  | { ok: false; error: 'missing_gemini_for_compile' }
  | {
      ok: false;
      error: 'compile_failed';
      graph: unknown;
      diagnostics: CompileDiagnostic[];
    };

/** Skip Supabase registration after disk save (e.g. local dev without Gemini). */
export function shouldRegisterDefinitionAfterFileSave(): boolean {
  return process.env.WORKFLOW_MANAGER_DISABLE_WM_REGISTER?.trim() !== '1';
}

/** Immutable version id from workflow body (D11): same bytes → same version row. */
export function definitionVersionFromContent(content: string): string {
  const h = createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 24);
  return `sha256-${h}`;
}

export async function registerAskableWmDefinition(
  input: RegisterAskableWmDefinitionInput,
): Promise<RegisterAskableWmDefinitionResult> {
  const md = input.sourceMarkdown?.trim();
  const art = input.sourceArtifactRef?.trim();
  const hasGraphInput = input.compiledGraphJson != null && input.compiledGraphJson !== undefined;
  const bindGraph = hasGraphInput && (input.compile === false || (!md && !art));

  if (!md && !art && !bindGraph) {
    throw new Error(
      'registerAskableWmDefinition: sourceMarkdown, sourceArtifactRef, or bindable compiledGraphJson required',
    );
  }

  const existing = await prisma.askableWmDefinition.findUnique({
    where: {
      askable_wm_def_tenant_key_version: {
        tenantId: input.tenantId,
        definitionKey: input.definitionKey,
        definitionVersion: input.definitionVersion,
      },
    },
  });

  if (existing) {
    return { ok: true, created: false, definition: existing };
  }

  const shouldCompile = input.compile !== false && Boolean(md);
  let compiledGraphJson: Prisma.InputJsonValue | undefined;
  let compileDiagnostics: CompileDiagnostic[] | undefined;
  let graphForHash: CompiledWorkflowGraph | undefined;

  if (bindGraph) {
    const parsed = compiledWorkflowGraphSchema.safeParse(input.compiledGraphJson);
    if (!parsed.success) {
      return {
        ok: false,
        error: 'compile_failed',
        graph: input.compiledGraphJson,
        diagnostics: [
          {
            level: 'error',
            message: `compiledGraphJson schema: ${parsed.error.message}`,
          },
        ],
      };
    }
    graphForHash = parsed.data;
    compiledGraphJson = parsed.data as Prisma.InputJsonValue;
  } else if (shouldCompile) {
    const apiKey = getWorkflowCompilerGeminiApiKey();
    if (!apiKey) {
      return { ok: false, error: 'missing_gemini_for_compile' };
    }
    const out = await compileWorkflowWithLlm({
      source: md!,
      inputFormat: input.inputFormat ?? 'auto',
      geminiApiKey: apiKey,
      model: input.compilerModel?.trim() || getWorkflowCompilerGeminiModel(),
      compilerMode: getWorkflowCompilerMode(),
      workflowInputSchema: input.workflowInputSchema,
      workflowOutputSchema: input.workflowOutputSchema,
    });
    compileDiagnostics = out.diagnostics;
    if (hasCompileErrors(out.diagnostics)) {
      return {
        ok: false,
        error: 'compile_failed',
        graph: out.graph,
        diagnostics: out.diagnostics,
      };
    }
    graphForHash = compiledWorkflowGraphSchema.parse(out.graph);
    compiledGraphJson = graphForHash as Prisma.InputJsonValue;
  }

  const policySnapshotHash = graphForHash ? computePolicySnapshotHashFromCompiledGraph(graphForHash) : '';

  const definition = await prisma.askableWmDefinition.create({
    data: {
      tenantId: input.tenantId,
      definitionKey: input.definitionKey,
      definitionVersion: input.definitionVersion,
      workflowClass: input.workflowClass ?? 'TENANT',
      sourceMarkdown: input.sourceMarkdown,
      sourceArtifactRef: input.sourceArtifactRef,
      status: input.status ?? 'DRAFT',
      compiledGraphJson,
      policySnapshotHash,
      registrationSource: input.registrationSource?.trim() || null,
    },
  });

  return {
    ok: true,
    created: true,
    definition,
    ...(compileDiagnostics?.length ? { compileDiagnostics } : {}),
  };
}
