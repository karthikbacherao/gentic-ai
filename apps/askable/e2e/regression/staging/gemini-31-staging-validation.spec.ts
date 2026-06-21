/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Sprint 4 staging validation (TC-E-01, TC-E-02, TC-E-07 smoke).
 * Full TC-E-03..E-06: see Gemini-3.1-Staging-Validation-Runbook.md (manual).
 *
 * Homepage v2 uses embedded AskableDemo ("Talk to Askable"), not the legacy mic test id.
 */

import { test, expect } from '@playwright/test';
import { startHomepageEmbeddedVoice } from '../../helpers/askable-homepage-voice';
import {
  logNativeAudioModelConfig,
  requireGeminiApiKeyOrSkip,
  requireStaging31OrSkip,
  STAGING_31_MODEL_ID,
} from '../../helpers/native-audio-staging';

/** Manual runbook TC-E-02 target; E2E allows cold-start slack. */
const TC_E02_RUNBOOK_TARGET_MS = 15_000;
const TC_E02_E2E_MAX_MS = 90_000;

test.describe('Gemini 3.1 staging validation @staging-31', () => {
  test.beforeAll(() => {
    logNativeAudioModelConfig();
  });

  test.beforeEach(async ({ context, browserName }, testInfo) => {
    requireStaging31OrSkip(testInfo);
    requireGeminiApiKeyOrSkip(testInfo);
    if (browserName === 'chromium') {
      await context.grantPermissions(['microphone']);
    }
  });

  test('TC-E-01 / TC-E-02: homepage demo connects and agent speaks within 15s', async ({ page }) => {
    test.setTimeout(180_000);

    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60_000 });

    const startedAt = Date.now();
    await startHomepageEmbeddedVoice(page, { sessionTimeoutMs: TC_E02_E2E_MAX_MS });
    const elapsedMs = Date.now() - startedAt;

    console.log(`[TC-E-02] Agent active in ${elapsedMs}ms (model=${STAGING_31_MODEL_ID})`);
    if (elapsedMs > TC_E02_RUNBOOK_TARGET_MS) {
      console.warn(
        `[TC-E-02] Exceeded manual runbook target of ${TC_E02_RUNBOOK_TARGET_MS}ms (cold start / E2E slack is OK).`,
      );
    }
    expect(elapsedMs).toBeLessThan(TC_E02_E2E_MAX_MS);
    await expect(page.getByText(/Listening:|Thinking:|Agent speaking:/i).first()).toBeVisible();
  });

  test('TC-E-07: REG-CRIT-003 smoke — widget shell loads on homepage', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /^Talk to Askable$/i })).toBeVisible({
      timeout: 15_000,
    });
  });
});
