#!/usr/bin/env node
/**
 * Wrapper: runs reembed-source-chunks-1536.ts via tsx from apps/knowledge-source.
 */
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const tsScript = path.join(scriptDir, `reembed-source-chunks-1536.ts`)
const appRoot = path.resolve(scriptDir, `..`)

const child = spawnSync(
  process.platform === `win32` ? `npx.cmd` : `npx`,
  [`tsx`, tsScript, ...process.argv.slice(2)],
  { stdio: `inherit`, cwd: appRoot, env: process.env },
)

process.exit(child.status ?? 1)
