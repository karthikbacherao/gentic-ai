import { defineConfig, devices } from '@playwright/test';

const versionId = process.env.VERSION_ID;
const isReleaseRun = !!versionId;
const testResultsDir = isReleaseRun ? `test-results/v${versionId}` : 'test-results';

/**
 * Playwright configuration for E2E regression tests
 * See https://playwright.dev/docs/test-configuration.
 * When VERSION_ID is set (e.g. release preflight), results go to test-results/v[version-id]/.
 */
export default defineConfig({
  testDir: './e2e',

  /* For release runs (VERSION_ID set), store all results under test-results/v[version-id]/ */
  outputDir: testResultsDir,

  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,

  /* Reporter: HTML report written outside test-results to avoid clash; teardown moves to test-results/playwright or test-results/v[version-id]/ */
  reporter: [['html', { outputFolder: 'playwright-report-current' }]],

  /* Archive report: to test-results/v[version-id]/ when VERSION_ID set, else test-results/playwright (last 10 kept) */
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
