/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/phone/call-trigger
 *
 * `phone.call.trigger` — internal tenant token path (Design Spec §7).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import { CONNECTOR_PIN_ASKABLE_TELEPHONY } from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const PHONE_CALL_TRIGGER_OP_ID = `phone.call.trigger`;

const PHONE_VENDORS = [`askable`] as const;

export const phoneCallTriggerInputSchema = z.object({
  toE164: z.string().min(8),
  tenantToken: z.string().min(1),
  correlationId: z.string().optional(),
});

export type PhoneCallTriggerInput = z.infer<typeof phoneCallTriggerInputSchema>;

export const phoneCallTriggerAccess = {
  maxCapabilityTier: 2 as const,
  allowedVendors: PHONE_VENDORS,
};

export const phoneCallTriggerMutatingRetryPolicy = NO_MUTATING_RETRY;

export const phoneCallTriggerConnectorPins: Record<string, string> = {
  askable: CONNECTOR_PIN_ASKABLE_TELEPHONY,
};

const ADAPTER_KEY = `triggerCallRaw`;

/**
 * Triggers outbound call via Askable telephony adapter (H7).
 *
 * @param ctx - Hydrated run context.
 */
export async function runPhoneCallTrigger(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = phoneCallTriggerInputSchema.parse(ctx.input);
  return runViaAdapter(ctx, PHONE_CALL_TRIGGER_OP_ID, ADAPTER_KEY, input);

}

export const phoneCallTriggerOperation: IntegrationOperation<
  PhoneCallTriggerInput,
  unknown
> = {
  opId: PHONE_CALL_TRIGGER_OP_ID,
  access: phoneCallTriggerAccess,
  run: runPhoneCallTrigger,
};
