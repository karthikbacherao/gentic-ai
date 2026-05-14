import { createHash } from 'node:crypto';
import type { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  compileWorkflowWithLlm,
  hasCompileErrors,
  type CompileDiagnostic,
} from '@repo/lib/gentic/wm';
import { getWorkflowCompilerGeminiApiKey, getWorkflowCompilerGeminiModel } from '@/lib/env';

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
  compile?: boolean;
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
  if (!md && !art) {
    throw new Error('registerAskableWmDefinition: sourceMarkdown or sourceArtifactRef required');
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

  if (shouldCompile) {
    const apiKey = getWorkflowCompilerGeminiApiKey();
    if (!apiKey) {
      return { ok: false, error: 'missing_gemini_for_compile' };
    }
    const out = await compileWorkflowWithLlm({
      source: md!,
      inputFormat: input.inputFormat ?? 'auto',
      geminiApiKey: apiKey,
      model: input.compilerModel?.trim() || getWorkflowCompilerGeminiModel(),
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
    compiledGraphJson = out.graph as Prisma.InputJsonValue;
  }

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
    },
  });

  return {
    ok: true,
    created: true,
    definition,
    ...(compileDiagnostics?.length ? { compileDiagnostics } : {}),
  };
}
