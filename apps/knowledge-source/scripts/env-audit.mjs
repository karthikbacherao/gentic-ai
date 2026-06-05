#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const audit = path.join(repoRoot, 'scripts/env-audit.mjs')
const child = spawnSync(
  process.execPath,
  [audit, '--app', 'knowledge-source', ...process.argv.slice(2)],
  { stdio: 'inherit', cwd: repoRoot },
)
process.exit(child.status ?? 1)
