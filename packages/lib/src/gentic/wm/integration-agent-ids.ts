/**
 * Packaged WM integration category agents (H34).
 */
export const INTEGRATION_CRM_AGENT_ID = `askable.integration.crm`;
export const INTEGRATION_EMAIL_AGENT_ID = `askable.integration.email`;
export const INTEGRATION_CALENDAR_AGENT_ID = `askable.integration.calendar`;
export const INTEGRATION_TELEPHONY_AGENT_ID = `askable.integration.telephony`;

export const PACKAGED_INTEGRATION_AGENT_IDS = [
  INTEGRATION_CRM_AGENT_ID,
  INTEGRATION_EMAIL_AGENT_ID,
  INTEGRATION_CALENDAR_AGENT_ID,
  INTEGRATION_TELEPHONY_AGENT_ID,
] as const;

export type PackagedIntegrationAgentId =
  (typeof PACKAGED_INTEGRATION_AGENT_IDS)[number];

export function isPackagedIntegrationAgentId(agentId: string): boolean {
  return (PACKAGED_INTEGRATION_AGENT_IDS as readonly string[]).includes(agentId);
}
