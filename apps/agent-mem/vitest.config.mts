import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

/**
 * Load env files for Vitest (Next.js does not load these for `vitest run`).
 * Later files only set keys that are still unset so `export REDIS_URL=...` wins.
 */
function mergeEnvFromFile(filePath: string): void {
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, 'utf8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!key || process.env[key] !== undefined) continue;
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

for (const name of ['.env', '.env.local', '.env.test', '.env.test.local']) {
  mergeEnvFromFile(path.join(root, name));
}

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(root, './src') },
  },
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts', 'src/**/*.integration.test.ts'],
    /** Redis integrations may hit remote instances; defaults are tight. */
    testTimeout: 60_000,
  },
});
