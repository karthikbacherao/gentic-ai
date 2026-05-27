/**
 * Safe vs mutating probe args for tenant integration E2E.
 */

import type { PrismaClient } from '@repo/database/client';

import { createIntegrationStack } from '../factory/create-integration-stack.js';
import { CALENDAR_MEETING_CANCEL_OP_ID } from '../ops/calendar/meeting-cancel.js';
import { CALENDAR_MEETING_CREATE_OP_ID } from '../ops/calendar/meeting-create.js';
import { CRM_CONTACTS_READ_OP_ID } from '../ops/crm/contacts-read.js';
import { CRM_CONTACTS_UPDATE_OP_ID } from '../ops/crm/contacts-update.js';
import { EMAIL_SEND_OP_ID } from '../ops/email/send.js';
import { PHONE_CALL_TRIGGER_OP_ID } from '../ops/phone/call-trigger.js';
import { PHONE_TRANSCRIPTION_ACCEPT_OP_ID } from '../ops/phone/transcription-accept.js';
import type { IntegrationToolDispatchRequest } from '../skills/types.js';
import type { TenantE2eEnv, TenantOpProbe } from './tenant-e2e-types.js';

export type ProbeRunDecision =
  | { run: true }
  | { run: false; reason: string };

/**
 * Whether to dispatch live vendor I/O for this configured op.
 *
 * Default: read-only probes only. Set `INTEGRATIONS_E2E_ALLOW_MUTATIONS=1` plus
 * per-op env vars for writes (email, CRM patch, calls, meetings).
 */
export function resolveTenantE2eProbeDecision(
  probe: TenantOpProbe,
  env: TenantE2eEnv,
): ProbeRunDecision {

  switch (probe.opId) {
    case CRM_CONTACTS_READ_OP_ID:
      return { run: true };

    case CRM_CONTACTS_UPDATE_OP_ID:
      if (!env.allowMutations) {
        return {
          run: false,
          reason:
            `Set INTEGRATIONS_E2E_ALLOW_MUTATIONS=1 and ` +
            `INTEGRATIONS_E2E_CRM_EXTERNAL_ID or INTEGRATIONS_E2E_<VENDOR>_CRM_EXTERNAL_ID`,
        };
      }
      if (!resolveCrmExternalIdForVendor(env, probe.vendor)) {
        return {
          run: false,
          reason:
            `Missing CRM external id for ${probe.vendor} ` +
            `(INTEGRATIONS_E2E_${probe.vendor.toUpperCase()}_CRM_EXTERNAL_ID or ` +
            `INTEGRATIONS_E2E_CRM_EXTERNAL_ID)`,
        };
      }
      return { run: true };

    case EMAIL_SEND_OP_ID:
      if (!env.allowMutations) {
        return {
          run: false,
          reason: `Set INTEGRATIONS_E2E_ALLOW_MUTATIONS=1 and INTEGRATIONS_E2E_EMAIL_TO`,
        };
      }
      if (!env.emailTo?.trim()) {
        return {
          run: false,
          reason: `Missing INTEGRATIONS_E2E_EMAIL_TO for email.send`,
        };
      }
      return { run: true };

    case CALENDAR_MEETING_CREATE_OP_ID:
      if (!env.allowMutations) {
        return {
          run: false,
          reason: `Set INTEGRATIONS_E2E_ALLOW_MUTATIONS=1 for calendar.meeting.create`,
        };
      }
      return { run: true };

    case CALENDAR_MEETING_CANCEL_OP_ID:
      if (
        !resolveMeetingExternalIdForVendor(env, probe.vendor) &&
        !env.calendarAutoCancelFromCreate
      ) {
        return {
          run: false,
          reason:
            `Set INTEGRATIONS_E2E_MEETING_EXTERNAL_ID, ` +
            `INTEGRATIONS_E2E_${probe.vendor.toUpperCase()}_MEETING_EXTERNAL_ID, ` +
            `or INTEGRATIONS_E2E_CALENDAR_AUTO_CANCEL=1 after create`,
        };
      }
      return { run: true };

    case PHONE_CALL_TRIGGER_OP_ID:
      if (!env.allowMutations) {
        return {
          run: false,
          reason: `Set INTEGRATIONS_E2E_ALLOW_MUTATIONS=1 and INTEGRATIONS_E2E_PHONE_E164`,
        };
      }
      if (!env.phoneE164?.trim()) {
        return {
          run: false,
          reason: `Missing INTEGRATIONS_E2E_PHONE_E164 for phone.call.trigger`,
        };
      }
      return { run: true };

    case PHONE_TRANSCRIPTION_ACCEPT_OP_ID:
      return { run: true };

    default:
      return { run: false, reason: `Unsupported opId ${probe.opId}` };

  }

}

async function resolveAskableTenantToken(
  prisma: PrismaClient,
  tenantId: string,
  connectionId: string,
  env: TenantE2eEnv,
): Promise<string> {

  const fromEnv = env.askableTenantToken?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const { connectionCredentials } = createIntegrationStack(prisma);
  const resolved = await connectionCredentials.resolveActiveConnectionSecret(
    connectionId,
    tenantId,
  );
  return resolved.secretPlaintext.trim();

}

function calendarProbeWindow(): { startAt: string; endAt: string } {

  const start = new Date();
  start.setUTCDate(start.getUTCDate() + 14);
  start.setUTCHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return {
    startAt: start.toISOString(),
    endAt: end.toISOString(),
  };

}

/**
 * Builds a tool-dispatch request for one configured op probe.
 */
