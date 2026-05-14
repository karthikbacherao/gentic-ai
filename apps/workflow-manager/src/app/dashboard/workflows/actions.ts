'use server';

import { revalidatePath } from 'next/cache';
import { assertValidDefinitionId, writeDefinitionMarkdown, createDefinitionIfMissing } from '@/lib/definitions-store';
import {
  definitionVersionFromContent,
  registerAskableWmDefinition,
  shouldRegisterDefinitionAfterFileSave,
} from '@/lib/wm-register-definition';
import { getWorkflowManagerDefaultTenantId } from '@/lib/env';

export type SaveWorkflowDefinitionResult =
  | { ok: true; warning?: string }
  | { error: string };

export async function saveWorkflowDefinition(
  id: string,
  content: string,
): Promise<SaveWorkflowDefinitionResult> {
  try {
    assertValidDefinitionId(id);
    await writeDefinitionMarkdown(id, content);
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Save failed' };
  }

  if (shouldRegisterDefinitionAfterFileSave()) {
    try {
      const wm = await registerAskableWmDefinition({
        tenantId: getWorkflowManagerDefaultTenantId(),
        definitionKey: id,
        definitionVersion: definitionVersionFromContent(content),
        sourceMarkdown: content,
        inputFormat: 'auto',
        compile: true,
        registrationSource: 'workflow-manager-dashboard',
      });
      if (wm.ok === false) {
        if (wm.error === 'missing_gemini_for_compile') {
          revalidatePath(`/dashboard/editor/${id}`);
          revalidatePath('/dashboard/workflows');
          return {
            ok: true,
            warning:
              'Saved to disk. Supabase WM registry skipped: set WORKFLOW_MANAGER_GEMINI_API_KEY or GEMINI_API_KEY to compile and register.',
          };
        }
        revalidatePath(`/dashboard/editor/${id}`);
        revalidatePath('/dashboard/workflows');
        return {
          ok: true,
          warning: `Saved to disk. WM compile failed: ${wm.diagnostics.map((d) => d.message).join('; ')}`,
        };
      }
    } catch (e) {
      revalidatePath(`/dashboard/editor/${id}`);
      revalidatePath('/dashboard/workflows');
      return {
        ok: true,
        warning: `Saved to disk. WM registration failed: ${e instanceof Error ? e.message : 'Unknown error'}`,
      };
    }
  }

  revalidatePath(`/dashboard/editor/${id}`);
  revalidatePath('/dashboard/workflows');
  return { ok: true };
}

export type CreateWorkflowDefinitionResult =
  | { ok: true; id: string; wmFlash?: 'skip_gemini' | 'reg_failed' }
  | { error: string };

export async function createWorkflowDefinition(
  id: string,
  initialContent?: string,
): Promise<CreateWorkflowDefinitionResult> {
  const initial = initialContent ?? `# ${id}\n\n`;
  try {
    assertValidDefinitionId(id);
    const created = await createDefinitionIfMissing(id, initial);
    if (!created) {
      return { error: 'Definition already exists' };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Create failed' };
  }

  if (shouldRegisterDefinitionAfterFileSave()) {
    try {
      const wm = await registerAskableWmDefinition({
        tenantId: getWorkflowManagerDefaultTenantId(),
        definitionKey: id,
        definitionVersion: definitionVersionFromContent(initial),
        sourceMarkdown: initial,
        inputFormat: 'auto',
        compile: true,
        registrationSource: 'workflow-manager-dashboard',
      });
      if (wm.ok === false) {
        if (wm.error === 'missing_gemini_for_compile') {
          revalidatePath('/dashboard/workflows');
          return { ok: true, id, wmFlash: 'skip_gemini' };
        }
        if (wm.error === 'compile_failed') {
          revalidatePath('/dashboard/workflows');
          return {
            error: `WM compile failed: ${wm.diagnostics.map((d) => d.message).join('; ')}`,
          };
        }
      }
    } catch {
      revalidatePath('/dashboard/workflows');
      return {
        ok: true,
        id,
        wmFlash: 'reg_failed',
      };
    }
  }

  revalidatePath('/dashboard/workflows');
  return { ok: true, id };
}
