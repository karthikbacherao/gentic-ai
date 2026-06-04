#!/usr/bin/env node
/**
 * Live Gentic local dev stack status (ports, HTTP health, key processes).
 *
 * Usage:
 *   npm run dev:status          # refresh every 3s
 *   npm run dev:status -- --once
 *   npm run dev:status -- --interval 5
 */

import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { execSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const DIM = '\x1b[2m'
const BOLD = '\x1b[1m'
const RESET = '\x1b[0m'

const args = process.argv.slice(2)
const once = args.includes('--once')
const intervalIdx = args.indexOf('--interval')
const intervalSec = Math.max(
  1,
  intervalIdx >= 0
    ? Number.parseInt(args[intervalIdx + 1] ?? '3', 10) || 3
    : 3,
)

/** @type {Map<string, number>} */
const upSince = new Map()

/**
 * @typedef {{ id: string, group: string, label: string, detail: string, check: () => Promise<boolean> }} ServiceDef
 */

/** @type {ServiceDef[]} */
const SERVICES = [
  // Tunnels
  {
    id: 'redis-staging',
    group: 'Tunnels',
    label: 'Redis (staging tunnel)',
    detail: '127.0.0.1:6380',
    check: () => tcpOpen('127.0.0.1', 6380),
  },
  {
    id: 'redis-legacy',
    group: 'Tunnels',
    label: 'Redis (legacy tunnel)',
    detail: '127.0.0.1:6379',
    check: () => tcpOpen('127.0.0.1', 6379),
  },
  {
    id: 'firecrawl-tunnel',
    group: 'Tunnels',
    label: 'Firecrawl tunnel',
    detail: '127.0.0.1:3002',
    check: () => tcpOpen('127.0.0.1', 3002),
  },
  // Agent runtime (ingest ETL)
  {
    id: 'nats',
    group: 'Agent runtime',
    label: 'NATS JetStream',
    detail: 'localhost:4222',
    check: async () => (await tcpOpen('127.0.0.1', 4222)) && processMatches(/nats-server/),
  },
  {
    id: 'wm-bridge',
    group: 'Agent runtime',
    label: 'WM dispatch bridge',
    detail: 'wm-dispatch-bridge.ts',
    check: async () => processMatches(/wm-dispatch-bridge/),
  },
  {
    id: 'ar-super',
    group: 'Agent runtime',
    label: 'Agent runtime super',
    detail: 'localhost:8080',
    check: () => tcpOpen('127.0.0.1', 8080),
  },
  {
    id: 'ar-system',
    group: 'Agent runtime',
    label: 'Agent runtime system',
    detail: 'localhost:8081',
    check: () => tcpOpen('127.0.0.1', 8081),
  },
  {
    id: 'ar-worker',
    group: 'Agent runtime',
    label: 'Agent runtime worker',
    detail: 'GET :9090/health',
    check: () => httpJsonOk('http://127.0.0.1:9090/health'),
  },
  // Apps
  {
    id: 'wm',
    group: 'Apps',
    label: 'Workflow Manager',
    detail: 'localhost:3020',
    check: () => httpJsonOk('http://127.0.0.1:3020/api/health'),
  },
  {
    id: 'knowledge-source',
    group: 'Apps',
    label: 'Knowledge Source',
    detail: 'localhost:3050',
    check: () => httpOk('http://127.0.0.1:3050/'),
  },
  {
    id: 'agent-mem',
    group: 'Apps',
    label: 'Agent Mem',
    detail: 'localhost:3010',
    check: () => httpOk('http://127.0.0.1:3010/'),
  },
  {
    id: 'askable-next',
    group: 'Apps',
    label: 'Askable (Next)',
    detail: 'localhost:3000',
    check: () => httpOk('http://127.0.0.1:3000/'),
  },
  {
    id: 'askable-ws',
    group: 'Apps',
    label: 'Askable (WS)',
    detail: 'localhost:3001',
    check: () => tcpOpen('127.0.0.1', 3001),
  },
]

/**
 * @param {string} host
 * @param {number} port
 * @param {number} [timeoutMs]
 */
function tcpOpen(host, port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port, timeout: timeoutMs })
    const done = (ok) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(ok)
    }
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
    socket.once('timeout', () => done(false))
  })
}

/**
 * @param {string} url
 * @param {number} [timeoutMs]
 */
