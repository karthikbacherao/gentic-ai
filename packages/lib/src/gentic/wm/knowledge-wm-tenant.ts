import { KNOWLEDGE_WM_DEFINITION_KEYS } from './knowledge-workflow-constants';

/**
 * Platform tenant that holds pre-compiled SYSTEM knowledge workflow definitions.
 * Per-tenant copies are registered only when an operator customizes KG workflows.
 */
export const KNOWLEDGE_WM_DEFAULT_TENANT_ID = 'genticGlobalConfig' as const;

export function isKnowledgeSystemDefinitionKey(definitionKey: string): boolean {
  return (
    definitionKey.startsWith('knowledge.') &&
    (KNOWLEDGE_WM_DEFINITION_KEYS as readonly string[]).includes(definitionKey)
  );
}