export function resolveCrmExternalIdForVendor(
  env: TenantE2eEnv,
  vendor: string,
): string | undefined {

  const vendorKey = vendor as keyof NonNullable<
    TenantE2eEnv[`crmExternalIdByVendor`]
  >;
  const fromVendor = env.crmExternalIdByVendor?.[vendorKey]?.trim();
  if (fromVendor) {
    return fromVendor;
  }
  return env.crmExternalId?.trim() || undefined;

}

export function resolveMeetingExternalIdForVendor(
  env: TenantE2eEnv,
  vendor: string,
): string | undefined {

  const vendorKey = vendor as keyof NonNullable<
    TenantE2eEnv[`meetingExternalIdByVendor`]
  >;
  const fromVendor = env.meetingExternalIdByVendor?.[vendorKey]?.trim();
  if (fromVendor) {
    return fromVendor;
  }
  return env.meetingExternalId?.trim() || undefined;

}

export async function buildTenantE2eDispatchRequest(input: {
  tenantId: string;
  probe: TenantOpProbe;
  env: TenantE2eEnv;
  correlationId: string;
  prisma: PrismaClient;
  meetingExternalIdOverride?: string;
}): Promise<IntegrationToolDispatchRequest> {

  const { tenantId, probe, env, correlationId, prisma, meetingExternalIdOverride } =
    input;
  const base = {
    tenantId,
    toolName: probe.toolName,
    connectionId: probe.connectionId,
    correlationId,
    args: { connectionId: probe.connectionId } as Record<string, unknown>,
  };

  switch (probe.opId) {
    case CRM_CONTACTS_READ_OP_ID:
      base.args.limit = 1;
      break;

    case CRM_CONTACTS_UPDATE_OP_ID: {
      const externalId = resolveCrmExternalIdForVendor(env, probe.vendor);
      if (!externalId) {
        throw new Error(`CRM external id missing for vendor ${probe.vendor}`);
      }
      base.args.externalId = externalId;
      base.args.fields = {
        callSummary: `Askable tenant E2E probe ${correlationId}`,
      };
      break;
    }

    case EMAIL_SEND_OP_ID:
      base.args.to = [env.emailTo];
      base.args.subject = `Askable integration E2E ${correlationId}`;
      base.args.bodyText = `Automated tenant E2E probe.`;
      base.args.idempotencyKey = correlationId;
      break;

    case CALENDAR_MEETING_CREATE_OP_ID: {
      const window = calendarProbeWindow();
      base.args.title = `Askable E2E ${correlationId}`;
      base.args.startAt = window.startAt;
      base.args.endAt = window.endAt;
      base.args.timeZone = `UTC`;
      base.args.attendeeEmails = env.emailTo ? [env.emailTo] : [];
      break;
    }

    case CALENDAR_MEETING_CANCEL_OP_ID: {
      const meetingId =
        input.meetingExternalIdOverride ??
        resolveMeetingExternalIdForVendor(env, probe.vendor);
      if (!meetingId) {
        throw new Error(
          `Meeting external id missing for vendor ${probe.vendor}`,
        );
      }
      base.args.externalMeetingId = meetingId;
      base.args.reason = `tenant-e2e cleanup`;
      break;
    }

    case PHONE_CALL_TRIGGER_OP_ID: {
      const tenantToken = await resolveAskableTenantToken(
        prisma,
        tenantId,
        probe.connectionId,
        env,
      );
      base.args.toE164 = env.phoneE164;
      base.args.tenantToken = tenantToken;
      base.args.correlationId = correlationId;
      break;
    }

    case PHONE_TRANSCRIPTION_ACCEPT_OP_ID: {
      const tenantToken = await resolveAskableTenantToken(
        prisma,
        tenantId,
        probe.connectionId,
        env,
      );
      base.args.callId = `e2e-${correlationId}`;
      base.args.tenantToken = tenantToken;
      base.args.transcriptSummary = `Tenant E2E transcription probe`;
      base.args.disposition = `probe`;
      break;
    }

    default:
      break;
  }

  return base;

}

/**
 * Parses tenant E2E env from `process.env`.
 */
export function readTenantE2eEnvFromProcess(
  env: NodeJS.ProcessEnv = process.env,
): TenantE2eEnv {

  return {
    allowMutations: env.INTEGRATIONS_E2E_ALLOW_MUTATIONS === `1`,
    emailTo: env.INTEGRATIONS_E2E_EMAIL_TO?.trim(),
    crmExternalId: env.INTEGRATIONS_E2E_CRM_EXTERNAL_ID?.trim(),
    crmExternalIdByVendor: {
      hubspot: env.INTEGRATIONS_E2E_HUBSPOT_CRM_EXTERNAL_ID?.trim(),
      salesforce: env.INTEGRATIONS_E2E_SALESFORCE_CRM_EXTERNAL_ID?.trim(),
      leadsquared: env.INTEGRATIONS_E2E_LEADSQUARED_CRM_EXTERNAL_ID?.trim(),
      zoho: env.INTEGRATIONS_E2E_ZOHO_CRM_EXTERNAL_ID?.trim(),
    },
    phoneE164: env.INTEGRATIONS_E2E_PHONE_E164?.trim(),
    askableTenantToken: env.INTEGRATIONS_E2E_ASKABLE_TENANT_TOKEN?.trim(),
    meetingExternalId: env.INTEGRATIONS_E2E_MEETING_EXTERNAL_ID?.trim(),
    meetingExternalIdByVendor: {
      cal_com: env.INTEGRATIONS_E2E_CAL_COM_MEETING_EXTERNAL_ID?.trim(),
      calendly: env.INTEGRATIONS_E2E_CALENDLY_MEETING_EXTERNAL_ID?.trim(),
    },
    calendarAutoCancelFromCreate:
      env.INTEGRATIONS_E2E_CALENDAR_AUTO_CANCEL === `1`,
  };

}
