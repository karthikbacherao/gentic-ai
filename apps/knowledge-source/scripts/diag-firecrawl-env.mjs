#!/usr/bin/env node
/**
 * Shows where FIRECRAWL_BASE_URL comes from (shell vs .env files vs resolver).
 *
 * Usage:
 *   npm run env:firecrawl
 *   FIRECRAWL_BASE_URL=http://firecrawl-api.firecrawl.svc.cluster.local:3002 npm run env:firecrawl
 */

import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const appRoot = path.resolve(__dirname, '..')

const shellVal = process.env.FIRECRAWL_BASE_URL ?? '(unset in this shell)'

console.log('--- Shell (overrides Next .env when dev server inherits this pane) ---')
console.log(`FIRECRAWL_BASE_URL=${shellVal}`)

const envFiles = [
  '.env.development',
  '.env.local',
  '.env.production',
].map((f) => path.join(appRoot, f))

console.log('\n--- Files on disk ---')
for (const file of envFiles) {
  const r = spawnSync('grep', ['-E', '^FIRECRAWL_BASE_URL=', file], {
    encoding: 'utf8',
  })
  if (r.status === 0) {
    console.log(`${path.basename(file)}: ${r.stdout.trim()}`)
  } else {
    console.log(`${path.basename(file)}: (no FIRECRAWL_BASE_URL line)`)
  }
}

console.log('\n--- Resolver (same logic as page-scrape at request time) ---')
const r = spawnSync(
  'npx',
  ['tsx', '-e', "import { resolveFirecrawlBaseUrl, logFirecrawlBaseUrlResolution } from './src/lib/ingestion/firecrawl-base-url.ts'; logFirecrawlBaseUrlResolution();"],
  { cwd: appRoot, encoding: 'utf8', env: process.env },
)
if (r.stdout) process.stdout.write(r.stdout)
if (r.stderr) process.stderr.write(r.stderr)

console.log('\nIf env shows cluster DNS but files show 127.0.0.1:3002:')
console.log('  1. In the know-src tmux pane: unset FIRECRAWL_BASE_URL')
console.log('  2. rm -rf apps/knowledge-source/.next')
console.log('  3. Restart: npm run dev:server')
