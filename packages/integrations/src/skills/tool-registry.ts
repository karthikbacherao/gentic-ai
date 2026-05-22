/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/skills/tool-registry
 *
 * Stable toolName → opId map for SkillsRegistry (Design Spec §11).
 */

import { CALENDAR_MEETING_CANCEL_OP_ID } from '../ops/calendar/meeting-cancel.js';
import { calendarMeetingCancelAccess } from '../ops/calendar/meeting-cancel.js';
import { CALENDAR_MEETING_CREATE_OP_ID } from '../ops/calendar/meeting-create.js';
import { calendarMeetingCreateAccess } from '../ops/calendar/meeting-create.js';
import {
  CRM_CONTACTS_READ_OP_ID,
  crmContactsReadAccess,
} from '../ops/crm/contacts-read.js';
import {
  CRM_CONTACTS_UPDATE_OP_ID,
  crmContactsUpdateAccess,
} from '../ops/crm/contacts-update.js';
import { EMAIL_SEND_OP_ID, emailSendAccess } from '../ops/email/send.js';
import { PHONE_CALL_TRIGGER_OP_ID } from '../ops/phone/call-trigger.js';
import { phoneCallTriggerAccess } from '../ops/phone/call-trigger.js';
import {
  PHONE_TRANSCRIPTION_ACCEPT_OP_ID,
  phoneTranscriptionAcceptAccess,
} from '../ops/phone/transcription-accept.js';
import type { IntegrationOpAccess } from '../runner/contracts.js';
import type { IntegrationToolBinding } from './types.js';

function pickConnectionId(args: Record<string, unknown>): string | undefined {

  const raw = args.connectionId;
  return typeof raw === `string` ? raw.trim() : undefined;

}

const CRM_READ_BINDING: IntegrationToolBinding = {
  toolName: `crm.contacts.read`,
  opId: CRM_CONTACTS_READ_OP_ID,
  defaultCapabilityTier: 1,
  mapArgs: (args) => ({
    limit: typeof args.limit === `number` ? args.limit : undefined,
    cursor: typeof args.cursor === `string` ? args.cursor : undefined,
  }),
};

const CRM_UPDATE_BINDING: IntegrationToolBinding = {
  toolName: `crm.contacts.update`,
  opId: CRM_CONTACTS_UPDATE_OP_ID,
  defaultCapabilityTier: 3,
  mapArgs: (args) => {
    const externalId =
      typeof args.externalId === `string`
        ? args.externalId
        : typeof args.contactId === `string`
          ? args.contactId
          : ``;
    const fields =
      args.fields && typeof args.fields === `object`
        ? args.fields
        : args.updates && typeof args.updates === `object`
          ? args.updates
          : {};
    return { externalId, fields };
  },
};

/** Legacy skill tool name from Agent Skills Design Doc. */
const CRM_UPDATE_ALIAS: IntegrationToolBinding = {
  ...CRM_UPDATE_BINDING,
  toolName: `crm.update_contact`,
};

const EMAIL_SEND_BINDING: IntegrationToolBinding = {
  toolName: `email.send`,
  opId: EMAIL_SEND_OP_ID,
  defaultCapabilityTier: 2,
  mapArgs: (args) => ({
    to: args.to,
    subject: args.subject,
    bodyText: args.bodyText,
    bodyHtml: args.bodyHtml,
    idempotencyKey: args.idempotencyKey,
  }),
};

const CALENDAR_CREATE_BINDING: IntegrationToolBinding = {
  toolName: `calendar.meeting.create`,
  opId: CALENDAR_MEETING_CREATE_OP_ID,
  defaultCapabilityTier: 2,
  mapArgs: (args) => ({
    title: args.title,
    startAt: args.startAt,
    endAt: args.endAt,
    attendeeEmails: args.attendeeEmails,
    timeZone: args.timeZone ?? `UTC`,
  }),
};

const CALENDAR_CANCEL_BINDING: IntegrationToolBinding = {
  toolName: `calendar.meeting.cancel`,
  opId: CALENDAR_MEETING_CANCEL_OP_ID,
  defaultCapabilityTier: 2,
  mapArgs: (args) => ({
    externalMeetingId:
      typeof args.externalMeetingId === `string`
        ? args.externalMeetingId
        : typeof args.meetingId === `string`
          ? args.meetingId
          : ``,
    reason: typeof args.reason === `string` ? args.reason : undefined,
  }),
};

const PHONE_CALL_BINDING: IntegrationToolBinding = {
  toolName: `phone.call.trigger`,
  opId: PHONE_CALL_TRIGGER_OP_ID,
  defaultCapabilityTier: 2,
  mapArgs: (args) => ({
    toE164: args.toE164,
    tenantToken: args.tenantToken,
    correlationId: args.correlationId,
  }),
};

const PHONE_TRANSCRIPTION_BINDING: IntegrationToolBinding = {
  toolName: `phone.transcription.accept`,
  opId: PHONE_TRANSCRIPTION_ACCEPT_OP_ID,
  defaultCapabilityTier: 2,
  mapArgs: (args) => ({
    callId: args.callId,
    tenantToken: args.tenantToken,
    transcriptSummary: args.transcriptSummary,
    transcriptRef: args.transcriptRef,
    disposition: args.disposition,
  }),
};

const BINDINGS: IntegrationToolBinding[] = [
  CRM_READ_BINDING,
  CRM_UPDATE_BINDING,
  CRM_UPDATE_ALIAS,
  EMAIL_SEND_BINDING,
  CALENDAR_CREATE_BINDING,
  CALENDAR_CANCEL_BINDING,
  PHONE_CALL_BINDING,
  PHONE_TRANSCRIPTION_BINDING,
];

const byToolName = new Map<string, IntegrationToolBinding>(
  BINDINGS.map((binding) => [binding.toolName, binding]),
);

const accessByOpId = new Map<string, IntegrationOpAccess>([
  [CRM_CONTACTS_READ_OP_ID, crmContactsReadAccess],
  [CRM_CONTACTS_UPDATE_OP_ID, crmContactsUpdateAccess],
  [EMAIL_SEND_OP_ID, emailSendAccess],
  [CALENDAR_MEETING_CREATE_OP_ID, calendarMeetingCreateAccess],
  [CALENDAR_MEETING_CANCEL_OP_ID, calendarMeetingCancelAccess],
  [PHONE_CALL_TRIGGER_OP_ID, phoneCallTriggerAccess],
  [PHONE_TRANSCRIPTION_ACCEPT_OP_ID, phoneTranscriptionAcceptAccess],
]);

/**
 * Resolves SkillsRegistry `toolName` to Phase 1 `opId` binding.
 */
export function resolveIntegrationToolBinding(
  toolName: string,
): IntegrationToolBinding | null {

  return byToolName.get(toolName) ?? null;

}

/** All Phase 1 integration tools exposed to agents. */
export function listIntegrationToolBindings(): IntegrationToolBinding[] {

  return [...byToolName.values()];

}

export function getOpAccessForTool(opId: string): IntegrationOpAccess | null {

  return accessByOpId.get(opId) ?? null;

}

export { pickConnectionId };
