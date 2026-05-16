/**
 * Packaged **AgentsRegistry** definition ids (`agents/defs/*.yaml` **agentId** values).
 * Update when adding or removing agent def files.
 */
export const PACKAGED_AGENT_IDS = [
  'askable.email_drafter',
  'askable.hitl',
  'askable.workflow_compiler',
  'askable.generic',
  'askable.structured_extract',
  'askable.web_fetch',
  'askable.crm_update',
] as const;

export type PackagedAgentId = (typeof PACKAGED_AGENT_IDS)[number];
