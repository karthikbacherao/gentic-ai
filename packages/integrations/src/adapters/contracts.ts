/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/contracts
 *
 * L7 adapter handler contracts wired into `ctx.adapters` (Design Spec §6.1).
 */

import type { IntegrationRunContext } from '../runner/contracts.js';
import type { CalendarMeetingCancelInput } from '../ops/calendar/meeting-cancel.js';
import type { CalendarMeetingCreateInput } from '../ops/calendar/meeting-create.js';
import type { CrmContactsReadInput } from '../ops/crm/contacts-read.js';
import type { CrmContactsUpdateInput } from '../ops/crm/contacts-update.js';
import type { EmailSendInput } from '../ops/email/send.js';
import type { PhoneCallTriggerInput } from '../ops/phone/call-trigger.js';
import type { PhoneTranscriptionAcceptInput } from '../ops/phone/transcription-accept.js';

export const ADAPTER_KEY_LIST_CONTACTS = `listContactsRaw`;
export const ADAPTER_KEY_PATCH_CONTACT = `patchContactRaw`;
export const ADAPTER_KEY_SEND_EMAIL = `sendEmailRaw`;
export const ADAPTER_KEY_CREATE_MEETING = `createMeetingRaw`;
export const ADAPTER_KEY_CANCEL_MEETING = `cancelMeetingRaw`;
export const ADAPTER_KEY_TRIGGER_CALL = `triggerCallRaw`;
export const ADAPTER_KEY_ACCEPT_TRANSCRIPTION = `acceptTranscriptionRaw`;

export type AdapterHandler<TInput, TResult> = (
  ctx: IntegrationRunContext<TInput>,
  input: TInput,
) => Promise<TResult>;

export interface CrmContactsReadResult {
  contacts: unknown[];
  nextCursor?: string;
}

export interface CrmContactsUpdateResult {
  externalId: string;
  updated: boolean;
}

export interface Phase1AdapterHandlers {
  listContactsRaw?: AdapterHandler<CrmContactsReadInput, CrmContactsReadResult>;
  patchContactRaw?: AdapterHandler<
    CrmContactsUpdateInput,
    CrmContactsUpdateResult
  >;
  sendEmailRaw?: AdapterHandler<EmailSendInput, unknown>;
  createMeetingRaw?: AdapterHandler<
    CalendarMeetingCreateInput,
    unknown
  >;
  cancelMeetingRaw?: AdapterHandler<
    CalendarMeetingCancelInput,
    unknown
  >;
  triggerCallRaw?: AdapterHandler<PhoneCallTriggerInput, unknown>;
  acceptTranscriptionRaw?: AdapterHandler<
    PhoneTranscriptionAcceptInput,
    unknown
  >;
}

/**
 * Flattens handler object to `ctx.adapters` record keys.
 *
 * @param handlers - Vendor-specific L7 implementations.
 */
export function handlersToAdapterRecord(
  handlers: Phase1AdapterHandlers,
): Record<string, unknown> {

  const record: Record<string, unknown> = {};
  if (handlers.listContactsRaw) {
    record[ADAPTER_KEY_LIST_CONTACTS] = handlers.listContactsRaw;
  }
  if (handlers.patchContactRaw) {
    record[ADAPTER_KEY_PATCH_CONTACT] = handlers.patchContactRaw;
  }
  if (handlers.sendEmailRaw) {
    record[ADAPTER_KEY_SEND_EMAIL] = handlers.sendEmailRaw;
  }
  if (handlers.createMeetingRaw) {
    record[ADAPTER_KEY_CREATE_MEETING] = handlers.createMeetingRaw;
  }
  if (handlers.cancelMeetingRaw) {
    record[ADAPTER_KEY_CANCEL_MEETING] = handlers.cancelMeetingRaw;
  }
  if (handlers.triggerCallRaw) {
    record[ADAPTER_KEY_TRIGGER_CALL] = handlers.triggerCallRaw;
  }
  if (handlers.acceptTranscriptionRaw) {
    record[ADAPTER_KEY_ACCEPT_TRANSCRIPTION] =
      handlers.acceptTranscriptionRaw;
  }
  return record;

}
