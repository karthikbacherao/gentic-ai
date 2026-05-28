import { KNOWLEDGE_WM_DEFINITION_KEYS } from './knowledge-workflow-constants';

/**
 * **D1.2-9** — **SYSTEM** **`definitionKey`** values registered for platform memory / ingest paths.
 * **WM SYSTEM instance** creation for full observability is **Phase 2** optional (see Phase 1 build plan §D.1.2).
 *
 * **`mem.node.added`** and similar strings are **Mem workflow event types** (**`MemWorkflowEvent`**), not WM definition keys.
 */
export const KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS = [
  'agent-mem.events.ingest',
  ...KNOWLEDGE_WM_DEFINITION_KEYS,
] as const;

export type KnownSystemWorkflowDefinitionKey = (typeof KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS)[number];
