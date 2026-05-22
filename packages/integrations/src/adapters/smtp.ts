/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/smtp
 *
 * Tenant SMTP adapter (H20).
 */

import { createTransport } from 'nodemailer';

import type { EmailSendInput } from '../ops/email/send.js';
import type { IntegrationRunContext } from '../runner/contracts.js';
import type { Phase1AdapterHandlers } from './contracts.js';
import {
  readConnectionSecretPlaintext,
  parseJsonConnectionSecret,
} from './connection-secret.js';
import {
  optionalFilterString,
  readProfileFilters,
  requireFilterString,
} from './profile-filters.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `smtp`;

interface SmtpSecret {
  host: string;
  port: number;
  user: string;
  pass: string;
  secure?: boolean;
}

export function createSmtpHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    ...stub,
    sendEmailRaw: sendSmtpEmailRaw,
  };

}

async function resolveSmtpConfig(
  ctx: IntegrationRunContext,
): Promise<SmtpSecret> {

  const plaintext = await readConnectionSecretPlaintext(ctx);
  const parsed = parseJsonConnectionSecret<SmtpSecret>(plaintext);
  if (
    parsed?.host &&
    parsed?.user &&
    parsed?.pass &&
    Number.isFinite(Number(parsed.port))
  ) {
    return {
      host: parsed.host,
      port: Number(parsed.port),
      user: parsed.user,
      pass: parsed.pass,
      secure: parsed.secure === true,
    };
  }
  throw new Error(
    `SMTP secret must be JSON: { host, port, user, pass, secure? }`,
  );

}

async function sendSmtpEmailRaw(
  ctx: IntegrationRunContext<EmailSendInput>,
  input: EmailSendInput,
): Promise<{ messageId?: string; accepted: boolean }> {

  const smtp = await resolveSmtpConfig(ctx);
  const filters = readProfileFilters(ctx.binding);
  const fromEmail = requireFilterString(filters, `fromEmail`);
  const fromName = optionalFilterString(filters, `fromName`);

  const transport = createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure ?? smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  });

  const info = await transport.sendMail({
    from: fromName ? `"${fromName}" <${fromEmail}>` : fromEmail,
    to: input.to.join(`, `),
    subject: input.subject,
    text: input.bodyText,
    html: input.bodyHtml,
  });

  return {
    messageId: info.messageId,
    accepted: true,
  };

}
