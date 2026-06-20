import { defineConfig, devices } from '@playwright/test';

const STAGING_31_MODEL = 'gemini-3.1-flash-live-preview';

/**
 * Playwright config for Sprint 4 staging validation on Gemini 3.1.
 * Starts Next.js with native-audio model env overrides.
 *
 * Scoped testMatch avoids loading unrelated specs (e.g. stagehand) that break collection.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: [
    '**/regression/staging/**/*.spec.ts',
    '**/regression/critical/widget-voice-interaction.spec.ts',
  ],
  grep: /@staging-31|REG-CRIT-003/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { outputFolder: 'playwright-report-staging-31' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'staging-gemini-31-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev:next',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120 * 1000,
    env: {
      ...process.env,
      ASKABLE_NATIVE_AUDIO_MODEL_ID: STAGING_31_MODEL,
      NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID: STAGING_31_MODEL,
      ASKABLE_PERF_INSTRUMENTATION: process.env.ASKABLE_PERF_INSTRUMENTATION ?? '1',
    },
  },
});
