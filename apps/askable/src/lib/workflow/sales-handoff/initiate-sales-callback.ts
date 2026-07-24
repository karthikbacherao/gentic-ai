/**
 * Initiate Sales Callback Workflow (AS-W-2-6 / AS-W-2-6-C)
 *
 * Initiates a phone call connecting the customer (visitor) and a sales agent.
 * Default telephony provider is Twilio; Exotel remains supported via handoffConfig.telephonyProvider.
 */

import { createLogger } from '@/lib/utils/logger';
import {
  getWorkflow,
  addWorkflowUpdate,
  WorkflowUpdateType,
} from '../workflow-manager';
import { getHandoffAdapterForCallback, buildWhisperText } from '@/lib/handoff';
import type { HandoffConfig } from '@/lib/db/agentConfig';

const logger = createLogger('sales-handoff-initiate-callback');

export interface InitiateSalesCallbackData {
  /** Customer/visitor phone number (E.164 preferred). */
  customerPhone: string;
  /** Sales agent phone number to connect (from handoffConfig.handoffPhoneNumbers). */
  salesPhone: string;
  /** Tenant and user for workflow ownership. */
  tenantId: string;
  userId: string;
  /** Optional handoff config for provider resolution (defaults to Twilio). */
  handoffConfig?: HandoffConfig | null;
  /** Optional context for the call (e.g. source, name). */
  context?: {
    name?: string;
    source?: string;
    sessionId?: string;
    agentId?: string;
    whisperText?: string;
  };
}

/**
 * Execute the initiate-sales-callback workflow via the resolved telephony adapter.
 */
export async function executeInitiateSalesCallback(
  workflowId: string,
  data: InitiateSalesCallbackData
): Promise<{ success: boolean; callId?: string; provider?: string; error?: string }> {
  const workflow = await getWorkflow(workflowId);
  if (!workflow) throw new Error(`Workflow ${workflowId} not found`);
  const userId = workflow.userId;

  try {
    const adapter = getHandoffAdapterForCallback(data.handoffConfig);
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.INFO,
      `Initiating sales callback via ${adapter.provider}: ${data.customerPhone} → ${data.salesPhone}`,
      undefined,
      { customerPhone: data.customerPhone, salesPhone: data.salesPhone, provider: adapter.provider }
    );

    const whisperText =
      data.context?.whisperText ||
      buildWhisperText(
        data.context?.name
          ? `Callback requested${data.context.name ? ` for ${data.context.name}` : ''}.`
          : undefined,
      );

    const result = await adapter.initiateSalesCallback({
      customerPhoneE164: data.customerPhone,
      salesPhoneE164: data.salesPhone,
      sessionId: data.context?.sessionId,
      siteId: data.context?.agentId,
      name: data.context?.name,
      whisperText,
    });

    if (!result.ok) {
      const errMsg = result.error || 'Callback failed';
      await addWorkflowUpdate(workflowId, userId, WorkflowUpdateType.ERROR, `Callback failed: ${errMsg}`);
      return { success: false, provider: result.provider, error: errMsg };
    }

    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      `Sales callback initiated successfully via ${result.provider}`,
      undefined,
      { callId: result.providerRef, provider: result.provider }
    );
    logger.info('Sales callback initiated', {
      workflowId,
      provider: result.provider,
      customerPhone: data.customerPhone,
      salesPhone: data.salesPhone,
      callId: result.providerRef,
    });
    return { success: true, callId: result.providerRef, provider: result.provider };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    logger.error('Error initiating sales callback', {
      error: errMsg,
      workflowId,
      data,
    });
    await addWorkflowUpdate(workflowId, userId, WorkflowUpdateType.ERROR, `Failed: ${errMsg}`);
    return { success: false, error: errMsg };
  }
}
