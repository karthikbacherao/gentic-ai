/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/phone/transcription-accept
 *
 * `phone.transcription.accept` — verified ingress (Design Spec §7).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import { CONNECTOR_PIN_ASKABLE_TELEPHONY } from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const PHONE_TRANSCRIPTION_ACCEPT_OP_ID = `phone.transcription.accept`;

const PHONE_VENDORS = [`askable`] as const;

export const phoneTranscriptionAcceptInputSchema = z.object({
  callId: z.string().min(1),
  tenantToken: z.string().min(1),
  transcriptSummary: z.string().optional(),
  transcriptRef: z.string().optional(),
  disposition: z.string().optional(),
});

export type PhoneTranscriptionAcceptInput = z.infer<
  typeof phoneTranscriptionAcceptInputSchema
>;

export const phoneTranscriptionAcceptAccess = {
  maxCapabilityTier: 2 as const,
  allowedVendors: PHONE_VENDORS,
};

export const phoneTranscriptionAcceptMutatingRetryPolicy = NO_MUTATING_RETRY;

export const phoneTranscriptionAcceptConnectorPins: Record<string, string> = {
  askable: CONNECTOR_PIN_ASKABLE_TELEPHONY,
};

const ADAPTER_KEY = `acceptTranscriptionRaw`;

/**
 * Accepts transcription webhook payload via adapter (H7).
 *
 * @param ctx - Hydrated run context.
 */
export async function runPhoneTranscriptionAccept(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = phoneTranscriptionAcceptInputSchema.parse(ctx.input);
  return runViaAdapter(
    ctx,
    PHONE_TRANSCRIPTION_ACCEPT_OP_ID,
    ADAPTER_KEY,
    input,
  );

}

export const phoneTranscriptionAcceptOperation: IntegrationOperation<
  PhoneTranscriptionAcceptInput,
  unknown
> = {
  opId: PHONE_TRANSCRIPTION_ACCEPT_OP_ID,
  access: phoneTranscriptionAcceptAccess,
  run: runPhoneTranscriptionAccept,
};
