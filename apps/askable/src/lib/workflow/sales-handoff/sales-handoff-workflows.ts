/**
 * Sales Handoff Workflows (AS-W-2-6)
 *
 * Create and run workflows for sales handoff:
 * - Initiate sales callback (website: collect phone → Exotel connects customer + sales agent).
 */

import { createLogger } from '@/lib/utils/logger';
import { createWorkflow, updateWorkflowStatus, WorkflowStatus } from '../workflow-manager';
import { executeInitiateSalesCallback, InitiateSalesCallbackData } from './initiate-sales-callback';

const logger = createLogger('sales-handoff-workflows');

/**
 * Create and execute the initiate-sales-callback workflow.
 * Returns workflow ID and a description string for "workflow executed" in call summary.
 */
export async function runInitiateSalesCallbackWorkflow(
  data: InitiateSalesCallbackData
): Promise<{ workflowId: string; actionDescription: string }> {
  const workflow = await createWorkflow({
    tenantId: data.tenantId,
    userId: data.userId,
    title: 'Sales callback',
    description: `Connect ${data.customerPhone} with sales agent ${data.salesPhone}`,
    type: 'sales_handoff_initiate_callback',
    config: data as unknown as Record<string, unknown>,
  });

  const result = await executeInitiateSalesCallback(workflow.id, data);
  await updateWorkflowStatus(workflow.id, result.success ? WorkflowStatus.COMPLETED : WorkflowStatus.FAILED);

  const providerLabel = result.provider ?? 'telephony';
  const actionDescription = result.success
    ? `Sales callback initiated via ${providerLabel} (customer and sales agent connected).`
    : `Sales callback requested but failed: ${result.error ?? 'unknown'}.`;
  logger.info('Initiate sales callback workflow finished', {
    workflowId: workflow.id,
    customerPhone: data.customerPhone,
    salesPhone: data.salesPhone,
    provider: result.provider,
  });
  return { workflowId: workflow.id, actionDescription };
}
