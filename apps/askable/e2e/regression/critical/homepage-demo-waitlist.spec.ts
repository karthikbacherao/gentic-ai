/**
 * E2E Critical Path Regression Test: Homepage → Voice Demo → Waitlist Signup
 *
 * Test ID: REG-CRIT-001
 * See: docs/v0.1/regression-test-plan-v0.1.md
 *
 * Homepage v2: hero AskableDemo ("Talk to Askable") + FinalCTA waitlist form.
 * Voice demo requires Chromium + microphone. Dev server needs DATABASE_URL for waitlist POST.
 */

import { test, expect } from '@playwright/test';
import { startHomepageEmbeddedVoice } from '../../helpers/askable-homepage-voice';

test.describe('REG-CRIT-001: Homepage → Voice Demo → Waitlist Signup Flow', () => {
  test.beforeEach(({ browserName }, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'Voice demo requires Chromium + microphone');
  });

  test('should complete full user journey without errors', async ({ page, context }) => {
    test.setTimeout(120_000);
    await context.grantPermissions(['microphone']);

    await page.goto('/');
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });

    await startHomepageEmbeddedVoice(page, { sessionTimeoutMs: 60_000 });

    const waitlistForm = page.locator('form').filter({
      has: page.getByPlaceholder('Enter your work email'),
    });
    await waitlistForm.scrollIntoViewIfNeeded();
    const emailInput = waitlistForm.getByPlaceholder('Enter your work email');
    await expect(emailInput).toBeVisible({ timeout: 10_000 });

    const testEmail = `test-regression-${Date.now()}@example.com`;
    await emailInput.fill(testEmail);

    const waitlistResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/waitlist') && res.request().method() === 'POST',
    );
    await waitlistForm.getByRole('button', { name: 'Contact us' }).click();

    const waitlistResponse = await waitlistResponsePromise;
    const waitlistBody = await waitlistResponse.text();
    expect(
      [200, 201].includes(waitlistResponse.status()),
      `Waitlist API failed (${waitlistResponse.status()}): ${waitlistBody.slice(0, 300)}. ` +
        'Ensure DATABASE_URL is set on the dev server (restart npm run dev after updating .env.test).',
    ).toBe(true);

    await expect(waitlistForm.getByRole('alert')).toContainText(
      /Thanks\. We will contact you shortly|Email already registered|Successfully joined/i,
      { timeout: 10_000 },
    );
  });
});
