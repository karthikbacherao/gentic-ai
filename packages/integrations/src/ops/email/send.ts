/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/email/send
 *
 * `email.send` — transactional send only in Phase 1 (Plan §4.6).
 */

import { z } from 'zod';

import { NO_MUTATING_RETRY } from '../../contracts/mutating-retry-policy.js';
import type { IntegrationOperation } from '../../runner/contracts.js';
import type { CadenceContract } from '../shared/cadence.js';
import {
  CONNECTOR_PIN_GOOGLE_MAIL,
  CONNECTOR_PIN_RESEND,
  CONNECTOR_PIN_SENDGRID,
  CONNECTOR_PIN_SMTP,
  CONNECTOR_PIN_ZOHO_MAIL,
} from '../shared/connector-pins.js';
import { runViaAdapter } from '../shared/run-via-adapter.js';

export const EMAIL_SEND_OP_ID = `email.send`;

const EMAIL_VENDORS = [
  `google`,
  `zoho`,
  `sendgrid`,
  `resend`,
  `smtp`,
] as const;

export const emailSendInputSchema = z.object({
  to: z.array(z.string().email()).min(1),
  subject: z.string().min(1),
  bodyText: z.string().optional(),
  bodyHtml: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type EmailSendInput = z.infer<typeof emailSendInputSchema>;

export const emailSendCadenceContract: CadenceContract = {
  supportedModes: [`pull_only`],
  dedupeKeySegment: `email:send`,
};

export const emailSendAccess = {
  maxCapabilityTier: 2 as const,
  allowedVendors: EMAIL_VENDORS,
};

/** Duplicate sends avoided — no L6 retry unless op gains idempotency (§8.2). */
export const emailSendMutatingRetryPolicy = NO_MUTATING_RETRY;

export const emailSendConnectorPins: Record<string, string> = {
  google: CONNECTOR_PIN_GOOGLE_MAIL,
  zoho: CONNECTOR_PIN_ZOHO_MAIL,
  sendgrid: CONNECTOR_PIN_SENDGRID,
  resend: CONNECTOR_PIN_RESEND,
  smtp: CONNECTOR_PIN_SMTP,
};

const ADAPTER_KEY = `sendEmailRaw`;

/**
 * Sends email through the vendor adapter (H7).
 *
 * @param ctx - Hydrated run context.
 */
export async function runEmailSend(
  ctx: Parameters<IntegrationOperation[`run`]>[0],
): Promise<unknown> {

  const input = emailSendInputSchema.parse(ctx.input);
  return runViaAdapter(ctx, EMAIL_SEND_OP_ID, ADAPTER_KEY, input);

}

export const emailSendOperation: IntegrationOperation<EmailSendInput, unknown> = {
  opId: EMAIL_SEND_OP_ID,
  access: emailSendAccess,
  run: runEmailSend,
};
