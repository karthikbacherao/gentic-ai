import { defineConfig, devices } from '@playwright/test';

const baseURL =
  process.env.PLAYWRIGHT_TEST_BASE_URL ??
  (process.env.PLAYWRIGHT_E2E_TARGET === 'production'
    ? 'https://askable.gentic.in'
    : 'http://localhost:3000');

const isProdTarget =
  process.env.PLAYWRIGHT_E2E_TARGET === 'production' ||
  baseURL.includes('askable.gentic.in');

/**
 * Production / staging model comparison benchmark (2.5 vs 3.1).
 * Does not start a local dev server when targeting production.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: ['**/regression/production/**/*.spec.ts'],
  grep: /@model-comparison/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['html', { outputFolder: 'playwright-report-model-benchmark' }]],
  use: {
    baseURL,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [
    {
      name: 'model-benchmark-chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
        },
      },
    },
  ],
  ...(isProdTarget
    ? {}
    : {
        webServer: {
          command: 'npm run test:e2e:seed-homepage-agent && npm run dev',
          url: 'http://localhost:3000',
          reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === '1',
          timeout: 180_000,
        },
      }),
});
