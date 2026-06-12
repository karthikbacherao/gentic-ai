import type { AskableWmDefinition } from '@repo/database/client';
import prisma from '@repo/database';
import {
  KNOWLEDGE_WM_DEFAULT_TENANT_ID,
  isKnowledgeSystemDefinitionKey,
} from '@repo/lib/gentic/wm';

type ResolveWmDefinitionInput = {
  tenantId: string;
  definitionKey: string;
  definitionVersion: string;
};

/**
 * Resolves a workflow definition for instance start.
 * Knowledge SYSTEM definitions fall back to pre-compiled default tenant bindings
 * unless the tenant has its own registered version.
 */
export async function resolveWmDefinitionForInstance(
  input: ResolveWmDefinitionInput,
): Promise<AskableWmDefinition | null> {
  const where = {
    askable_wm_def_tenant_key_version: {
      tenantId: input.tenantId,
      definitionKey: input.definitionKey,
      definitionVersion: input.definitionVersion,
    },
  };

  const tenantDefinition = await prisma.askableWmDefinition.findUnique({ where });
  if (tenantDefinition) {
    return tenantDefinition;
  }

  if (
    input.tenantId !== KNOWLEDGE_WM_DEFAULT_TENANT_ID &&
    isKnowledgeSystemDefinitionKey(input.definitionKey)
  ) {
    return prisma.askableWmDefinition.findUnique({
      where: {
        askable_wm_def_tenant_key_version: {
          tenantId: KNOWLEDGE_WM_DEFAULT_TENANT_ID,
          definitionKey: input.definitionKey,
          definitionVersion: input.definitionVersion,
        },
      },
    });
  }

  return null;
}
