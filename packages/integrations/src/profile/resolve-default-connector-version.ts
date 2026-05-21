/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/resolve-default-connector-version
 */

import {
  CONNECTOR_PIN_ASKABLE_TELEPHONY,
  CONNECTOR_PIN_CAL_COM,
  CONNECTOR_PIN_CALENDLY,
  CONNECTOR_PIN_GOOGLE_CALENDAR,
  CONNECTOR_PIN_GOOGLE_MAIL,
  CONNECTOR_PIN_RESEND,
  CONNECTOR_PIN_SENDGRID,
  CONNECTOR_PIN_SMTP,
  CONNECTOR_PIN_ZOHO_CALENDAR,
  CONNECTOR_PIN_ZOHO_MAIL,
  CRM_CONNECTOR_PIN_BY_VENDOR,
} from '../ops/shared/connector-pins.js';

/**
 * Suggests a connector pin for new profiles from vendor + enabled ops.
 *
 * @param vendor - Connection vendor id.
 * @param opIds - Enabled Phase 1 op ids.
 */
export function resolveDefaultConnectorVersion(
  vendor: string,
  opIds: string[],
): string {

  if (opIds.some((id) => id.startsWith(`crm.`))) {
    return CRM_CONNECTOR_PIN_BY_VENDOR[vendor] ?? `generic-crm@1.0.0`;
  }

  if (opIds.some((id) => id.startsWith(`email.`))) {
    const emailPins: Record<string, string> = {
      google: CONNECTOR_PIN_GOOGLE_MAIL,
      sendgrid: CONNECTOR_PIN_SENDGRID,
      resend: CONNECTOR_PIN_RESEND,
      smtp: CONNECTOR_PIN_SMTP,
      zoho: CONNECTOR_PIN_ZOHO_MAIL,
    };
    return emailPins[vendor] ?? CONNECTOR_PIN_SENDGRID;
  }

  if (opIds.some((id) => id.startsWith(`calendar.`))) {
    const calPins: Record<string, string> = {
      google: CONNECTOR_PIN_GOOGLE_CALENDAR,
      calendly: CONNECTOR_PIN_CALENDLY,
      cal_com: CONNECTOR_PIN_CAL_COM,
      zoho: CONNECTOR_PIN_ZOHO_CALENDAR,
      hubspot: CRM_CONNECTOR_PIN_BY_VENDOR.hubspot,
      salesforce: CRM_CONNECTOR_PIN_BY_VENDOR.salesforce,
    };
    return calPins[vendor] ?? CONNECTOR_PIN_GOOGLE_CALENDAR;
  }

  if (opIds.some((id) => id.startsWith(`phone.`))) {
    return CONNECTOR_PIN_ASKABLE_TELEPHONY;
  }

  return CRM_CONNECTOR_PIN_BY_VENDOR[vendor] ?? `${vendor}@1.0.0`;

}
