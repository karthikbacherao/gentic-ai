/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/resend
 *
 * Resend email adapter (H19).
 */

import type { EmailSendInput } from '../ops/email/send.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `resend`;
const RESEND_API = `https://api.resend.com`;

export function createResendHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    ...stub,
    sendEmailRaw: sendResendEmailRaw,
  };

}

async function sendResendEmailRaw(
  ctx: IntegrationRunContext<EmailSendInput>,
  input: EmailSendInput,
): Promise<{ id?: string; accepted: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const from =
    optionalFilterString(filters, `fromEmail`) ??
    requireFilterString(filters, `from`);

  const payload: Record<string, unknown> = {
    from,
    to: input.to,
    subject: input.subject,
  };
  if (input.bodyHtml) {
    payload.html = input.bodyHtml;
  }
  if (input.bodyText) {
    payload.text = input.bodyText;
  }

  const headers: Record<string, string> = {};
  if (input.idempotencyKey) {
    headers[`Idempotency-Key`] = input.idempotencyKey;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${RESEND_API}/emails`,
    body: JSON.stringify(payload),
    headers,
  });

  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Resend send failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }

  return {
    id: typeof body.id === `string` ? body.id : undefined,
    accepted: true,
  };

}
