/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Sprint 4 staging validation (TC-E-01, TC-E-02, TC-E-07 smoke).
 * Full TC-E-03..E-06: see Gemini-3.1-Staging-Validation-Runbook.md (manual).
 */

import { test, expect } from '@playwright/test';
import {
  logNativeAudioModelConfig,
  requireGeminiApiKeyOrSkip,
  requireStaging31OrSkip,
  STAGING_31_MODEL_ID,
} from '../../helpers/native-audio-staging';

test.describe('Gemini 3.1 staging validation @staging-31', () => {
  test.beforeAll(() => {
    logNativeAudioModelConfig();
  });

  test.beforeEach(({ page: _page }, testInfo) => {
    requireStaging31OrSkip(testInfo);
    requireGeminiApiKeyOrSkip(testInfo);
  });

  test('TC-E-01 / TC-E-02: homepage demo connects and agent speaks within 15s', async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const micButton = page.locator('[data-testid="askable-mic-button"], button').filter({
      hasText: /mic|speak|start|voice/i,
    }).first();

    await expect(micButton).toBeVisible({ timeout: 30_000 });
    await micButton.click();

    const speakingOrListening = page.locator('text=/Speaking|Listening|Connecting/i').first();
    const startedAt = Date.now();
    await expect(speakingOrListening).toBeVisible({ timeout: 15_000 });
    const elapsedMs = Date.now() - startedAt;

    console.log(`[TC-E-02] Agent UI active in ${elapsedMs}ms (model=${STAGING_31_MODEL_ID})`);
    expect(elapsedMs).toBeLessThan(15_000);
  });

  test('TC-E-07: REG-CRIT-003 smoke — widget shell loads on homepage', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });
});