function httpOk(url, timeoutMs = 2500) {
  return new Promise((resolve) => {
    const lib = url.startsWith('https') ? https : http
    const req = lib.get(url, { timeout: timeoutMs }, (res) => {
      res.resume()
      resolve(res.statusCode !== undefined && res.statusCode < 500)
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => {
      req.destroy()
      resolve(false)
    })
  })
}

/**
 * @param {string} url
 * @param {number} [timeoutMs]
 */
function httpJsonOk(url, timeoutMs = 2500) {
  return new Promise((resolve) => {
    const lib = url.startsWith('https') ? https : http
    const req = lib.get(url, { timeout: timeoutMs }, (res) => {
      let body = ''
      res.on('data', (c) => {
        body += c
      })
      res.on('end', () => {
        if (!res.statusCode || res.statusCode >= 500) {
          resolve(false)
          return
        }
        try {
          const json = JSON.parse(body)
          resolve(json?.ok === true || res.statusCode === 200)
        } catch {
          resolve(res.statusCode >= 200 && res.statusCode < 400)
        }
      })
    })
    req.on('error', () => resolve(false))
    req.on('timeout', () => {
      req.destroy()
      resolve(false)
    })
  })
}

/**
 * @param {RegExp} pattern
 */
function processMatches(pattern) {
  try {
    const out = execSync('ps -eo command= 2>/dev/null || ps aux 2>/dev/null', {
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
    })
    return pattern.test(out)
  } catch {
    return false
  }
}

/**
 * @param {number} ms
 */
function formatUptime(ms) {
  if (ms < 1000) return '<1s'
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${r}s`
  return `${r}s`
}

/**
 * @param {boolean} up
 */
function dot(up) {
  return up ? `${GREEN}●${RESET}` : `${RED}○${RESET}`
}

/**
 * @param {boolean} up
 */
function statusLabel(up) {
  return up ? `${GREEN}UP${RESET}` : `${RED}DOWN${RESET}`
}

async function pollAll() {
  const now = Date.now()

  return Promise.all(
    SERVICES.map(async (svc) => {
      let up = false
      try {
        up = await svc.check()
      } catch {
        up = false
      }

      if (up) {
        if (!upSince.has(svc.id)) upSince.set(svc.id, now)
      } else {
        upSince.delete(svc.id)
      }

      const started = upSince.get(svc.id)
      return {
        ...svc,
        up,
        uptimeMs: up && started ? now - started : null,
      }
    }),
  )
}

function render(rows) {
  const lines = []
  lines.push('')
  lines.push(
    `${BOLD}Gentic dev stack${RESET}  ${DIM}${new Date().toLocaleString()}${RESET}`,
  )
  lines.push(
    `${DIM}Legend: ${GREEN}●${RESET} up  ${RED}○${RESET} down  |  Ctrl+C to exit${RESET}`,
  )
  lines.push('')

  let group = ''
  const labelWidth = Math.max(...rows.map((r) => r.label.length), 10)

  for (const row of rows) {
    if (row.group !== group) {
      group = row.group
      lines.push(`${BOLD}${group}${RESET}`)
    }
    const uptime =
      row.uptimeMs === null ? `${DIM}—${RESET}` : formatUptime(row.uptimeMs)
    const pad = ' '.repeat(Math.max(1, labelWidth - row.label.length))
    lines.push(
      `  ${dot(row.up)} ${row.label}${pad}  ${statusLabel(row.up)}  ${DIM}${row.detail}${RESET}  ${uptime}`,
    )
  }

  const upCount = rows.filter((r) => r.up).length
  lines.push('')
  lines.push(
    `${BOLD}${upCount}/${rows.length}${RESET} services up  ${DIM}(next refresh in ${intervalSec}s)${RESET}`,
  )

  const critical = ['nats', 'wm-bridge', 'wm', 'knowledge-source', 'ar-worker']
  const missing = critical.filter((id) => !rows.find((r) => r.id === id)?.up)
  if (missing.length > 0) {
    lines.push('')
    lines.push(
      `${RED}Ingest ETL needs:${RESET} ${missing.map((id) => rows.find((r) => r.id === id)?.label ?? id).join(', ')}`,
    )
  }

  lines.push('')
  return lines.join('\n')
}

async function main() {
  if (!once && process.stdout.isTTY) {
    process.stdout.write('\x1b[?25l')
    process.on('SIGINT', () => {
      process.stdout.write('\x1b[?25h\n')
      process.exit(0)
    })
  }

  do {
    const rows = await pollAll()
    if (!once && process.stdout.isTTY) {
      process.stdout.write('\x1b[2J\x1b[H')
    }
    process.stdout.write(render(rows))
    if (!once) await sleep(intervalSec * 1000)
  } while (!once)

  if (!once && process.stdout.isTTY) {
    process.stdout.write('\x1b[?25h')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
