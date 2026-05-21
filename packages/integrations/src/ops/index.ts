/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops
 *
 * Phase 1 operation catalog registration (Design Spec §7, Plan §4.6).
 */

import type { IntegrationRunner } from '../runner/integration-runner.js';
import type { IntegrationOperation } from '../runner/contracts.js';

import { calendarMeetingCancelOperation } from './calendar/meeting-cancel.js';
import { calendarMeetingCreateOperation } from './calendar/meeting-create.js';
import { crmContactsReadOperation } from './crm/contacts-read.js';
import { crmContactsUpdateOperation } from './crm/contacts-update.js';
import { emailSendOperation } from './email/send.js';
import { phoneCallTriggerOperation } from './phone/call-trigger.js';
import { phoneTranscriptionAcceptOperation } from './phone/transcription-accept.js';

export * from './calendar/meeting-cancel.js';
export * from './calendar/meeting-create.js';
export * from './crm/contacts-read.js';
export * from './crm/contacts-update.js';
export * from './email/send.js';
export * from './phone/call-trigger.js';
export * from './phone/transcription-accept.js';
export * from './shared/cadence.js';
export * from './shared/connector-pins.js';
export * from './shared/errors.js';
export * from './shared/field-map.js';

/** Stable Phase 1 `opId` list (Management Plan §4.6). */
export const PHASE1_OPERATION_IDS = [
  `crm.contacts.read`,
  `crm.contacts.update`,
  `email.send`,
  `calendar.meeting.create`,
  `calendar.meeting.cancel`,
  `phone.call.trigger`,
  `phone.transcription.accept`,
] as const;

export type Phase1OperationId = (typeof PHASE1_OPERATION_IDS)[number];

/**
 * All Phase 1 operations for runner registration.
 */
export const PHASE1_OPERATIONS: readonly IntegrationOperation[] = [
  crmContactsReadOperation,
  crmContactsUpdateOperation,
  emailSendOperation,
  calendarMeetingCreateOperation,
  calendarMeetingCancelOperation,
  phoneCallTriggerOperation,
  phoneTranscriptionAcceptOperation,
];

/**
 * Registers every Phase 1 operation on a worker runner instance.
 *
 * @param runner - Integration runner from `createIntegrationRunnerStack`.
 *
 * Invariants:
 *
 * - Idempotent for a fresh registry; re-register overwrites same `opId`.
 */
export function registerPhase1Operations(runner: IntegrationRunner): void {
  for (const operation of PHASE1_OPERATIONS) {
    runner.register(operation);
  }
}
