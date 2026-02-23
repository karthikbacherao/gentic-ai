/**
 * Initiate Sales Callback Workflow (AS-W-2-6)
 *
 * Initiates a phone call via Exotel connecting the customer (visitor) and a sales agent.
 * Used when a website agent collects the user's phone and promises a callback.
 */

import { createLogger } from '@/lib/utils/logger';
import {
  getWorkflow,
  updateWorkflowStatus,
  addWorkflowUpdate,
  WorkflowStatus,
  WorkflowUpdateType,
} from '../workflow-manager';

const logger = createLogger('sales-handoff-initiate-callback');

export interface InitiateSalesCallbackData {
  /** Customer/visitor phone number (Exotel format). */
  customerPhone: string;
  /** Sales agent phone number to connect (from handoffConfig.handoffPhoneNumbers). */
  salesPhone: string;
  /** Tenant and user for workflow ownership. */
  tenantId: string;
  userId: string;
  /** Optional context for the call (e.g. source, name). */
  context?: {
    name?: string;
    source?: string;
    sessionId?: string;
    agentId?: string;
  };
}

/**
 * Execute the initiate-sales-callback workflow: call Exotel (or internal API) to connect customer and sales number.
 */
export async function executeInitiateSalesCallback(
  workflowId: string,
  data: InitiateSalesCallbackData
): Promise<{ success: boolean; callId?: string; error?: string }> {
  const workflow = await getWorkflow(workflowId);
  if (!workflow) throw new Error(`Workflow ${workflowId} not found`);
  const userId = workflow.userId;

  try {
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.INFO,
      `Initiating sales callback: ${data.customerPhone} → ${data.salesPhone}`,
      undefined,
      { customerPhone: data.customerPhone, salesPhone: data.salesPhone }
    );

    const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'http://localhost:3000';
    const url = `${apiBaseUrl}/api/exotel/trigger-call`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerPhone: data.customerPhone,
        salesPhone: data.salesPhone,
        tenantId: data.tenantId,
        userId: data.userId,
        context: data.context,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = (body?.error || body?.message || `HTTP ${res.status}`) as string;
      await addWorkflowUpdate(workflowId, userId, WorkflowUpdateType.ERROR, `Callback failed: ${errMsg}`);
      return { success: false, error: errMsg };
    }

    const callId = body.callId ?? body.call_sid;
    await addWorkflowUpdate(
      workflowId,
      userId,
      WorkflowUpdateType.SUCCESS,
      'Sales callback initiated successfully',
      undefined,
      { callId }
    );
    logger.info('Sales callback initiated', {
      workflowId,
      customerPhone: data.customerPhone,
      salesPhone: data.salesPhone,
      callId,
    });
    return { success: true, callId };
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
