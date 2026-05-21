/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/validate-connection-secret
 *
 * Validate-on-save vendor ping (Plan §4.5.2).
 */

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

  // Phase 1: structural check until vendor-specific ping ships (H7 stubs).
  if (
    vendor === `salesforce` ||
    vendor === `sendgrid` ||
    vendor === `google` ||
    vendor === `resend` ||
    vendor === `smtp` ||
    vendor === `calendly` ||
    vendor === `cal_com` ||
    vendor === `leadsquared` ||
    vendor === `zoho` ||
    vendor === `askable`
  ) {
    return;
  }

  throw new IntegrationAuthValidationError(
    `Unsupported vendor for API key validation: ${vendor}`,
  );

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
