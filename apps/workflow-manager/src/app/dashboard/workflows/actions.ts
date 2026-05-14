'use server';

import { revalidatePath } from 'next/cache';
import { assertValidDefinitionId, writeDefinitionMarkdown, createDefinitionIfMissing } from '@/lib/definitions-store';

export async function saveWorkflowDefinition(id: string, content: string): Promise<{ ok: true } | { error: string }> {
  try {
    assertValidDefinitionId(id);
    await writeDefinitionMarkdown(id, content);
    revalidatePath(`/dashboard/editor/${id}`);
    revalidatePath('/dashboard/workflows');
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Save failed' };
  }
}

export async function createWorkflowDefinition(
  id: string,
  initialContent?: string,
): Promise<{ ok: true; id: string } | { error: string }> {
  try {
    assertValidDefinitionId(id);
    const initial = initialContent ?? `# ${id}\n\n`;
    const created = await createDefinitionIfMissing(id, initial);
    if (!created) {
      return { error: 'Definition already exists' };
    }
    revalidatePath('/dashboard/workflows');
    return { ok: true, id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Create failed' };
  }
}
