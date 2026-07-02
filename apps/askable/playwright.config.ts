import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { loadIntegrationEnv, resolveE2eServerDatabaseUrl } from './src/test-utils/load-integration-env';

loadIntegrationEnv();
const e2eDatabaseUrl = resolveE2eServerDatabaseUrl();
const isProdE2eTarget = process.env.PLAYWRIGHT_E2E_TARGET === 'production';
/** Stale dev on :3000 often uses a different DATABASE_URL — opt in with PLAYWRIGHT_REUSE_SERVER=1. */
const reuseDevServer = !isProdE2eTarget && process.env.PLAYWRIGHT_REUSE_SERVER === '1' && !process.env.CI;

function buildE2eWebServerEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    ...(e2eDatabaseUrl ? { DATABASE_URL: e2eDatabaseUrl, DIRECT_URL: e2eDatabaseUrl } : {}),
    PRISMA_REDIS_CACHE: 'false',
  };
}
const e2eBaseURL =
  process.env.PLAYWRIGHT_TEST_BASE_URL ||
  (isProdE2eTarget ? 'https://askable.gentic.in' : 'http://localhost:3000');

const versionId = process.env.VERSION_ID;
const runTimestamp = Date.now();
/** Timestamped output dir so Playwright never wipes test-results/ or version folders */
const testResultsDir = versionId
  ? `test-results/v${versionId}/playwright/run-${runTimestamp}`
  : `test-results/playwright/run-${runTimestamp}`;
process.env.PLAYWRIGHT_RUN_TIMESTAMP = String(runTimestamp);
if (versionId) process.env.PLAYWRIGHT_VERSION_ID = versionId;

/**
 * Playwright configuration for E2E regression tests
 * Output: test-results/playwright/run-<ts> or test-results/v[version-id]/playwright/run-<ts>.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  /** Stagehand specs import @browserbasehq/stagehand (zod/v3 export conflict under Playwright). Use npm run test:e2e:stagehand. */
  testIgnore: ['**/*stagehand*.spec.ts', '**/regression/staging/**', '**/regression/production/**'],

  /** Opt-in via npm run test:e2e:staging-31 — not the default local/CI regression suite. */
  grepInvert: /@staging-31/,

  outputDir: testResultsDir,

  /* Voice E2E shares one Next + WS dev server; parallel workers cause navigation/session timeouts. */
  fullyParallel: false,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  workers: Number(process.env.PLAYWRIGHT_WORKERS ?? 1),

  reporter: [['html', { outputFolder: 'playwright-report-current' }]],
  globalTeardown: './e2e/playwright-teardown.ts',

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: e2eBaseURL,
    
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    
    /* Screenshot on failure */
    screenshot: 'only-on-failure',
    
    /* Video on failure */
    video: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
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

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },
  ],

  /* Run your local dev server before starting the tests (skipped for production E2E). */
  ...(isProdE2eTarget
    ? {}
    : {
        webServer: {
          command: 'npm run test:e2e:seed-homepage-agent && npm run dev',
          url: 'http://localhost:3000',
          reuseExistingServer: reuseDevServer,
          timeout: 120 * 1000,
          env: buildE2eWebServerEnv(),
        },
      }),
});
