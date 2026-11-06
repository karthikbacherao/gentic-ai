#!/usr/bin/env node
/**
 * Copy env/*.env.sample → .env.{development,production,test} when missing.
 *
 * Usage:
 *   node scripts/env-init.mjs
 *   node scripts/env-init.mjs --force   # overwrite existing files
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(__dirname, '..');
const force = process.argv.includes('--force');

const files = [
  ['env/development.env.sample', '.env.development'],
  ['env/production.env.sample', '.env.production'],
  ['env/test.env.sample', '.env.test'],
];

for (const [fromRel, toRel] of files) {
  const from = resolve(appRoot, fromRel);
  const to = resolve(appRoot, toRel);
  if (!existsSync(from)) {
    console.error(`Missing sample: ${fromRel}`);
    process.exit(1);
  }
  if (existsSync(to) && !force) {
    console.log(`skip  ${toRel} (exists; use --force to overwrite)`);
    continue;
  }
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  console.log(`${existsSync(to) && force ? 'wrote' : 'created'} ${toRel}`);
}

console.log('\nFill DATABASE_URL / DIRECT_URL in .env.production before deploy.');
console.log('Next.js loads .env.development for `npm run dev`, .env.production for build/start.');
