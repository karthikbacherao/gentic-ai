#!/usr/bin/env node
/**
 * Run user signup, session, and funnel stats across dashboard, askable, and startup-studio.
 * Usage:
 *   npm run stats:all
 *   APP_ENV=development npm run stats:all
 *   node scripts/stats-all.mjs --env production
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const extraArgs = process.argv.slice(2);

const jobs = [
  { label: 'Dashboard — Users & Sessions', workspace: 'dashboard', script: 'stats:users' },
  { label: 'Askable — Users, Sessions & Waitlist', workspace: 'askable', script: 'stats:users' },
  { label: 'Startup Studio — Users & Sessions', workspace: 'startup-studio', script: 'stats:users' },
  { label: 'Startup Studio — Visitors, Conversions & Last 5 Signups', workspace: 'startup-studio', script: 'stats:funnel' },
];

let failed = 0;

for (const job of jobs) {
  console.log(`\n==================== ${job.label} ====================`);
  const args = ['run', job.script, `--workspace=${job.workspace}`];
  if (extraArgs.length > 0) {
    args.push('--', ...extraArgs);
  }
  const res = spawnSync('npm', args, {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (res.status !== 0) {
    failed += 1;
    console.error(`[stats:all] ${job.workspace}:${job.script} exited with ${res.status}`);
  }
}

if (failed > 0) {
  process.exit(1);
}
