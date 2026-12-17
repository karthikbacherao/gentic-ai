import { defineConfig, devices } from '@playwright/test';

const e2ePort = process.env.PLAYWRIGHT_TEST_PORT || '3020';
const e2eBaseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || `http://localhost:${e2ePort}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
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
    command: `npx next dev -p ${e2ePort}`,
    url: e2eBaseUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      STARTER_DB_MODE: 'memory',
      NEXT_PUBLIC_APP_TENANT_ID: process.env.NEXT_PUBLIC_APP_TENANT_ID || 'gentic-starter',
      STARTER_PG_SCHEMA: process.env.STARTER_PG_SCHEMA || 'gentic_starter',
      NEXT_PUBLIC_DEMO_USER_EMAIL:
        process.env.NEXT_PUBLIC_DEMO_USER_EMAIL || 'demo@example.com',
      STARTER_DEMO_PASSWORD: process.env.STARTER_DEMO_PASSWORD || 'demo-password',
    },
  },
});
