import { KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS } from '@repo/lib/gentic/wm';

export type WorkflowDefinitionLike = {
  definitionKey: string;
  workflowClass?: string | null;
};

/** Tenant-authored workflows only — hides platform knowledge / mem system definitions. */
export function isTenantWorkflowDefinition(def: WorkflowDefinitionLike): boolean {
  if (def.workflowClass === 'SYSTEM') {
    return false;
  }
  if (def.definitionKey.startsWith('knowledge.')) {
    return false;
  }
  if (def.definitionKey.startsWith('agent-mem.')) {
    return false;
  }
  return !KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS.includes(
    def.definitionKey as (typeof KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS)[number],
  );
}

export function filterTenantWorkflowDefinitions<T extends WorkflowDefinitionLike>(
  definitions: T[],
): T[] {
  return definitions.filter(isTenantWorkflowDefinition);
}
