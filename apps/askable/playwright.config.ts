import { defineConfig, devices } from '@playwright/test';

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

  outputDir: testResultsDir,

  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,

  reporter: [['html', { outputFolder: 'playwright-report-current' }]],
  globalTeardown: './e2e/playwright-teardown.ts',

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000',
    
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
      use: { ...devices['Desktop Chrome'] },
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

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npm run dev:next',
    url: 'http://localhost:3000',
    //reuseExistingServer: !process.env.CI,
		reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
