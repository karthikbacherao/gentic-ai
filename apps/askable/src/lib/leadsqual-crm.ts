/**
 * AS-WS-2-8: LeadsQual optional CRM integration.
 * When agent has leadsQualCrmConfig.enabled, push lead + qualification results and update status (e.g. to MQL).
 * v0.2.0: Stubbed — logs only; real POST to pushLeadUrl/updateStatusUrl can be added later.
 */

import { createLogger } from '@/lib/utils/logger';
import type { LeadsQualCrmConfig } from '@/lib/db/agentConfig';

const logger = createLogger('leadsqual-crm');

export interface LeadPayload {
  sessionId: string;
  summary?: string;
  collectedData?: Record<string, unknown>;
  timestamp: number;
  visitorId?: string;
  phoneNumber?: string;
  conversationType: string;
}

/**
 * Notify CRM (push lead and/or update status) when LeadsQual agent has CRM config enabled.
 * Stub: logs payload; future: POST to crmConfig.pushLeadUrl and crmConfig.updateStatusUrl.
 */
export async function notifyLeadsQualCrm(
  agentId: string,
  crmConfig: LeadsQualCrmConfig,
  payload: LeadPayload
): Promise<void> {
  if (!crmConfig?.enabled) return;

  logger.info('LeadsQual CRM (stub): would push lead and update status', {
    agentId,
    sessionId: payload.sessionId,
    pushLeadUrl: crmConfig.pushLeadUrl,
    updateStatusUrl: crmConfig.updateStatusUrl,
    mqlStatusValue: crmConfig.mqlStatusValue,
  });

  // Future: await fetch(crmConfig.pushLeadUrl, { method: 'POST', body: JSON.stringify(payload) });
  // Future: await fetch(crmConfig.updateStatusUrl, { method: 'PATCH', body: JSON.stringify({ status: crmConfig.mqlStatusValue }) });
}
