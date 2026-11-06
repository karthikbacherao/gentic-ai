#!/usr/bin/env node
/**
 * Compare .env.development vs .env.production for Gentic apps.
 * Never prints secret values — only presence, host patterns, and warnings.
 *
 * Usage:
 *   node scripts/env-audit.mjs                    # all apps
 *   node scripts/env-audit.mjs --app knowledge-source
 *   node scripts/env-audit.mjs --app ks --json
 *   npm run env:audit
 *   npm run env:audit -w knowledge-source
 */

import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')

const APPS = {
  'knowledge-source': {
    dir: 'apps/knowledge-source',
    aliases: ['ks', 'knowledge'],
  },
  askable: {
    dir: 'apps/askable',
    aliases: ['ask'],
  },
  'agent-runtime': {
    dir: 'apps/agent-runtime',
    aliases: ['ar', 'agent', 'runtime'],
  },
  'workflow-manager': {
    dir: 'apps/workflow-manager',
    aliases: ['wm', 'workflow'],
  },
  'startup-studio': {
    dir: 'apps/startup-studio',
    aliases: ['launchos', 'startup'],
  },
}

/** Keys expected non-empty in production .env.production (committed baseline). */
const REQUIRED_PROD = {
  'knowledge-source': [
    'DATABASE_URL',
    'DIRECT_URL',
    'WORKFLOW_MANAGER_BASE_URL',
    'SUPABASE_URL',
    'FIRECRAWL_API_KEY',
    'FIRECRAWL_BASE_URL',
  ],
  askable: [
    'DATABASE_URL',
    'DIRECT_URL',
    'WORKFLOW_MANAGER_BASE_URL',
    'NEXT_PUBLIC_APP_URL',
    'SUPABASE_URL',
  ],
  'agent-runtime': [
    'NATS_URL',
    'AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL',
    'AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL',
    'AGENT_RUNTIME_WM_REDIS_URL',
    'WORKFLOW_MANAGER_API_TOKEN',
  ],
  'workflow-manager': [
    'DATABASE_URL',
    'WORKFLOW_MANAGER_REDIS_URL',
    'WORKFLOW_MANAGER_API_TOKEN',
  ],
  'startup-studio': [
    'DATABASE_URL',
    'DIRECT_URL',
    'NEXT_PUBLIC_SITE_URL',
    'NEXT_PUBLIC_APP_TENANT_ID',
    'STARTUP_STUDIO_DB_MODE',
    'STARTUP_STUDIO_PG_SCHEMA',
  ],
}

/** Cross-service wiring keys surfaced in the integration section. */
const INTEGRATION_KEYS = [
  'DATABASE_URL',
  'WORKFLOW_MANAGER_BASE_URL',
  'WORKFLOW_MANAGER_API_TOKEN',
  'WORKFLOW_MANAGER_REDIS_URL',
  'AGENT_RUNTIME_WM_REDIS_URL',
  'AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL',
  'AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL',
  'KNOWLEDGE_SOURCE_BASE_URL',
  'NATS_URL',
  'FIRECRAWL_BASE_URL',
  'REDIS_URL',
  'NEXT_PUBLIC_APP_URL',
]

/** When `1` in production, may auto-complete WM steps without real executors. */
const PROD_STUB_FLAGS = [
  'WORKFLOW_MANAGER_DISPATCH_WORKER_TICK',
  'WORKFLOW_MANAGER_SEQUENTIAL_DISPATCH_STUB',
  'WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP',
]

const DEV_LIKE_RE =
  /localhost|127\.0\.0\.1|dev-tenant|workflowmanagerlocal|placeholder|changeme|example\.com/i

const SECRET_KEY_RE =
  /(TOKEN|SECRET|KEY|PASSWORD|BEARER|PRIVATE|CREDENTIAL|API_KEY)/i

const URL_KEY_RE = /(URL|HOST|BASE_URL|_URI)$|_BASE_URL|REDIS_URL|NATS_URL/i

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
}

function parseArgs(argv) {
  const out = { apps: null, json: false, strict: false }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--json') out.json = true
    else if (a === '--strict') out.strict = true
    else if (a === '--app' || a === '-a') {
      const name = argv[++i]
      if (!name) throw new Error('--app requires a name')
      out.apps = [resolveAppId(name)]
    } else if (a === '--help' || a === '-h') {
      out.help = true
    } else if (!a.startsWith('-')) {
      out.apps = [resolveAppId(a)]
    }
  }
  return out
}

