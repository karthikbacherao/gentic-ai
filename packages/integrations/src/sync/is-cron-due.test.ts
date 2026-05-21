import { describe, expect, it } from 'vitest';

import { isCronDue } from './is-cron-due.js';

describe(`isCronDue`, () => {
  it(`returns true when never synced`, () => {
    expect(
      isCronDue(`0 */6 * * *`, `UTC`, null, new Date(`2026-05-20T12:00:00Z`)),
    ).toBe(true);
  });

  it(`returns false when next cron slot is in the future`, () => {
    const last = new Date(`2026-05-20T12:00:00Z`);
    const tick = new Date(`2026-05-20T13:00:00Z`);
    expect(isCronDue(`0 */6 * * *`, `UTC`, last, tick)).toBe(false);
  });

  it(`returns true when next cron slot has passed`, () => {
    const last = new Date(`2026-05-20T06:00:00Z`);
    const tick = new Date(`2026-05-20T12:30:00Z`);
    expect(isCronDue(`0 */6 * * *`, `UTC`, last, tick)).toBe(true);
  });
});
