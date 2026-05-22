/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/google
 *
 * Google Workspace Gmail + Calendar adapter (H21).
 */

import { JWT } from 'google-auth-library';

import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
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
import { readJsonBody } from './outbound-fetch.js';
import { createStubVendorHandlers } from './stub-vendor.js';

const VENDOR = `google`;

interface GoogleServiceAccountSecret {
  client_email: string;
  private_key: string;
}

export function createGoogleHandlers(): Phase1AdapterHandlers {

  const stub = createStubVendorHandlers(VENDOR);
  return {
    listContactsRaw: stub.listContactsRaw,
    patchContactRaw: stub.patchContactRaw,
    sendEmailRaw: sendGoogleEmailRaw,
    createMeetingRaw: createGoogleMeetingRaw,
    cancelMeetingRaw: cancelGoogleMeetingRaw,
    triggerCallRaw: stub.triggerCallRaw,
    acceptTranscriptionRaw: stub.acceptTranscriptionRaw,
  };

}

async function getGoogleAccessToken(
  ctx: IntegrationRunContext,
  scopes: string[],
): Promise<string> {

  const plaintext = await readConnectionSecretPlaintext(ctx);
  const sa = parseJsonConnectionSecret<GoogleServiceAccountSecret>(plaintext);
  const filters = readProfileFilters(ctx.binding);
  const subject = optionalFilterString(filters, `delegatedUserEmail`);

  if (sa?.client_email && sa?.private_key) {
    const client = new JWT({
      email: sa.client_email,
      key: sa.private_key.replace(/\\n/g, `\n`),
      scopes,
      subject,
    });
    const token = await client.getAccessToken();
    if (!token.token) {
      throw new Error(`Google service account token exchange failed`);
    }
    return token.token;
  }

  const oauth = parseJsonConnectionSecret<{ accessToken?: string }>(
    plaintext,
  );
  if (oauth?.accessToken) {
    return oauth.accessToken;
  }

  if (!plaintext.includes(`{`)) {
    return plaintext;
  }

  throw new Error(
    `Google secret must be service account JSON or { accessToken }`,
  );

}

async function googleFetch(
  ctx: IntegrationRunContext,
  url: string,
  init: { method: string; body?: string; scopes: string[] },
): Promise<Response> {

  const token = await getGoogleAccessToken(ctx, init.scopes);
  return ctx.http.fetch({
    tenantId: ctx.tenantId,
    connectionId: ctx.connectionId,
    opId: ctx.opId,
    vendor: VENDOR,
    method: init.method,
    url,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `application/json`,
    },
    body: init.body,
    idempotent: init.method === `GET`,
  });

}

function buildRfc822Raw(params: {
  from: string;
  to: string[];
  subject: string;
  bodyText?: string;
  bodyHtml?: string;
}): string {

  const lines = [
    `From: ${params.from}`,
    `To: ${params.to.join(`, `)}`,
    `Subject: ${params.subject}`,
    `MIME-Version: 1.0`,
  ];
  if (params.bodyHtml) {
    lines.push(`Content-Type: text/html; charset=UTF-8`, ``, params.bodyHtml);
  } else {
    lines.push(
      `Content-Type: text/plain; charset=UTF-8`,
      ``,
      params.bodyText ?? params.subject,
    );
  }
  return lines.join(`\r\n`);

}

async function sendGoogleEmailRaw(
  ctx: IntegrationRunContext<EmailSendInput>,
  input: EmailSendInput,
): Promise<{ id?: string; accepted: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const fromEmail = requireFilterString(filters, `fromEmail`);
  const userId =
    optionalFilterString(filters, `gmailUserId`) ?? fromEmail;
  const raw = buildRfc822Raw({
    from: fromEmail,
    to: input.to,
    subject: input.subject,
    bodyText: input.bodyText,
    bodyHtml: input.bodyHtml,
  });
  const encoded = Buffer.from(raw)
    .toString(`base64`)
    .replace(/\+/g, `-`)
    .replace(/\//g, `_`)
    .replace(/=+$/, ``);

  const url =
    `https://gmail.googleapis.com/gmail/v1/users/${encodeURIComponent(userId)}/messages/send`;
  const response = await googleFetch(ctx, url, {
    method: `POST`,
    body: JSON.stringify({ raw: encoded }),
    scopes: [`https://www.googleapis.com/auth/gmail.send`],
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Gmail send failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  return {
    id: typeof body.id === `string` ? body.id : undefined,
    accepted: true,
  };

}

async function createGoogleMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCreateInput>,
  input: CalendarMeetingCreateInput,
): Promise<{ externalMeetingId: string; status: string }> {

  const filters = readProfileFilters(ctx.binding);
  const calendarId =
    optionalFilterString(filters, `calendarId`) ?? `primary`;
  const attendeeEmail =
    input.attendeeEmails?.[0] ??
    requireFilterString(filters, `defaultAttendeeEmail`);

  const payload = {
    summary: input.title,
    start: { dateTime: input.startAt, timeZone: input.timeZone },
    end: { dateTime: input.endAt, timeZone: input.timeZone },
    attendees: [{ email: attendeeEmail }],
  };

  const url =
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
  const response = await googleFetch(ctx, url, {
    method: `POST`,
    body: JSON.stringify(payload),
    scopes: [`https://www.googleapis.com/auth/calendar.events`],
  });
  const body = await readJsonBody(response);
  if (!response.ok) {
    throw new Error(
      `Google Calendar create failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  const id = typeof body.id === `string` ? body.id : undefined;
  if (!id) {
    throw new Error(`Google Calendar response missing event id`);
  }
  return { externalMeetingId: id, status: `confirmed` };

}

async function cancelGoogleMeetingRaw(
  ctx: IntegrationRunContext<CalendarMeetingCancelInput>,
  input: CalendarMeetingCancelInput,
): Promise<{ externalMeetingId: string; cancelled: boolean }> {

  const filters = readProfileFilters(ctx.binding);
  const calendarId =
    optionalFilterString(filters, `calendarId`) ?? `primary`;

  const url =
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(input.externalMeetingId)}`;
  const response = await googleFetch(ctx, url, {
    method: `DELETE`,
    scopes: [`https://www.googleapis.com/auth/calendar.events`],
  });
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    const body = await readJsonBody(response);
    throw new Error(
      `Google Calendar cancel failed (${response.status}): ` +
        JSON.stringify(body).slice(0, 500),
    );
  }
  return { externalMeetingId: input.externalMeetingId, cancelled: true };

}
