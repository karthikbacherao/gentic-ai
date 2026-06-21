import { defineConfig, devices } from '@playwright/test';
import { loadIntegrationEnv, resolveE2eServerDatabaseUrl } from './src/test-utils/load-integration-env';

loadIntegrationEnv();
const e2eDatabaseUrl = resolveE2eServerDatabaseUrl();

const STAGING_31_MODEL = 'gemini-3.1-flash-live-preview';

/**
 * Playwright config for Sprint 4 staging validation on Gemini 3.1.
 * Runs only specs under e2e/regression/staging/ (TC-E-*).
 * Full REG-CRIT-003 Q&A is in the default E2E suite — it targets legacy floating-widget selectors.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  testMatch: ['**/regression/staging/**/*.spec.ts'],
  grep: /@staging-31/,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: Number(process.env.PLAYWRIGHT_WORKERS ?? 1),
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
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
          ],
        },
      },
    },
  ],
  webServer: {
    command: 'npm run test:e2e:seed-homepage-agent && npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    timeout: 180 * 1000,
    env: {
      ...process.env,
      ...(e2eDatabaseUrl ? { DATABASE_URL: e2eDatabaseUrl, DIRECT_URL: e2eDatabaseUrl } : {}),
      PRISMA_REDIS_CACHE: 'false',
      ASKABLE_NATIVE_AUDIO_MODEL_ID: STAGING_31_MODEL,
      NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID: STAGING_31_MODEL,
      ASKABLE_PERF_INSTRUMENTATION: process.env.ASKABLE_PERF_INSTRUMENTATION ?? '1',
    },
  },
});
