/**
 * Playwright global teardown:
 * - When VERSION_ID is set (release preflight): move HTML report to test-results/v[version-id]/.
 * - Otherwise: move to test-results/playwright/run-<timestamp> and keep only the last 10 runs.
 */
import * as fs from 'fs';
import * as path from 'path';

const CURRENT_REPORT = path.join(__dirname, '../playwright-report-current');
const KEEP_LAST_N = 10;

export default async function globalTeardown() {
  if (!fs.existsSync(CURRENT_REPORT)) return;

  const versionId = process.env.VERSION_ID;

  if (versionId) {
    const releaseDir = path.join(__dirname, '../test-results', `v${versionId}`);
    fs.mkdirSync(releaseDir, { recursive: true });
    const dest = path.join(releaseDir, 'playwright-report');
    if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true });
    fs.renameSync(CURRENT_REPORT, dest);
    return;
  }

  const REPORTS_DIR = path.join(__dirname, '../test-results/playwright');
  const runDir = `run-${Date.now()}`;
  const runPath = path.join(REPORTS_DIR, runDir);
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.renameSync(CURRENT_REPORT, runPath);

  const entries = fs.readdirSync(REPORTS_DIR, { withFileTypes: true });
  const runs = entries
    .filter((e) => e.isDirectory() && e.name.startsWith('run-'))
    .map((e) => ({ name: e.name, path: path.join(REPORTS_DIR, e.name), mtime: fs.statSync(path.join(REPORTS_DIR, e.name)).mtime.getTime() }))
    .sort((a, b) => a.mtime - b.mtime);

  while (runs.length > KEEP_LAST_N) {
    const oldest = runs.shift()!;
    fs.rmSync(oldest.path, { recursive: true });
  }
}
