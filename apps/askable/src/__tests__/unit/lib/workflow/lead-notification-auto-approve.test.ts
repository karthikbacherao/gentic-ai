import { afterEach, describe, expect, it } from 'vitest';

import { isLeadNotificationAutoApproveEnabled } from '@/lib/workflow/lead-notification';

describe('isLeadNotificationAutoApproveEnabled', () => {
  const original = process.env.LEAD_NOTIFICATION_AUTO_APPROVE;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.LEAD_NOTIFICATION_AUTO_APPROVE;
    } else {
      process.env.LEAD_NOTIFICATION_AUTO_APPROVE = original;
    }
  });

  it('returns false when unset', () => {
    delete process.env.LEAD_NOTIFICATION_AUTO_APPROVE;
    expect(isLeadNotificationAutoApproveEnabled()).toBe(false);
  });

  it('returns true for common truthy values', () => {
    for (const value of ['true', '1', 'yes', 'on', 'TRUE']) {
      process.env.LEAD_NOTIFICATION_AUTO_APPROVE = value;
      expect(isLeadNotificationAutoApproveEnabled()).toBe(true);
    }
  });

  it('returns false for common falsy values', () => {
    for (const value of ['false', '0', 'no', 'off']) {
      process.env.LEAD_NOTIFICATION_AUTO_APPROVE = value;
      expect(isLeadNotificationAutoApproveEnabled()).toBe(false);
    }
  });
});
