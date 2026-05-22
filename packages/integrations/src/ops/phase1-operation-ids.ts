/**
 * Phase 1 op id constants only — safe for client bundles (no operation modules).
 */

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
