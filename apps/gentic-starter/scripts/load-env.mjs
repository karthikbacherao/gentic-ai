import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function parseEnvLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  const exportPrefix = trimmed.startsWith('export ') ? 7 : 0;
  const body = trimmed.slice(exportPrefix);
  const eq = body.indexOf('=');
  if (eq <= 0) return null;

  const key = body.slice(0, eq).trim();
  let value = body.slice(eq + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return { key, value };
}

function loadEnvFile(filePath, override) {
  if (!existsSync(filePath)) return;

  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const parsed = parseEnvLine(line);
    if (!parsed) continue;
    if (override || process.env[parsed.key] === undefined) {
      process.env[parsed.key] = parsed.value;
    }
  }
}

/** Load `.env` then `.env.local` (local wins) for Prisma CLI-adjacent scripts. */
export function loadEnvFiles(cwd = process.cwd()) {
  loadEnvFile(resolve(cwd, '.env'), false);
  loadEnvFile(resolve(cwd, '.env.local'), true);
}
