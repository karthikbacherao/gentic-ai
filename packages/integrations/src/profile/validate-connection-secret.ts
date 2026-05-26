/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/validate-connection-secret
 *
 * Validate-on-save vendor ping (Plan §4.5.2).
 */

import { parseSalesforceSecret } from '../credentials/resolve-auth-headers.js';
import { IntegrationAuthValidationError } from './errors.js';

const MIN_KEY_LENGTH = 8;

/**
 * Validates plaintext API key/token before Secret Manager write.
 *
 * @param vendor - `IntegrationConnection.vendor`.
 * @param plaintext - Operator-pasted secret (never logged).
 */
export async function validateConnectionSecret(
  vendor: string,
  plaintext: string,
): Promise<void> {

  const trimmed = plaintext.trim();
  if (trimmed.length < MIN_KEY_LENGTH) {
    throw new IntegrationAuthValidationError(
      `API key must be at least ${MIN_KEY_LENGTH} characters`,
    );
  }

  if (vendor === `hubspot`) {
    await pingHubspotPrivateAppKey(trimmed);
    return;
  }

  if (vendor === `sendgrid`) {
    await pingSendgridApiKey(trimmed);
    return;
  }

  if (vendor === `cal_com`) {
    await pingCalComApiKey(trimmed);
    return;
  }

  if (vendor === `askable`) {
    await pingAskableTelephonyToken(trimmed);
    return;
  }

  if (vendor === `salesforce`) {
    await pingSalesforceSecret(trimmed);
    return;
  }

  if (vendor === `leadsquared`) {
    await pingLeadSquaredSecret(trimmed);
    return;
  }

  if (vendor === `zoho`) {
    await pingZohoToken(trimmed);
    return;
  }

  if (vendor === `resend`) {
    await pingResendApiKey(trimmed);
    return;
  }

  if (vendor === `smtp`) {
    await pingSmtpSecret(trimmed);
    return;
  }

  if (vendor === `google`) {
    await pingGoogleSecret(trimmed);
    return;
  }

  if (vendor === `calendly`) {
    await pingCalendlyToken(trimmed);
    return;
  }

  throw new IntegrationAuthValidationError(
    `Unsupported vendor for API key validation: ${vendor}`,
  );

}

async function pingSendgridApiKey(apiKey: string): Promise<void> {

  const response = await fetch(`https://api.sendgrid.com/v3/scopes`, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: `application/json`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new IntegrationAuthValidationError(
      `SendGrid rejected the API key (${response.status}). ` +
        `Use a restricted key with Mail Send only.`,
    );
  }

  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `SendGrid validation failed (${response.status})`,
    );
  }

}

async function pingCalComApiKey(apiKey: string): Promise<void> {

  const response = await fetch(`https://api.cal.com/v2/me`, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'cal-api-version': `2024-08-13`,
      Accept: `application/json`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new IntegrationAuthValidationError(
      `Cal.com rejected the API key (${response.status}).`,
    );
  }

  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `Cal.com validation failed (${response.status})`,
    );
  }

}

async function pingAskableTelephonyToken(token: string): Promise<void> {

  if (token.length < 16) {
    throw new IntegrationAuthValidationError(
      `Askable telephony token must be at least 16 characters`,
    );
  }

}

async function pingSalesforceSecret(secret: string): Promise<void> {

  const { accessToken, instanceUrl } = parseSalesforceSecret(secret);
  if (!instanceUrl) {
    throw new IntegrationAuthValidationError(
      `Salesforce secret must be JSON with accessToken and instanceUrl ` +
        `(from "sf org display" or your OAuth token response).`,
    );
  }

  const url =
    `${instanceUrl}/services/data/v59.0/query?q=` +
    encodeURIComponent(`SELECT Id FROM Contact LIMIT 1`);
  const response = await fetch(url, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: `application/json`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new IntegrationAuthValidationError(
      `Salesforce rejected the token (${response.status}).`,
    );
  }
  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `Salesforce validation failed (${response.status})`,
    );
  }

}

async function pingLeadSquaredSecret(secret: string): Promise<void> {

  let parsed: { accessKey?: string; secretKey?: string; apiHost?: string };
  try {
    parsed = JSON.parse(secret) as typeof parsed;
  } catch {
    throw new IntegrationAuthValidationError(
      `LeadSquared secret must be JSON with accessKey, secretKey, and apiHost`,
    );
  }
  if (!parsed.accessKey || !parsed.secretKey || !parsed.apiHost) {
    throw new IntegrationAuthValidationError(
      `LeadSquared secret requires accessKey, secretKey, and apiHost`,
    );
  }

  const host = parsed.apiHost.replace(/\/$/, ``);
  const url =
    `${host}/v2/LeadManagement.svc/Leads.Get?` +
    `accessKey=${encodeURIComponent(parsed.accessKey)}` +
    `&secretKey=${encodeURIComponent(parsed.secretKey)}`;
  const response = await fetch(url, {
    method: `POST`,
    headers: { 'Content-Type': `application/json` },
    body: JSON.stringify({
      Parameter: {
        LookupName: `CreatedOn`,
        LookupValue: `2000-01-01`,
        SqlOperator: `>`,
      },
      Paging: { PageIndex: 1, PageSize: 1 },
    }),
  });

  if (response.status === 401) {
    throw new IntegrationAuthValidationError(`LeadSquared credentials rejected`);
  }
  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `LeadSquared validation failed (${response.status})`,
    );
  }

}

