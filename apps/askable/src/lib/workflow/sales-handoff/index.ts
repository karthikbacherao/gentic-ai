/**
 * Sales Handoff Workflows (AS-W-2-6 / AS-W-2-6-C)
 *
 * - initiate-sales-callback: website agent collects phone → Twilio (default) or Exotel connects customer + sales agent.
 */

export { executeInitiateSalesCallback } from './initiate-sales-callback';
export type { InitiateSalesCallbackData } from './initiate-sales-callback';
export { runInitiateSalesCallbackWorkflow } from './sales-handoff-workflows';
