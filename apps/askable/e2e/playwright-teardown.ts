/**
 * Playwright global teardown (runs once after all tests).
 * Moves the HTML report into the same timestamped run dir as artifacts (no deletes).
 *
 * - When VERSION_ID is set: test-results/v[version-id]/playwright/run-<timestamp>/playwright-report.
 * - Otherwise: test-results/playwright/run-<timestamp>/playwright-report.
 */
import * as fs from 'fs';
import * as path from 'path';

const CURRENT_REPORT = path.join(__dirname, '../playwright-report-current');

export default async function globalTeardown() {
  if (!fs.existsSync(CURRENT_REPORT)) return;

  const runTimestamp = process.env.PLAYWRIGHT_RUN_TIMESTAMP ?? String(Date.now());
  const versionId = process.env.PLAYWRIGHT_VERSION_ID;

  const runDir = versionId
    ? path.join(__dirname, '../test-results', `v${versionId}`, 'playwright', `run-${runTimestamp}`)
    : path.join(__dirname, '../test-results', 'playwright', `run-${runTimestamp}`);
  fs.mkdirSync(runDir, { recursive: true });
  const dest = path.join(runDir, 'playwright-report');
  fs.renameSync(CURRENT_REPORT, dest);
}