async function pingZohoToken(token: string): Promise<void> {

  const response = await fetch(
    `https://www.zohoapis.com/crm/v3/settings/modules`,
    {
      method: `GET`,
      headers: {
        Authorization: `Zoho-oauthtoken ${token}`,
        Accept: `application/json`,
      },
    },
  );

  if (response.status === 401) {
    throw new IntegrationAuthValidationError(`Zoho CRM token rejected`);
  }
  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `Zoho validation failed (${response.status})`,
    );
  }

}

type ResendErrorBody = {
  name?: string;
  message?: string;
};

async function readResendErrorBody(response: Response): Promise<ResendErrorBody> {

  try {
    const text = await response.text();
    if (!text.trim()) {
      return {};
    }
    return JSON.parse(text) as ResendErrorBody;
  } catch {
    return {};
  }

}

function isResendSendingOnlyKey(
  status: number,
  error: ResendErrorBody,
): boolean {

  if (status !== 401) {
    return false;
  }
  if (error.name === `restricted_api_key`) {
    return true;
  }
  return /restricted to only send emails/i.test(error.message ?? ``);

}

async function pingResendApiKey(apiKey: string): Promise<void> {

  if (!apiKey.startsWith(`re_`)) {
    throw new IntegrationAuthValidationError(
      `Resend API keys start with "re_". Copy the full key from Resend → API Keys.`,
    );
  }

  const response = await fetch(`https://api.resend.com/domains`, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: `application/json`,
    },
  });

  if (response.ok) {
    return;
  }

  const error = await readResendErrorBody(response);
  if (isResendSendingOnlyKey(response.status, error)) {
    return;
  }

  if (response.status === 401 || response.status === 403) {
    const detail = error.message?.trim();
    throw new IntegrationAuthValidationError(
      detail
        ? `Resend API key rejected: ${detail}`
        : `Resend API key rejected (${response.status})`,
    );
  }
  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `Resend validation failed (${response.status})`,
    );
  }

}

async function pingSmtpSecret(secret: string): Promise<void> {

  let parsed: {
    host?: string;
    port?: number;
    user?: string;
    pass?: string;
  };
  try {
    parsed = JSON.parse(secret) as typeof parsed;
  } catch {
    throw new IntegrationAuthValidationError(
      `SMTP secret must be JSON { host, port, user, pass }`,
    );
  }
  if (!parsed.host || !parsed.user || !parsed.pass || !parsed.port) {
    throw new IntegrationAuthValidationError(
      `SMTP secret missing host, port, user, or pass`,
    );
  }

  const { createTransport } = await import(`nodemailer`);
  const transport = createTransport({
    host: parsed.host,
    port: Number(parsed.port),
    secure: Number(parsed.port) === 465,
    auth: { user: parsed.user, pass: parsed.pass },
  });
  await transport.verify();

}

async function pingGoogleSecret(secret: string): Promise<void> {

  let parsed: { client_email?: string; private_key?: string };
  try {
    parsed = JSON.parse(secret) as typeof parsed;
  } catch {
    const response = await fetch(
      `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${encodeURIComponent(secret)}`,
    );
    if (!response.ok) {
      throw new IntegrationAuthValidationError(`Google access token invalid`);
    }
    return;
  }

  if (!parsed.client_email || !parsed.private_key) {
    throw new IntegrationAuthValidationError(
      `Google service account JSON requires client_email and private_key`,
    );
  }

  const { JWT } = await import(`google-auth-library`);
  const client = new JWT({
    email: parsed.client_email,
    key: parsed.private_key.replace(/\\n/g, `\n`),
    scopes: [`https://www.googleapis.com/auth/gmail.send`],
  });
  const token = await client.getAccessToken();
  if (!token.token) {
    throw new IntegrationAuthValidationError(
      `Google service account token exchange failed`,
    );
  }

}

async function pingCalendlyToken(token: string): Promise<void> {

  const response = await fetch(`https://api.calendly.com/users/me`, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: `application/json`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new IntegrationAuthValidationError(`Calendly token rejected`);
  }
  if (!response.ok) {
    throw new IntegrationAuthValidationError(
      `Calendly validation failed (${response.status})`,
    );
  }

}

async function pingHubspotPrivateAppKey(apiKey: string): Promise<void> {

  const url =
    `https://api.hubapi.com/crm/v3/objects/contacts?limit=1`;
  const response = await fetch(url, {
    method: `GET`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: `application/json`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new IntegrationAuthValidationError(
      `HubSpot rejected the API key (${response.status}). ` +
        `Check scopes against the scoping panel.`,
    );
  }

  if (!response.ok && response.status !== 404) {
    throw new IntegrationAuthValidationError(
      `HubSpot validation failed (${response.status})`,
    );
  }

}