function resolveAppId(input) {
  const key = input.trim().toLowerCase()
  if (APPS[key]) return key
  for (const [id, meta] of Object.entries(APPS)) {
    if (meta.aliases?.includes(key)) return id
  }
  const known = Object.keys(APPS).join(', ')
  throw new Error(`Unknown app "${input}". Known: ${known}`)
}

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) return { path: filePath, exists: false, vars: {} }
  const vars = {}
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    let body = trimmed
    if (body.startsWith('export ')) body = body.slice(7).trim()
    const eq = body.indexOf('=')
    if (eq < 1) continue
    const key = body.slice(0, eq).trim()
    let value = body.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    vars[key] = value
  }
  return { path: filePath, exists: true, vars }
}

function classifyValue(key, value) {
  if (value === undefined) return 'MISSING'
  if (value === '') return 'EMPTY'
  if (DEV_LIKE_RE.test(value)) return 'DEV_LIKE'
  if (URL_KEY_RE.test(key)) return 'URL'
  if (SECRET_KEY_RE.test(key)) return 'SECRET'
  if (value === '0' || value === '1' || value === 'true' || value === 'false') {
    return `FLAG(${value})`
  }
  return 'SET'
}

function maskUrlValue(key, value) {
  if (key === 'DATABASE_URL' || key === 'DIRECT_URL' || key === 'SHADOW_DATABASE_URL') {
    const host = dbHost(value)
    return host ? `postgresql://…@${host}` : '[set]'
  }
  const redis = value.match(/^redis:\/\/(?:[^@]+@)?([^/?#]+)/i)
  if (redis) return `redis://${redis[1]}`
  const nats = value.match(/^nats:\/\/([^/?#]+)/i)
  if (nats) return `nats://${nats[1]}`
  const http = value.match(/^https?:\/\/([^/?#]+)/i)
  if (http) return value.startsWith('https') ? `https://${http[1]}` : `http://${http[1]}`
  return '[set]'
}

function maskValue(key, value) {
  const cls = classifyValue(key, value)
  if (cls === 'MISSING' || cls === 'EMPTY') return cls
  if (cls === 'DEV_LIKE') return 'DEV_LIKE'
  if (cls.startsWith('FLAG')) return cls
  if (cls === 'SECRET') return `[set len=${value.length}]`
  if (cls === 'URL' || URL_KEY_RE.test(key) || value.includes('://')) {
    return maskUrlValue(key, value)
  }
  if (value.length > 48) return `[set len=${value.length}]`
  return value
}

function dbHost(databaseUrl) {
  if (!databaseUrl) return null
  const m = databaseUrl.match(/@([^:/]+)/)
  return m ? m[1] : null
}

function tokenFingerprint(value) {
  if (!value) return null
  return createHash('sha256').update(value).digest('hex').slice(0, 12)
}

function auditApp(appId) {
  const appDir = path.join(REPO_ROOT, APPS[appId].dir)
  const dev = parseEnvFile(path.join(appDir, '.env.development'))
  const prod = parseEnvFile(path.join(appDir, '.env.production'))
  const issues = []

  const required = REQUIRED_PROD[appId] ?? []
  for (const key of required) {
    const v = prod.vars[key]
    if (v === undefined) {
      issues.push({ level: 'error', code: 'prod_missing', key, message: `${key} missing in .env.production` })
    } else if (v === '') {
      issues.push({ level: 'error', code: 'prod_empty', key, message: `${key} empty in .env.production` })
    } else if (classifyValue(key, v) === 'DEV_LIKE') {
      issues.push({
        level: 'warn',
        code: 'prod_dev_like',
        key,
        message: `${key} looks dev-local in .env.production`,
      })
    }
  }

  for (const key of PROD_STUB_FLAGS) {
    if (prod.vars[key] === '1') {
      issues.push({
        level: 'warn',
        code: 'prod_stub_flag',
        key,
        message: `${key}=1 may auto-complete WM steps without real executors`,
      })
    }
  }

  const devKeys = new Set(Object.keys(dev.vars))
  const prodKeys = new Set(Object.keys(prod.vars))
  const onlyDev = [...devKeys].filter((k) => !prodKeys.has(k)).sort()
  const onlyProd = [...prodKeys].filter((k) => !devKeys.has(k)).sort()

  const shared = [...new Set([...devKeys, ...prodKeys])].sort()
  const mismatches = []
  for (const key of shared) {
    const inDev = devKeys.has(key)
    const inProd = prodKeys.has(key)
    const devCls = inDev ? classifyValue(key, dev.vars[key]) : 'MISSING'
    const prodCls = inProd ? classifyValue(key, prod.vars[key]) : 'MISSING'
    if (devCls !== prodCls) {
      mismatches.push({
        key,
        dev: inDev ? maskValue(key, dev.vars[key]) : 'MISSING',
        prod: inProd ? maskValue(key, prod.vars[key]) : 'MISSING',
        devClass: devCls,
        prodClass: prodCls,
      })
    }
  }

  const integration = {}
  for (const key of INTEGRATION_KEYS) {
    if (dev.vars[key] !== undefined || prod.vars[key] !== undefined) {
      integration[key] = {
        dev: dev.vars[key] !== undefined ? maskValue(key, dev.vars[key]) : null,
        prod: prod.vars[key] !== undefined ? maskValue(key, prod.vars[key]) : null,
      }
    }
  }

  return {
    appId,
    dir: APPS[appId].dir,
    files: {
      development: { path: dev.path, exists: dev.exists, keyCount: Object.keys(dev.vars).length },
      production: { path: prod.path, exists: prod.exists, keyCount: Object.keys(prod.vars).length },
    },
    databaseHost: {
      development: dbHost(dev.vars.DATABASE_URL),
      production: dbHost(prod.vars.DATABASE_URL),
    },
    wmTokenFingerprint: {
      development: tokenFingerprint(dev.vars.WORKFLOW_MANAGER_API_TOKEN),
      production: tokenFingerprint(prod.vars.WORKFLOW_MANAGER_API_TOKEN),
    },
    requiredProd: required.map((key) => ({
      key,
      status: classifyValue(key, prod.vars[key]),
    })),
    issues,
    onlyDev,
    onlyProd,
    mismatches,
    integration,
    dev,
    prod,
  }
}

function auditCrossApp(reports) {
  const issues = []
  const hosts = {}
  const fingerprints = {}

  for (const r of reports) {
    if (r.databaseHost.production) {
      hosts[r.appId] = r.databaseHost.production
    }
    const fp = r.wmTokenFingerprint.production
    if (fp) fingerprints[r.appId] = fp
  }

  const prodHosts = Object.values(hosts)
  const uniqueHosts = [...new Set(prodHosts)]
  if (uniqueHosts.length > 1) {
    issues.push({
      level: 'warn',
      code: 'db_host_mismatch',
      message: `Production DATABASE_URL hosts differ: ${Object.entries(hosts)
        .map(([a, h]) => `${a}=${h}`)
        .join(', ')}`,
    })
  }

  const fps = Object.entries(fingerprints)
  if (fps.length >= 2) {
    const groups = new Map()
    for (const [app, fp] of fps) {
      if (!groups.has(fp)) groups.set(fp, [])
      groups.get(fp).push(app)
    }
    if (groups.size > 1) {
      issues.push({
        level: 'warn',
        code: 'wm_token_mismatch',
        message: `WORKFLOW_MANAGER_API_TOKEN fingerprints differ across apps`,
        detail: Object.fromEntries(groups),
      })
    }
  }

  const ksProd = reports.find((r) => r.appId === 'knowledge-source')?.prod.vars
  const arProd = reports.find((r) => r.appId === 'agent-runtime')?.prod.vars
  if (ksProd && arProd) {
    const ksInternal = arProd.AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL
    const ksPublic = ksProd.KNOWLEDGE_SOURCE_BASE_URL
    if (ksInternal && ksPublic && !ksInternal.includes('10.') && !ksInternal.includes('.svc.')) {
      issues.push({
        level: 'info',
        code: 'ks_url_check',
        message: 'agent-runtime KS URL is not an obvious internal IP — verify cluster routing',
      })
    }
  }

  const askableProd = reports.find((r) => r.appId === 'askable')?.prod.vars
  if (askableProd && !askableProd.WORKFLOW_MANAGER_API_TOKEN && !askableProd.ASKABLE_WORKFLOW_MANAGER_BEARER) {
    issues.push({
      level: 'warn',
      code: 'askable_wm_bearer',
      message:
        'askable .env.production has no WORKFLOW_MANAGER_API_TOKEN or ASKABLE_WORKFLOW_MANAGER_BEARER (set on Cloud Run?)',
    })
  }

  return { issues, databaseHosts: hosts, wmTokenFingerprints: fingerprints }
}

function printReport(reports, cross) {
  const now = new Date().toLocaleString()
  console.log(`\n${c.bold}Gentic env audit${c.reset}  ${c.dim}${now}${c.reset}`)
  console.log(`${c.dim}Compares .env.development vs .env.production — secrets are never printed.${c.reset}\n`)

  for (const r of reports) {
    console.log(`${c.bold}${c.cyan}${r.appId}${c.reset}  ${c.dim}${r.dir}${c.reset}`)
    if (!r.files.development.exists) {
      console.log(`  ${c.yellow}○${c.reset} .env.development missing`)
    }
    if (!r.files.production.exists) {
      console.log(`  ${c.red}○${c.reset} .env.production missing`)
    }
    console.log(
      `  keys: dev=${r.files.development.keyCount} prod=${r.files.production.keyCount}  ` +
        `db host: dev=${r.databaseHost.development ?? '—'} prod=${r.databaseHost.production ?? '—'}`,
    )

    const reqBad = r.requiredProd.filter((x) => x.status === 'MISSING' || x.status === 'EMPTY')
    if (reqBad.length === 0) {
      console.log(`  ${c.green}●${c.reset} required production keys present`)
    } else {
      console.log(
        `  ${c.red}●${c.reset} required production missing/empty: ${reqBad.map((x) => x.key).join(', ')}`,
      )
    }

    if (r.wmTokenFingerprint.production) {
      console.log(`  wm token fingerprint (prod): ${r.wmTokenFingerprint.production}`)
    }

    if (r.onlyDev.length) {
      console.log(`  ${c.dim}only dev (${r.onlyDev.length}):${c.reset} ${r.onlyDev.slice(0, 8).join(', ')}${r.onlyDev.length > 8 ? '…' : ''}`)
    }
    if (r.onlyProd.length) {
      console.log(`  ${c.dim}only prod (${r.onlyProd.length}):${c.reset} ${r.onlyProd.slice(0, 8).join(', ')}${r.onlyProd.length > 8 ? '…' : ''}`)
    }

    const intRows = Object.entries(r.integration)
    if (intRows.length) {
      console.log(`  ${c.bold}integration${c.reset}`)
      for (const [key, val] of intRows) {
        console.log(`    ${key}`)
        console.log(`      dev:  ${val.dev ?? '(absent)'}`)
        console.log(`      prod: ${val.prod ?? '(absent)'}`)
      }
    }

    const warnCount = r.issues.filter((i) => i.level !== 'info').length
    if (r.issues.length) {
      console.log(`  ${c.bold}issues (${warnCount})${c.reset}`)
      for (const issue of r.issues) {
        const color = issue.level === 'error' ? c.red : issue.level === 'warn' ? c.yellow : c.dim
        console.log(`    ${color}• ${issue.message}${c.reset}`)
      }
    }
    console.log('')
  }

  if (cross.issues.length) {
    console.log(`${c.bold}Cross-app${c.reset}`)
    for (const issue of cross.issues) {
      const color = issue.level === 'error' ? c.red : issue.level === 'warn' ? c.yellow : c.dim
      console.log(`  ${color}• ${issue.message}${c.reset}`)
      if (issue.detail) {
        console.log(`    ${c.dim}${JSON.stringify(issue.detail)}${c.reset}`)
      }
    }
    console.log('')
  }

  const errors = reports.flatMap((r) => r.issues).filter((i) => i.level === 'error').length
  const warns =
    reports.flatMap((r) => r.issues).filter((i) => i.level === 'warn').length +
    cross.issues.filter((i) => i.level === 'warn').length
  console.log(
    `${c.bold}Summary${c.reset}  apps=${reports.length}  ${c.red}errors=${errors}${c.reset}  ${c.yellow}warnings=${warns}${c.reset}`,
  )
  console.log(
    `${c.dim}Run: npm run env:audit:all --workspaces=false  |  npm run env:audit -w knowledge-source  |  node scripts/env-audit.mjs --app wm${c.reset}\n`,
  )
}

function printHelp() {
  console.log(`
Gentic env audit — dev vs production .env files (no secret values printed)

Usage:
  node scripts/env-audit.mjs [options] [app]

Options:
  --app, -a <id>   Audit one app (knowledge-source|ks, askable, agent-runtime|ar, workflow-manager|wm)
  --json           Machine-readable JSON
  --strict         Exit 1 if any errors or warnings
  --help, -h       This help

Examples:
  npm run env:audit:all --workspaces=false
  npm run env:audit -w agent-runtime
  node scripts/env-audit.mjs --app ks --strict
`)
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    printHelp()
    process.exit(0)
  }

  const appIds = args.apps ?? Object.keys(APPS)
  const reports = appIds.map(auditApp)
  const cross = auditCrossApp(reports)

  if (args.json) {
    const payload = {
      generatedAt: new Date().toISOString(),
      apps: reports.map(({ dev, prod, ...rest }) => rest),
      cross,
    }
    console.log(JSON.stringify(payload, null, 2))
  } else {
    printReport(reports, cross)
  }

  if (args.strict) {
    const errors = reports.flatMap((r) => r.issues).filter((i) => i.level === 'error').length
    const warns =
      reports.flatMap((r) => r.issues).filter((i) => i.level === 'warn').length +
      cross.issues.filter((i) => i.level === 'warn').length
    process.exit(errors + warns > 0 ? 1 : 0)
  }
}

main()
