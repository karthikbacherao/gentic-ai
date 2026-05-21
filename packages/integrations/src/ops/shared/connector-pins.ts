/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/shared/connector-pins
 *
 * Pinned `{adapter}@{semver}` strings for profile headers (§1.7).
 */

export const CONNECTOR_PIN_HUBSPOT_CRM = `hubspot-crm@1.0.0`;
export const CONNECTOR_PIN_SALESFORCE_REST = `salesforce-rest@1.0.0`;
export const CONNECTOR_PIN_LEADSQUARED_CRM = `leadsquared-crm@1.0.0`;
export const CONNECTOR_PIN_ZOHO_CRM = `zoho-crm@1.0.0`;

export const CONNECTOR_PIN_SENDGRID = `sendgrid@1.0.0`;
export const CONNECTOR_PIN_RESEND = `resend@1.0.0`;
export const CONNECTOR_PIN_GOOGLE_MAIL = `google-mail@1.0.0`;
export const CONNECTOR_PIN_ZOHO_MAIL = `zoho-mail@1.0.0`;
export const CONNECTOR_PIN_SMTP = `smtp@1.0.0`;

export const CONNECTOR_PIN_GOOGLE_CALENDAR = `google-calendar@1.0.0`;
export const CONNECTOR_PIN_CALENDLY = `calendly@1.0.0`;
export const CONNECTOR_PIN_CAL_COM = `cal-com@1.0.0`;
export const CONNECTOR_PIN_ZOHO_CALENDAR = `zoho-calendar@1.0.0`;

export const CONNECTOR_PIN_ASKABLE_TELEPHONY = `askable-telephony@1.0.0`;

/**
 * Recommended connector pin per vendor for CRM read/update ops.
 */
export const CRM_CONNECTOR_PIN_BY_VENDOR: Record<string, string> = {
  hubspot: CONNECTOR_PIN_HUBSPOT_CRM,
  salesforce: CONNECTOR_PIN_SALESFORCE_REST,
  leadsquared: CONNECTOR_PIN_LEADSQUARED_CRM,
  zoho: CONNECTOR_PIN_ZOHO_CRM,
};
