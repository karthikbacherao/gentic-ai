import { describe, expect, it } from 'vitest';

import { calendarMeetingCancelMutatingRetryPolicy } from './calendar/meeting-cancel.js';
import { calendarMeetingCreateMutatingRetryPolicy } from './calendar/meeting-create.js';
import { crmContactsReadMutatingRetryPolicy } from './crm/contacts-read.js';
import { crmContactsUpdateMutatingRetryPolicy } from './crm/contacts-update.js';
import { emailSendMutatingRetryPolicy } from './email/send.js';
import { PHASE1_OPERATION_IDS } from './index.js';
import { phoneCallTriggerMutatingRetryPolicy } from './phone/call-trigger.js';
import { phoneTranscriptionAcceptMutatingRetryPolicy } from './phone/transcription-accept.js';

/**
 * Phase 1 mutating-retry matrix (Design Spec §8.2, H11).
 *
 * Read-only ops omit policy or use NO_MUTATING_RETRY sentinel.
 */
const MUTATING_POLICY_BY_OP: Record<string, { allowRetry: boolean }> = {
  'crm.contacts.read': crmContactsReadMutatingRetryPolicy,
  'crm.contacts.update': crmContactsUpdateMutatingRetryPolicy,
  'email.send': emailSendMutatingRetryPolicy,
  'calendar.meeting.create': calendarMeetingCreateMutatingRetryPolicy,
  'calendar.meeting.cancel': calendarMeetingCancelMutatingRetryPolicy,
  'phone.call.trigger': phoneCallTriggerMutatingRetryPolicy,
  'phone.transcription.accept': phoneTranscriptionAcceptMutatingRetryPolicy,
};

describe(`Phase 1 mutatingRetryPolicy matrix`, () => {
  it(`covers every Phase 1 opId`, () => {
    for (const opId of PHASE1_OPERATION_IDS) {
      expect(MUTATING_POLICY_BY_OP[opId]).toBeDefined();
    }
  });

  it(`allows bounded retries only for crm.contacts.update`, () => {
    expect(crmContactsUpdateMutatingRetryPolicy.allowRetry).toBe(true);
    expect(emailSendMutatingRetryPolicy.allowRetry).toBe(false);
    expect(MUTATING_POLICY_BY_OP[`crm.contacts.read`].allowRetry).toBe(false);
  });

  it(`crm update retries 429 and 503`, () => {
    const statuses =
      crmContactsUpdateMutatingRetryPolicy.retryableHttpStatuses ?? [];
    expect(statuses).toContain(429);
    expect(statuses).toContain(503);
  });
});
