/**
 * Packaged **AgentsRegistry** definition ids (`agents/defs/*.yaml` **agentId** values).
 * Update when adding or removing agent def files.
 */
export const PACKAGED_AGENT_IDS = [
  'askable.email_drafter',
  'askable.hitl',
  'askable.workflow_compiler',
  'askable.workflow_executor',
  'askable.generic',
  'askable.structured_extract',
  'askable.web_fetch',
  'askable.crm_update',
  'askable.integration.crm',
  'askable.integration.email',
  'askable.integration.calendar',
  'askable.integration.telephony',
  'askable.wm_lead_email',
] as const;

export type PackagedAgentId = (typeof PACKAGED_AGENT_IDS)[number];
