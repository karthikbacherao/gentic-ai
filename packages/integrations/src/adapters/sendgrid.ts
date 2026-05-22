/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/sendgrid
 *
 * SendGrid mail send adapter (H18 — `email.send`).
 */

import type { EmailSendInput } from '../ops/email/send.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import { createStubVendorHandlers } from './stub-vendor.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { authenticatedOutboundFetch, readJsonBody } from './outbound-fetch.js';

const VENDOR_SENDGRID = `sendgrid`;
const SENDGRID_API_BASE = `https://api.sendgrid.com/v3`;

/**
 * SendGrid handlers; non-email ops remain stubbed.
 */
export function createSendgridHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR_SENDGRID);
  return {
    ...stub,
    sendEmailRaw: sendSendgridEmailRaw,
  };

}

/**
 * Sends transactional email via SendGrid v3 mail/send.
 */
async function sendSendgridEmailRaw(
  ctx: IntegrationRunContext<EmailSendInput>,
  input: EmailSendInput,
): Promise<{ messageId?: string; accepted: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const fromEmail = requireFilterString(filters, `fromEmail`);
  const fromName = optionalFilterString(filters, `fromName`);

  const content: { type: string; value: string }[] = [];
  if (input.bodyText) {
    content.push({ type: `text/plain`, value: input.bodyText });
  }
  if (input.bodyHtml) {
    content.push({ type: `text/html`, value: input.bodyHtml });
  }
  if (content.length === 0) {
    content.push({ type: `text/plain`, value: input.subject });
  }

  const payload = {
    personalizations: [
      {
        to: input.to.map((email) => ({ email })),
      },
    ],
    from: fromName
      ? { email: fromEmail, name: fromName }
      : { email: fromEmail },
    subject: input.subject,
    content,
  };

  const extraHeaders: Record<string, string> = {};
  if (input.idempotencyKey) {
    extraHeaders[`Idempotency-Key`] = input.idempotencyKey;
  }

  const response = await authenticatedOutboundFetch(ctx, {
    method: `POST`,
    url: `${SENDGRID_API_BASE}/mail/send`,
    body: JSON.stringify(payload),
    headers: extraHeaders,
  });

  if (!response.ok) {
    const body = await readJsonBody(response);
    const detail =
      typeof body.errors === `object`
        ? JSON.stringify(body.errors).slice(0, 500)
        : JSON.stringify(body).slice(0, 500);
    throw new Error(
      `SendGrid mail send failed (${response.status}): ${detail}`,
    );
  }

  const messageId = response.headers.get(`x-message-id`) ?? undefined;
  return { messageId, accepted: true };

}
