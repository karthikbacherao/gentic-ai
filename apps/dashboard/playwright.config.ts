import { defineConfig, devices } from '@playwright/test';

const e2ePort = process.env.PLAYWRIGHT_TEST_PORT || '3010';
const e2eBaseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || `http://localhost:${e2ePort}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 90_000,
  expect: { timeout: 25_000 },
  reporter: [['html', { outputFolder: 'playwright-report' }]],
  use: {
    baseURL: e2eBaseUrl,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- -p ${e2ePort}`,
    url: e2eBaseUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      GENTIC_PLAYGROUND_WS_MULTI: 'true',
      NEXT_PUBLIC_GENTIC_PLAYGROUND_WS_MULTI: 'true',
      NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL: e2eBaseUrl,
    },
  },
});
