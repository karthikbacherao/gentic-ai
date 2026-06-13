#!/usr/bin/env node
/**
 * Runtime observability: queue status (transports) vs job status (WM orchestration).
 *
 * Commands:
 *   all       — summary + queue status + job status (default; npm run dev:queues)
 *   summary   — one-screen health
 *   queues    — NATS worker backlog + Redis dispatch PEL (npm run dev:queues:status)
 *   jobs      — WM instance progression (npm run dev:jobs:status)
 *   workers   — what agent-runtime workers ran recently (npm run dev:workers:activity)
 *
 * Job filters: --ingest  --post  --stuck (stuck-only list on jobs)
 * Global: --once  --interval N  --window MIN  --tenant ID
 *
 * Env:
 *   QUEUE_STATUS_REDIS_URL | AGENT_RUNTIME_WM_REDIS_URL | WORKFLOW_MANAGER_REDIS_URL
 *   NATS_URL, NATS_TASK_STREAM, NATS_WORKER_CONSUMER_DURABLE
 *   DATABASE_URL (dev scripts load ../knowledge-source/.env.development)
 */

import { connect } from 'nats'
import Redis from 'ioredis'
import { setTimeout as sleep } from 'node:timers/promises'

const GREEN = '\x1b[32m'
const YELLOW = '\x1b[33m'
const RED = '\x1b[31m'
const CYAN = '\x1b[36m'
const DIM = '\x1b[2m'
const BOLD = '\x1b[1m'
const RESET = '\x1b[0m'

const WM_DISPATCH_STREAM = 'askable:wm:dispatch:v1'
const WM_COMPLETION_STREAM = 'askable:wm:completion:v1'

/** Redis consumer groups on `askable:wm:dispatch:v1` — different roles, separate pending lists. */
const DISPATCH_GROUP_META = {
  'askable-wm-dispatch-agent-runtime': {
    short: 'bridge → NATS',
    detail:
      'wm-dispatch-bridge: enqueues wm_step_dispatch for agent-runtime workers (real step execution)',
  },
  'askable-wm-dispatch-workers': {
    short: 'WM executor stub',
    detail:
      'wm:dispatch-executor: synthetic STEP_COMPLETED (dev); pending here does not block NATS workers',
  },
  'askable-wm-dispatch-stub': {
    short: 'WM tick stub',
    detail: 'workflow-manager internal tick only (not agent-runtime)',
  },
}

const DISPATCH_GROUPS = Object.keys(DISPATCH_GROUP_META)

const COMPLETION_GROUPS = ['askable-wm-completion']

const NATS_MAX_SCAN = 2000

const COMMAND_ALIASES = {
  queue: 'queues',
  'queue-status': 'queues',
  job: 'jobs',
  'job-status': 'jobs',
  worker: 'workers',
  workload: 'workers',
  execution: 'workers',
  runtime: 'all',
}

const STATUS_STREAM_SCAN_DEFAULT = 1500

/** @returns {{ command: string, once: boolean, intervalSec: number, windowMin: number, ingest: boolean, post: boolean, stuckOnly: boolean, tenantId: string | null }} */
function parseCli(argv) {
  let once = false
  let intervalSec = 3
  let windowMin = 10
  let ingest = false
  let post = false
  let stuckOnly = false
  let tenantId = null
  const positionals = []

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--once') once = true
    else if (a === '--ingest') ingest = true
    else if (a === '--post') post = true
    else if (a === '--stuck') stuckOnly = true
    else if (a === '--interval') {
      intervalSec = Math.max(1, Number.parseInt(argv[++i] ?? '3', 10) || 3)
    } else if (a === '--window') {
      windowMin = Math.max(1, Number.parseInt(argv[++i] ?? '10', 10) || 10)
    } else if (a === '--tenant') {
      tenantId = (argv[++i] ?? '').trim() || null
    } else if (!a.startsWith('-')) positionals.push(a)
  }

  let command = positionals[0] ?? 'all'
  command = COMMAND_ALIASES[command] ?? command
  if (command === 'stuck') {
    command = 'jobs'
    stuckOnly = true
  }
  if (!['all', 'summary', 'queues', 'jobs', 'workers'].includes(command)) {
    console.error(
      `Unknown command "${positionals[0] ?? ''}". Use: all | summary | queues | jobs | workers`,
    )
    process.exit(1)
  }
  return { command, once, intervalSec, windowMin, ingest, post, stuckOnly, tenantId }
}

const cli = parseCli(process.argv.slice(2))
const { command, once, intervalSec, tenantId } = cli

const redisUrl =
  process.env.QUEUE_STATUS_REDIS_URL?.trim() ||
  process.env.AGENT_RUNTIME_WM_REDIS_URL?.trim() ||
  process.env.WORKFLOW_MANAGER_REDIS_URL?.trim() ||
  'redis://127.0.0.1:6380'

const natsUrl = process.env.NATS_URL?.trim() || 'nats://127.0.0.1:4222'
const taskStream =
  process.env.NATS_TASK_STREAM?.trim() || 'AGENT_RUNTIME_TASKS'
const statusStream =
  process.env.NATS_STATUS_STREAM?.trim() || 'AGENT_RUNTIME_STATUS'
const workerConsumer =
  process.env.NATS_WORKER_CONSUMER_DURABLE?.trim() || 'agent-runtime-worker'

function fmtNum(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return String(n)
}

function severity(pending, lag) {
  const p = Number(pending) || 0
  const l = Number(lag) || 0
  if (p > 50 || l > 100) return RED
  if (p > 0 || l > 0) return YELLOW
  return GREEN
}

/** Stable row key for workflow step breakdown tables. */
function wmStepKey(definitionKey, stepId) {
  const def = (definitionKey || 'unknown').trim()
  const step = (stepId || '—').trim()
  return `${def} · ${step}`
}

/** Post-ingest processors and graph projection workflows (not page/file ingest). */
function isPostIngestOrGraphDefinitionKey(definitionKey) {
  const d = (definitionKey || '').trim()
  return d.startsWith('knowledge.post.') || d.startsWith('knowledge.graph.')
}

function definitionKeyFromRowKey(rowKey) {
  const i = rowKey.lastIndexOf(' · ')
  return i >= 0 ? rowKey.slice(0, i) : rowKey
}

function isPostIngestWorkRow(row) {
  return isPostIngestOrGraphDefinitionKey(definitionKeyFromRowKey(row.key))
}

function isIngestDefinitionKey(definitionKey) {
  return (definitionKey || '').trim().startsWith('knowledge.ingest.')
}

function isIngestWorkRow(row) {
  return isIngestDefinitionKey(definitionKeyFromRowKey(row.key))
}

function jobRowMatchesFilter(row, { ingest, post }) {
  if (ingest && post) {
    return isIngestWorkRow(row) || isPostIngestWorkRow(row)
  }
  if (ingest) return isIngestWorkRow(row)
  if (post) return isPostIngestWorkRow(row)
  return true
}

const WM_POST_INGEST_GRAPH_WHERE = {
  OR: [
    { definitionKey: { startsWith: 'knowledge.post.' } },
    { definitionKey: { startsWith: 'knowledge.graph.' } },
  ],
}

function parseDispatchJson(fields) {
  const idx = fields.indexOf('json')
  if (idx < 0) return null
  try {
    return JSON.parse(fields[idx + 1])
  } catch {
    return null
  }
}

function extractWmFromJobPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null
  }
  if (payload.kind !== 'wm_step_dispatch') return null
  const dispatch = payload.dispatch
  if (!dispatch || typeof dispatch !== 'object' || Array.isArray(dispatch)) {
    return null
  }
  const d = dispatch
  return {
    definitionKey: String(d.definitionKey ?? ''),
    stepId: String(d.stepId ?? ''),
    instanceId: String(d.instanceId ?? ''),
    tenantId: String(d.tenantId ?? ''),
  }
}

function classifyNatsJobPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { bucket: 'other', key: 'other' }
  }
  const kind = String(payload.kind ?? '').trim() || 'legacy'
  if (kind !== 'wm_step_dispatch') {
    return { bucket: 'nats', key: kind }
  }
  const dispatch = payload.dispatch
  if (dispatch && typeof dispatch === 'object' && !Array.isArray(dispatch)) {
    const d = dispatch
    return {
      bucket: 'wm',
      key: wmStepKey(String(d.definitionKey ?? ''), String(d.stepId ?? '')),
    }
  }
  return { bucket: 'nats', key: 'wm_step_dispatch (no dispatch)' }
}

function bump(map, key, field, n = 1) {
  if (!map.has(key)) {
    map.set(key, {
      wmRunning: 0,
      wmPending: 0,
      natsQueued: 0,
      natsInflight: 0,
      redisBridgePel: 0,
      redisExecutorPel: 0,
    })
  }
  const row = map.get(key)
  row[field] += n
}

function rowsFromMap(map) {
  return [...map.entries()]
    .map(([key, counts]) => ({ key, ...counts }))
    .sort((a, b) => {
      const total = (r) =>
        r.wmRunning +
        r.wmPending +
        r.natsQueued +
        r.natsInflight +
        r.redisBridgePel +
        r.redisExecutorPel
      return total(b) - total(a)
    })
}

async function redisPendingBreakdown(client, streamKey, groupName, limit = 200) {
  try {
    const pending = await client.xpending(streamKey, groupName, '-', '+', limit)
    const byType = new Map()
    for (const row of pending) {
      const id = row[0]
      const rows = await client.xrange(streamKey, id, id)
      if (!rows.length) continue
      const payload = parseDispatchJson(rows[0][1])
      const key = payload
        ? wmStepKey(payload.definitionKey, payload.stepId)
        : `unknown · ${id}`
      byType.set(key, (byType.get(key) ?? 0) + 1)
    }
    return { total: pending.length, byType: Object.fromEntries(byType) }
  } catch (e) {
    return { total: 0, byType: {}, error: String(e) }
  }
}

async function redisStreamSummary(client, streamKey, groups) {
  let length = null
  try {
    length = await client.xlen(streamKey)
  } catch (e) {
    return { streamKey, error: String(e), groups: [] }
  }

  const groupRows = []
  for (const name of groups) {
    const meta = DISPATCH_GROUP_META[name] ?? null
    try {
      const rows = await client.xinfo('GROUPS', streamKey)
      const row = rows.find((g) => {
        const idx = g.indexOf('name')
        return idx >= 0 && g[idx + 1] === name
      })
      if (!row) {
        groupRows.push({ name, meta, missing: true })
        continue
      }
      const read = (key) => {
        const i = row.indexOf(key)
        return i >= 0 ? row[i + 1] : null
      }
      const pending = Number(read('pending')) || 0
      const pendingBreakdown =
        pending > 0
          ? await redisPendingBreakdown(client, streamKey, name, pending)
          : { total: 0, byType: {} }

      groupRows.push({
        name,
        meta,
        pending,
        lag: read('lag'),
        consumers: read('consumers'),
        lastDeliveredId: read('last-delivered-id'),
        pendingBreakdown,
      })
    } catch (e) {
      groupRows.push({ name, meta, error: String(e) })
    }
  }

  return { streamKey, length, groups: groupRows }
}

async function natsUnackedByType(jsm, streamName, consumerInfo) {
  /** @type {Map<string, number>} */
  const byType = new Map()
  let scanned = 0
  let rangeStart = null
  let rangeEnd = null
  try {
    const streamInfo = await jsm.streams.info(streamName)
    const last = streamInfo.state.last_seq
    const floor = consumerInfo.ack_floor?.stream_seq ?? 0
    rangeStart = floor + 1
    rangeEnd = last
    if (rangeEnd < rangeStart) {
      return { byType: {}, scanned: 0, rangeStart, rangeEnd }
    }
    let start = rangeStart
    const span = rangeEnd - start + 1
    if (span > NATS_MAX_SCAN) {
      start = rangeEnd - NATS_MAX_SCAN + 1
    }
    for (let seq = start; seq <= rangeEnd; seq++) {
      let msg
      try {
        msg = await jsm.streams.getMessage(streamName, { seq })
      } catch {
        continue
      }
      scanned += 1
      let job
      try {
        const raw =
          typeof msg.data === 'string'
            ? msg.data
            : Buffer.from(msg.data).toString('utf8')
        job = JSON.parse(raw)
      } catch {
        byType.set('unparseable', (byType.get('unparseable') ?? 0) + 1)
        continue
      }
      const { key } = classifyNatsJobPayload(job.payload)
      byType.set(key, (byType.get(key) ?? 0) + 1)
    }
  } catch (e) {
    return { error: String(e), byType: {}, scanned, rangeStart, rangeEnd }
  }
  return {
    byType: Object.fromEntries(byType),
    scanned,
    rangeStart,
    rangeEnd,
    truncated: rangeEnd - rangeStart + 1 > NATS_MAX_SCAN,
  }
}

async function natsWorkerActivitySummary(jsm, consumerInfo) {
  const windowMs = cli.windowMin * 60 * 1000
  const now = Date.now()
  const ackPending = Number(consumerInfo?.numAckPending) || 0
  const natsPending = Number(consumerInfo?.numPending) || 0

  try {
    const info = await jsm.streams.info(statusStream)
    const last = info.state.last_seq
    const first = info.state.first_seq
    const scan = Math.min(STATUS_STREAM_SCAN_DEFAULT, last - first + 1)
    const startSeq = Math.max(first, last - scan + 1)

    /** @type {Map<string, object>} */
    const latestByJobId = new Map()
    /** @type {Map<string, number>} */
    const doneCountByJobId = new Map()
    /** @type {Array<object>} */
    const wmEvents = []

    for (let seq = startSeq; seq <= last; seq++) {
      let msg
      try {
        msg = await jsm.streams.getMessage(statusStream, { seq })
      } catch {
        continue
      }
      let record
      try {
        const raw =
          typeof msg.data === 'string'
            ? msg.data
            : Buffer.from(msg.data).toString('utf8')
        record = JSON.parse(raw)
      } catch {
        continue
      }
      if (!record?.jobId) continue
      latestByJobId.set(record.jobId, record)

      const wm = extractWmFromJobPayload(record.payload)
      if (!wm) continue
      if (tenantId && wm.tenantId !== tenantId) continue

      const ts = Number(record.completedAt || record.startedAt || 0)
      if (!ts || now - ts > windowMs) continue

      wmEvents.push({ ...record, ...wm, eventAt: ts })

      if (record.status === 'done') {
        doneCountByJobId.set(
          record.jobId,
          (doneCountByJobId.get(record.jobId) ?? 0) + 1,
        )
      }
    }

    const latestWm = []
    for (const record of latestByJobId.values()) {
      const wm = extractWmFromJobPayload(record.payload)
      if (!wm) continue
      if (tenantId && wm.tenantId !== tenantId) continue
      latestWm.push({ ...record, ...wm })
    }

    const liveNow = latestWm.filter((r) => {
      if (r.status !== 'processing') return false
      const started = Number(r.startedAt) || 0
      return started && now - started < 120_000
    })

    /** @type {Map<string, { done: number, processing: number, failed: number }>} */
    const byStep = new Map()
    for (const ev of wmEvents) {
      const key = wmStepKey(ev.definitionKey, ev.stepId)
      const b = byStep.get(key) ?? { done: 0, processing: 0, failed: 0 }
      if (ev.status === 'done') b.done += 1
      else if (ev.status === 'processing') b.processing += 1
      else if (ev.status === 'failed') b.failed += 1
      byStep.set(key, b)
    }
    const byStepDone = Object.fromEntries(
      [...byStep.entries()]
        .map(([key, b]) => [key, b.done])
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1]),
    )

    const duplicateJobIds = [...doneCountByJobId.entries()]
      .filter(([, n]) => n > 1)
      .map(([jobId, n]) => ({ jobId, completions: n }))

    const recentFeed = [...wmEvents]
      .sort((a, b) => b.eventAt - a.eventAt)
      .slice(0, 20)

    return {
      windowMin: cli.windowMin,
      scannedMessages: scan,
      statusSeqRange: [startSeq, last],
      natsPending,
      ackPending,
      liveNow,
      byStep: Object.fromEntries(byStep),
      byStepDone,
      recentFeed,
      duplicateJobIds,
      wmEventsInWindow: wmEvents.length,
    }
  } catch (e) {
    return { error: String(e) }
  }
}

async function natsSummary(opts = {}) {
  let nc
  try {
    nc = await connect({
      servers: natsUrl,
      timeout: 3000,
      maxReconnectAttempts: 0,
    })
    const jsm = await nc.jetstreamManager()

    const out = { connected: true, streams: [], consumers: [] }

    for (const name of [taskStream, statusStream]) {
      try {
        const info = await jsm.streams.info(name)
        out.streams.push({
          name,
          messages: info.state.messages,
          bytes: info.state.bytes,
          firstSeq: info.state.first_seq,
          lastSeq: info.state.last_seq,
          consumerCount: info.state.consumer_count,
        })
      } catch (e) {
        out.streams.push({ name, error: String(e) })
      }
    }

    try {
      const c = await jsm.consumers.info(taskStream, workerConsumer)
      const unacked = await natsUnackedByType(jsm, taskStream, c)
      out.consumers.push({
        stream: taskStream,
        durable: workerConsumer,
        numPending: c.num_pending,
        numAckPending: c.num_ack_pending,
        numRedelivered: c.num_redelivered,
        numWaiting: c.num_waiting,
        deliveredConsumerSeq: c.delivered.consumer_seq,
        ackFloorConsumerSeq: c.ack_floor.consumer_seq,
        ackFloorStreamSeq: c.ack_floor.stream_seq,
        unacked,
      })
    } catch (e) {
      out.consumers.push({
        stream: taskStream,
        durable: workerConsumer,
        error: String(e),
      })
    }

    if (opts.workerActivity) {
      const consumer = out.consumers.find((c) => !c.error)
      out.workerActivity = await natsWorkerActivitySummary(jsm, consumer)
    }

    return out
  } catch (e) {
    return { connected: false, error: String(e) }
  } finally {
    if (nc) {
      await nc.drain().catch(() => {})
      await nc.close().catch(() => {})
    }
  }
}

async function wmDbWorkSummary() {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    return {
      available: false,
      hint: 'Set DATABASE_URL (dev:queues loads ../knowledge-source/.env.development)',
    }
  }
  try {
    const { PrismaClient } = await import('@repo/database/client')
    const prisma = new PrismaClient()
    const [runningRows, pendingRows, postRunningRows, postPendingRows] =
      await Promise.all([
        prisma.askableWmInstance.groupBy({
          by: ['definitionKey', 'currentStepId'],
          where: { status: 'RUNNING' },
          _count: { _all: true },
        }),
        prisma.askableWmInstance.groupBy({
          by: ['definitionKey'],
          where: { status: 'PENDING' },
          _count: { _all: true },
        }),
        prisma.askableWmInstance.groupBy({
          by: ['definitionKey', 'currentStepId'],
          where: { status: 'RUNNING', ...WM_POST_INGEST_GRAPH_WHERE },
          _count: { _all: true },
        }),
        prisma.askableWmInstance.groupBy({
          by: ['definitionKey'],
          where: { status: 'PENDING', ...WM_POST_INGEST_GRAPH_WHERE },
          _count: { _all: true },
        }),
      ])
    await prisma.$disconnect()
    const mapRows = (rows, withStep) =>
      rows.map((r) => ({
        key: wmStepKey(
          r.definitionKey,
          withStep ? r.currentStepId : null,
        ),
        count: r._count._all,
      }))
    const sum = (rows) => rows.reduce((s, r) => s + r._count._all, 0)
    return {
      available: true,
      running: mapRows(runningRows, true),
      pending: mapRows(pendingRows, false),
      runningTotal: sum(runningRows),
      pendingTotal: sum(pendingRows),
      postIngest: {
        running: mapRows(postRunningRows, true),
        pending: mapRows(postPendingRows, false),
        runningTotal: sum(postRunningRows),
        pendingTotal: sum(postPendingRows),
      },
    }
  } catch (e) {
    return { available: false, error: String(e) }
  }
}

async function wmDbStuckSummary() {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    return {
      available: false,
      hint: 'Set DATABASE_URL for stuck detection',
    }
  }
  try {
    const { PrismaClient } = await import('@repo/database/client')
    const prisma = new PrismaClient()
    const where = { status: 'RUNNING', currentStepId: { not: null } }
    if (tenantId) where.tenantId = tenantId
    const running = await prisma.askableWmInstance.findMany({
      where,
      select: {
        id: true,
        tenantId: true,
        definitionKey: true,
        currentStepId: true,
        updatedAt: true,
      },
    })
    const instances = []
    for (const inst of running) {
      const latest = await prisma.askableWmTransition.findFirst({
        where: { instanceId: inst.id },
        orderBy: { seq: 'desc' },
        select: { seq: true, type: true, stepId: true, createdAt: true },
      })
      if (
        latest?.type === 'STEP_COMPLETED' &&
        latest.stepId === inst.currentStepId
      ) {
        instances.push({ ...inst, latestTransition: latest })
      }
    }
    await prisma.$disconnect()
    return { available: true, count: instances.length, instances }
  } catch (e) {
    return { available: false, error: String(e) }
  }
}

function buildWorkByType(snapshot) {
  const map = new Map()

  if (snapshot.wmDb?.available) {
    for (const { key, count } of snapshot.wmDb.running) {
      bump(map, key, 'wmRunning', count)
    }
    for (const { key, count } of snapshot.wmDb.pending) {
      bump(map, key, 'wmPending', count)
    }
  }

  const dispatchStream = snapshot.redis.streams?.find(
    (s) => s.streamKey === WM_DISPATCH_STREAM,
  )
  if (dispatchStream?.groups) {
    for (const g of dispatchStream.groups) {
      if (!g.pendingBreakdown?.byType) continue
      const field =
        g.name === 'askable-wm-dispatch-agent-runtime'
          ? 'redisBridgePel'
          : g.name === 'askable-wm-dispatch-workers'
            ? 'redisExecutorPel'
            : null
      if (!field) continue
      for (const [key, count] of Object.entries(g.pendingBreakdown.byType)) {
        bump(map, key, field, count)
      }
    }
  }

  const consumer = snapshot.nats.consumers?.find((c) => !c.error)
  if (consumer) {
    const natsPending = Number(consumer.numPending) || 0
    const natsInflight = Number(consumer.numAckPending) || 0
    const breakdown = consumer.unacked?.byType ?? {}
    const breakdownSum = Object.values(breakdown).reduce((s, n) => s + n, 0)
    if (breakdownSum > 0) {
      for (const [key, count] of Object.entries(breakdown)) {
        bump(map, key, 'natsQueued', count)
      }
    }
    if (natsPending + natsInflight > 0 && breakdownSum !== natsPending + natsInflight) {
      bump(
        map,
        'NATS (unclassified backlog)',
        'natsQueued',
        Math.max(0, natsPending + natsInflight - breakdownSum),
      )
    }
  }

  return rowsFromMap(map)
}

function padCell(str, width) {
  const s = String(str)
  if (s.length >= width) return s.slice(0, width - 1) + '…'
  return s + ' '.repeat(width - s.length)
}

const JOB_TABLE_COL = { type: 42, run: 5, pend: 5 }
const QUEUE_TABLE_COL = { type: 42, nats: 6, fly: 5, rBrg: 6, rExe: 6 }

function buildQueueByType(snapshot) {
  return buildWorkByType(snapshot).map((r) => ({
    key: r.key,
    natsQueued: r.natsQueued,
    natsInflight: r.natsInflight,
    redisBridgePel: r.redisBridgePel,
    redisExecutorPel: r.redisExecutorPel,
  }))
}

function buildJobByType(snapshot) {
  return buildWorkByType(snapshot).map((r) => ({
    key: r.key,
    wmRunning: r.wmRunning,
    wmPending: r.wmPending,
  }))
}

function queueMetrics(snapshot) {
  const consumer = snapshot.nats?.consumers?.find((c) => !c.error)
  const pending = Number(consumer?.numPending) || 0
  const ackPending = Number(consumer?.numAckPending) || 0
  const dispatch = snapshot.redis?.streams?.find(
    (s) => s.streamKey === WM_DISPATCH_STREAM,
  )
  const bridge = dispatch?.groups?.find(
    (g) => g.name === 'askable-wm-dispatch-agent-runtime',
  )
  const executor = dispatch?.groups?.find(
    (g) => g.name === 'askable-wm-dispatch-workers',
  )
  return {
    workerBacklog: pending + ackPending,
    natsPending: pending,
    natsAckPending: ackPending,
    bridgePel: Number(bridge?.pending) || 0,
    bridgeLag: Number(bridge?.lag) || 0,
    executorPel: Number(executor?.pending) || 0,
  }
}

function sumWorkRows(rows, natsInflightTotal = 0) {
  return rows.reduce(
    (acc, r) => {
      acc.wmRunning += r.wmRunning
      acc.wmPending += r.wmPending
      acc.natsQueued += r.natsQueued
      acc.natsInflight += r.natsInflight
      acc.redisBridgePel += r.redisBridgePel
      acc.redisExecutorPel += r.redisExecutorPel
      return acc
    },
    {
      wmRunning: 0,
      wmPending: 0,
      natsQueued: 0,
      natsInflight: natsInflightTotal,
      redisBridgePel: 0,
      redisExecutorPel: 0,
    },
  )
}

function renderJobTableBody(lines, displayRows, totals, { maxRows = 24 } = {}) {
  const col = JOB_TABLE_COL
  for (const r of displayRows.slice(0, maxRows)) {
    const color = r.wmRunning + r.wmPending > 0 ? YELLOW : GREEN
    lines.push(
      `  ${color}●${RESET} ${padCell(r.key, col.type)} ${padCell(r.wmRunning || '·', col.run)} ${padCell(r.wmPending || '·', col.pend)}`,
    )
  }
  if (displayRows.length > maxRows) {
    lines.push(`  ${DIM}… +${displayRows.length - maxRows} more row(s)${RESET}`)
  }
  lines.push(
    `  ${BOLD}Σ${RESET} ${padCell('totals', col.type)} ${padCell(totals.wmRunning, col.run)} ${padCell(totals.wmPending, col.pend)}`,
  )
}

function renderQueueTableBody(lines, displayRows, totals, { maxRows = 24 } = {}) {
  const col = QUEUE_TABLE_COL
  for (const r of displayRows.slice(0, maxRows)) {
    const busy =
      r.natsQueued + r.natsInflight + r.redisBridgePel + r.redisExecutorPel
    const color = busy > 20 ? RED : busy > 0 ? YELLOW : GREEN
    lines.push(
      `  ${color}●${RESET} ${padCell(r.key, col.type)} ${padCell(r.natsQueued || '·', col.nats)} ${padCell(r.natsInflight || '·', col.fly)} ${padCell(r.redisBridgePel || '·', col.rBrg)} ${padCell(r.redisExecutorPel || '·', col.rExe)}`,
    )
  }
  if (displayRows.length > maxRows) {
    lines.push(`  ${DIM}… +${displayRows.length - maxRows} more row(s)${RESET}`)
  }
  lines.push(
    `  ${BOLD}Σ${RESET} ${padCell('totals', col.type)} ${padCell(totals.natsQueued, col.nats)} ${padCell(totals.natsInflight, col.fly)} ${padCell(totals.redisBridgePel, col.rBrg)} ${padCell(totals.redisExecutorPel, col.rExe)}`,
  )
}

function renderStuckInstances(lines, stuck) {
  if (!stuck?.available) {
    lines.push(
      `  ${DIM}${stuck?.hint ?? stuck?.error ?? 'Stuck detection unavailable'}${RESET}`,
    )
    return
  }
  if (stuck.count === 0) {
    lines.push(
      `  ${GREEN}●${RESET} No RUNNING instances whose latest transition is STEP_COMPLETED for currentStepId`,
    )
    return
  }
  lines.push(
    `  ${YELLOW}●${RESET} ${stuck.count} stuck instance(s) — worker likely acked NATS; WM did not advance`,
  )
  for (const inst of stuck.instances.slice(0, 20)) {
    const t = inst.latestTransition
    const age = Math.round((Date.now() - t.createdAt.getTime()) / 60000)
    lines.push(
      `    ${inst.definitionKey} · ${inst.currentStepId}  id=${inst.id}  completed ${age}m ago`,
    )
  }
  if (stuck.count > 20) {
    lines.push(`  ${DIM}… +${stuck.count - 20} more${RESET}`)
  }
  lines.push(
    `  ${DIM}Hint: republish-stuck-dispatch (workflow-manager) or inspect WM tick / completion errors${RESET}`,
  )
}

function renderPostIngestJobSlice(snapshot, jobRows) {
  const lines = []
  const postRows = jobRows.filter(isPostIngestWorkRow)
  const active = postRows.filter((r) => r.wmRunning + r.wmPending > 0)
  const totals = active.reduce(
    (acc, r) => {
      acc.wmRunning += r.wmRunning
      acc.wmPending += r.wmPending
      return acc
    },
    { wmRunning: 0, wmPending: 0 },
  )

  lines.push(
    `${BOLD}Post-ingest & graph${RESET}  ${DIM}(job status slice)${RESET}`,
  )
  if (snapshot.wmDb?.available && snapshot.wmDb.postIngest) {
    const pi = snapshot.wmDb.postIngest
    lines.push(
      `  ${DIM}WM DB: ${fmtNum(pi.runningTotal)} RUNNING, ${fmtNum(pi.pendingTotal)} PENDING${RESET}`,
    )
  }
  const col = JOB_TABLE_COL
  lines.push(
    `  ${DIM}${padCell('workflow · step', col.type)} ${padCell('RUN', col.run)} ${padCell('PEND', col.pend)}${RESET}`,
  )
  if (active.length === 0) {
    lines.push(`  ${GREEN}●${RESET} No RUNNING/PENDING post-ingest or graph instances`)
    return lines
  }
  renderJobTableBody(lines, active, totals, { maxRows: 16 })
  return lines
}

function renderHeader(snapshot, title) {
  const lines = []
  lines.push('')
  const cmdLabel = cli.stuckOnly ? 'stuck' : command
  lines.push(`${BOLD}${title}${RESET}  ${DIM}${snapshot.at}${RESET}`)
  lines.push(
    `${DIM}command=${cmdLabel}  Redis ${redisUrl.replace(/:[^:@/]+@/, ':***@')}  NATS ${natsUrl}${RESET}`,
  )
  lines.push('')
  return lines
}

function renderSummary(snapshot, opts = {}) {
  const lines =
    opts.includeHeader === false ? [] : renderHeader(snapshot, 'Runtime summary')
  const q = queueMetrics(snapshot)
  const stuckN = snapshot.stuck?.available ? snapshot.stuck.count : '—'
  const wmRun = snapshot.wmDb?.available ? snapshot.wmDb.runningTotal : '—'
  const piRun = snapshot.wmDb?.available
    ? snapshot.wmDb.postIngest?.runningTotal
    : '—'

  const workerColor = severity(q.workerBacklog, 0)
  const stubColor = severity(q.executorPel, 0)
  const stuckColor =
    typeof stuckN === 'number' && stuckN > 0 ? YELLOW : GREEN

  lines.push(`${BOLD}Queue status${RESET}  ${DIM}(agent-runtime transports)${RESET}`)
  lines.push(
    `  ${workerColor}●${RESET} worker_backlog (NATS pending+ack_pending)=${fmtNum(q.workerBacklog)}  pending=${fmtNum(q.natsPending)}  ack_pending=${fmtNum(q.natsAckPending)}`,
  )
  lines.push(
    `  ${severity(q.bridgePel, q.bridgeLag)}●${RESET} bridge PEL=${fmtNum(q.bridgePel)} lag=${fmtNum(q.bridgeLag)}  ${stubColor}●${RESET} executor stub PEL=${fmtNum(q.executorPel)} ${DIM}(not workers)${RESET}`,
  )
  lines.push('')
  lines.push(`${BOLD}Job status${RESET}  ${DIM}(WM orchestrator)${RESET}`)
  lines.push(
    `  ${DIM}●${RESET} RUNNING instances=${fmtNum(wmRun)}  post-ingest/graph RUNNING=${fmtNum(piRun)}`,
  )
  lines.push(
    `  ${stuckColor}●${RESET} stuck RUNNING (STEP_COMPLETED on current step)=${fmtNum(stuckN)}`,
  )
  const act = snapshot.nats?.workerActivity
  if (act && !act.error) {
    const top = Object.entries(act.byStepDone ?? {}).slice(0, 4)
    if (top.length) {
      lines.push(
        `  ${DIM}●${RESET} workers (${cli.windowMin}m done): ${top.map(([k, n]) => `${k.split(' · ').pop()}×${n}`).join(', ')}`,
      )
    }
  }
  lines.push(
    `  ${DIM}Use: dev:workers:activity | dev:queues:status | dev:jobs:status | dev:jobs:stuck${RESET}`,
  )
  if (opts.includeFooter !== false) appendWatchFooter(lines)
  return lines.join('\n')
}

function renderRedisStreams(snapshot) {
  const lines = []
  if (snapshot.redis.error) {
    lines.push(`${RED}Redis${RESET}  ${snapshot.redis.error}`)
    return lines
  }
  lines.push(`${BOLD}Redis WM streams${RESET}`)
  for (const stream of snapshot.redis.streams) {
    if (stream.error) {
      lines.push(`  ${RED}✗${RESET} ${stream.streamKey}  ${stream.error}`)
      continue
    }
    lines.push(
      `  ${stream.streamKey}  ${BOLD}XLEN=${fmtNum(stream.length)}${RESET}`,
    )
    for (const g of stream.groups) {
      if (g.missing) {
        const label = g.meta?.short ? ` — ${g.meta.short}` : ''
        lines.push(`    ${DIM}${g.name}${label}${RESET}  (group not created)`)
        continue
      }
      if (g.error) {
        lines.push(`    ${RED}${g.name}${RESET}  ${g.error}`)
        continue
      }
      const color = severity(g.pending, g.lag)
      const label = g.meta?.short ? ` ${CYAN}[${g.meta.short}]${RESET}` : ''
      lines.push(
        `    ${color}●${RESET} ${g.name}${label}  pending=${fmtNum(g.pending)}  lag=${fmtNum(g.lag)}  consumers=${fmtNum(g.consumers)}`,
      )
      if (g.meta?.detail) {
        lines.push(`      ${DIM}${g.meta.detail}${RESET}`)
      }
      if (g.pending > 0 && g.pendingBreakdown?.byType) {
        const parts = Object.entries(g.pendingBreakdown.byType)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([k, n]) => `${k}×${n}`)
        if (parts.length) {
          lines.push(`      ${DIM}PEL by step: ${parts.join(', ')}${RESET}`)
        }
      }
    }
  }
  lines.push('')
  return lines
}

function renderNatsSection(snapshot) {
  const lines = []
  if (!snapshot.nats.connected) {
    lines.push(`${RED}NATS${RESET}  ${snapshot.nats.error ?? 'not connected'}`)
    return lines
  }
  lines.push(`${BOLD}NATS JetStream${RESET}  ${CYAN}[agent-runtime workers]${RESET}`)
  for (const s of snapshot.nats.streams) {
    if (s.error) {
      lines.push(`  ${RED}✗${RESET} ${s.name}  ${s.error}`)
      continue
    }
    if (s.name === taskStream) {
      lines.push(
        `  ${DIM}●${RESET} ${s.name}  retained_messages=${fmtNum(s.messages)} ${DIM}(history, not backlog)${RESET}  seq=${fmtNum(s.firstSeq)}..${fmtNum(s.lastSeq)}`,
      )
    } else {
      lines.push(
        `  ${DIM}●${RESET} ${s.name}  messages=${fmtNum(s.messages)}  seq=${fmtNum(s.firstSeq)}..${fmtNum(s.lastSeq)}`,
      )
    }
  }
  for (const c of snapshot.nats.consumers) {
    if (c.error) {
      lines.push(`  ${RED}✗${RESET} consumer ${c.durable}  ${c.error}`)
      continue
    }
    const backlog = (c.numPending ?? 0) + (c.numAckPending ?? 0)
    const color = severity(backlog, 0)
    lines.push(
      `  ${color}●${RESET} consumer ${c.durable}  pending=${fmtNum(c.numPending)}  ack_pending=${fmtNum(c.numAckPending)}  redelivered=${fmtNum(c.numRedelivered)}`,
    )
    lines.push(
      `      ${DIM}stream_ack_floor=${fmtNum(c.ackFloorStreamSeq)} — worker_backlog=pending+ack_pending${RESET}`,
    )
  }
  lines.push('')
  return lines
}

function renderQueueStatus(snapshot, opts = {}) {
  const lines =
    opts.includeHeader === false ? [] : renderHeader(snapshot, 'Queue status')
  const q = queueMetrics(snapshot)
  const color = severity(q.workerBacklog, 0)
  lines.push(
    `  ${color}●${RESET} ${BOLD}worker_backlog${RESET}=${fmtNum(q.workerBacklog)} ${DIM}(NATS jobs waiting or in-flight on agent-runtime)${RESET}`,
  )
  lines.push('')

  lines.push(...renderNatsSection(snapshot))

  const queueRows = buildQueueByType(snapshot)
  const consumer = snapshot.nats.consumers?.find((c) => !c.error)
  const natsInflightTotal = Number(consumer?.numAckPending) || 0
  const totals = queueRows.reduce(
    (acc, r) => {
      acc.natsQueued += r.natsQueued
      acc.natsInflight += r.natsInflight
      acc.redisBridgePel += r.redisBridgePel
      acc.redisExecutorPel += r.redisExecutorPel
      return acc
    },
    {
      natsQueued: 0,
      natsInflight: natsInflightTotal,
      redisBridgePel: 0,
      redisExecutorPel: 0,
    },
  )
  const displayRows = queueRows.filter(
    (r) =>
      r.natsQueued + r.natsInflight + r.redisBridgePel + r.redisExecutorPel > 0,
  )

  lines.push(`${BOLD}Queue depth by step${RESET}`)
  const col = QUEUE_TABLE_COL
  lines.push(
    `  ${DIM}${padCell('workflow · step', col.type)} ${padCell('NATS', col.nats)} ${padCell('IN-F', col.fly)} ${padCell('R-brg', col.rBrg)} ${padCell('R-exe', col.rExe)}${RESET}`,
  )
  lines.push(
    `  ${DIM}${padCell('(transport)', col.type)} ${padCell('queue', col.nats)} ${padCell('live', col.fly)} ${padCell('bridge PEL', col.rBrg)} ${padCell('stub PEL', col.rExe)}${RESET}`,
  )
  if (displayRows.length === 0) {
    lines.push(`  ${GREEN}●${RESET} No step-level Redis/NATS queue depth`)
  } else {
    renderQueueTableBody(lines, displayRows, totals)
  }
  if (consumer?.unacked?.truncated) {
    lines.push(
      `  ${DIM}NATS scan: last ${NATS_MAX_SCAN} msgs seq ${consumer.unacked.rangeStart}..${consumer.unacked.rangeEnd}${RESET}`,
    )
  }
  lines.push('')
  lines.push(...renderRedisStreams(snapshot))
  if (opts.includeHelp !== false) appendQueueHelp(lines)
  if (opts.includeFooter !== false) appendWatchFooter(lines)
  return lines.join('\n')
}

function renderJobStatus(snapshot, opts = {}) {
  const lines =
    opts.includeHeader === false ? [] : renderHeader(snapshot, 'Job status')
  const filter = { ingest: cli.ingest, post: cli.post }

  if (cli.stuckOnly) {
    lines.push(`${BOLD}Stuck WM instances${RESET}`)
    renderStuckInstances(lines, snapshot.stuck)
    if (opts.includeHelp !== false) appendJobHelp(lines)
    if (opts.includeFooter !== false) appendWatchFooter(lines)
    return lines.join('\n')
  }

  const jobRows = buildJobByType(snapshot).filter((r) =>
    jobRowMatchesFilter(r, filter),
  )
  const displayRows = jobRows.filter((r) => r.wmRunning + r.wmPending > 0)
  const totals = displayRows.reduce(
    (acc, r) => {
      acc.wmRunning += r.wmRunning
      acc.wmPending += r.wmPending
      return acc
    },
    { wmRunning: 0, wmPending: 0 },
  )

  if (!snapshot.wmDb?.available) {
    lines.push(
      `  ${DIM}${snapshot.wmDb?.hint ?? snapshot.wmDb?.error ?? 'WM DB unavailable'}${RESET}`,
    )
  } else {
    const label = cli.ingest
      ? ' (ingest slice)'
      : cli.post
        ? ' (post-ingest/graph slice)'
        : ''
    lines.push(
      `  ${DIM}WM DB${label}: ${fmtNum(snapshot.wmDb.runningTotal)} RUNNING, ${fmtNum(snapshot.wmDb.pendingTotal)} PENDING${RESET}`,
    )
  }

  lines.push(`${BOLD}Progression by workflow · step${RESET}`)
  lines.push(
    `  ${DIM}${padCell('workflow · step', JOB_TABLE_COL.type)} ${padCell('RUN', JOB_TABLE_COL.run)} ${padCell('PEND', JOB_TABLE_COL.pend)}${RESET}`,
  )
  lines.push(
    `  ${DIM}${padCell('(WM instance)', JOB_TABLE_COL.type)} ${padCell('orchestrator', JOB_TABLE_COL.run)} ${padCell('not started', JOB_TABLE_COL.pend)}${RESET}`,
  )
  if (displayRows.length === 0) {
    lines.push(`  ${GREEN}●${RESET} No RUNNING/PENDING instances in this filter`)
  } else {
    renderJobTableBody(lines, displayRows, totals)
  }

  if (!cli.ingest && !cli.post) {
    lines.push('')
    lines.push(...renderPostIngestJobSlice(snapshot, buildJobByType(snapshot)))
  }

  lines.push('')
  lines.push(`${BOLD}Stuck (orchestrator vs worker)${RESET}`)
  renderStuckInstances(lines, snapshot.stuck)

  if (opts.includeHelp !== false) appendJobHelp(lines)
  if (opts.includeFooter !== false) appendWatchFooter(lines)
  return lines.join('\n')
}

function renderAll(snapshot) {
  const sectionOpts = {
    includeHeader: false,
    includeFooter: false,
    includeHelp: false,
  }
  const lines = renderHeader(snapshot, 'Runtime status (all)')
  lines.push(...renderSummary(snapshot, sectionOpts).split('\n').filter(Boolean))
  lines.push('')
  lines.push(...renderQueueStatus(snapshot, sectionOpts).split('\n').filter(Boolean))
  lines.push('')
  lines.push(...renderJobStatus(snapshot, sectionOpts).split('\n').filter(Boolean))
  lines.push('')
  lines.push(
    ...renderWorkersActivity(snapshot, {
      includeHeader: false,
      includeFooter: false,
    })
      .split('\n')
      .filter(Boolean),
  )
  appendQueueHelp(lines)
  appendJobHelp(lines)
  appendWorkersHelp(lines)
  appendWatchFooter(lines)
  return lines.join('\n')
}

function appendQueueHelp(lines) {
  lines.push(`${BOLD}Queue status${RESET}`)
  lines.push(
    `  ${DIM}• worker_backlog = NATS pending + ack_pending (live agent-runtime workload).${RESET}`,
  )
  lines.push(
    `  ${DIM}• R-brg = bridge group PEL; R-exe = dev executor stub (not workers).${RESET}`,
  )
}

function appendJobHelp(lines) {
  lines.push(`${BOLD}Job status${RESET}`)
  lines.push(
    `  ${DIM}• RUN/PEND = AskableWmInstance orchestrator (can disagree with workers after NATS ack).${RESET}`,
  )
  lines.push(
    `  ${DIM}• For what workers actually ran: npm run dev:workers:activity -w agent-runtime${RESET}`,
  )
  lines.push(
    `  ${DIM}• Stuck = latest transition STEP_COMPLETED for currentStepId but still RUNNING.${RESET}`,
  )
}

function workerActivityMatchesFilter(wm) {
  if (cli.ingest && cli.post) {
    return (
      isIngestDefinitionKey(wm.definitionKey) ||
      isPostIngestOrGraphDefinitionKey(wm.definitionKey)
    )
  }
  if (cli.ingest) return isIngestDefinitionKey(wm.definitionKey)
  if (cli.post) return isPostIngestOrGraphDefinitionKey(wm.definitionKey)
  return true
}

function renderWorkersActivity(snapshot, opts = {}) {
  const lines =
    opts.includeHeader === false ? [] : renderHeader(snapshot, 'Worker activity')
  const act = snapshot.nats?.workerActivity
  const consumer = snapshot.nats?.consumers?.find((c) => !c.error)

  lines.push(
    `${BOLD}What agent-runtime workers are doing${RESET}  ${DIM}(from ${statusStream}, last ${cli.windowMin}m)${RESET}`,
  )
  lines.push(
    `  ${DIM}Not WM DB — ephemeral JetStream status after each wm_step_dispatch (processing → done).${RESET}`,
  )

  if (!snapshot.nats?.connected) {
    lines.push(`  ${RED}NATS not connected${RESET}  ${snapshot.nats?.error ?? ''}`)
    if (opts.includeFooter !== false) appendWatchFooter(lines)
    return lines.join('\n')
  }

  if (act?.error) {
    lines.push(`  ${RED}✗${RESET} ${act.error}`)
    if (opts.includeFooter !== false) appendWatchFooter(lines)
    return lines.join('\n')
  }

  const backlog =
    (Number(consumer?.numPending) || 0) + (Number(consumer?.numAckPending) || 0)
  lines.push(
    `  ${DIM}NATS queue now: pending=${fmtNum(act.natsPending)} ack_pending=${fmtNum(act.ackPending)} worker_backlog=${fmtNum(backlog)}${RESET}`,
  )
  if (backlog === 0 && act.wmEventsInWindow > 0) {
    lines.push(
      `  ${YELLOW}●${RESET} Queue empty but ${act.wmEventsInWindow} wm_step status event(s) in window — workers are finishing ${DIM}old${RESET} backlog (see queueLatencyMs in logs)`,
    )
  }

  const live = (act.liveNow ?? []).filter((r) =>
    workerActivityMatchesFilter(r),
  )
  if (live.length > 0) {
    lines.push(`  ${YELLOW}●${RESET} ${live.length} job(s) processing now:`)
    for (const r of live.slice(0, 8)) {
      lines.push(
        `    ${r.definitionKey} · ${r.stepId}  jobId=${r.jobId}  worker=${r.workerId ?? '?'}`,
      )
    }
  } else if (act.ackPending > 0) {
    lines.push(
      `  ${YELLOW}●${RESET} ack_pending=${act.ackPending} — worker has message(s); status stream may lag`,
    )
  } else {
    lines.push(`  ${GREEN}●${RESET} No wm_step_dispatch processing in the last ~2m`)
  }

  lines.push('')
  lines.push(`${BOLD}Completed wm_step_dispatch in window${RESET}  ${DIM}(worker throughput)${RESET}`)
  const doneEntries = Object.entries(act.byStepDone ?? {}).filter(([key]) => {
    const i = key.lastIndexOf(' · ')
    const def = i >= 0 ? key.slice(0, i) : key
    if (cli.ingest && cli.post) {
      return isIngestDefinitionKey(def) || isPostIngestOrGraphDefinitionKey(def)
    }
    if (cli.ingest) return isIngestDefinitionKey(def)
    if (cli.post) return isPostIngestOrGraphDefinitionKey(def)
    return true
  })
  if (doneEntries.length === 0) {
    lines.push(`  ${DIM}·${RESET} None in last ${cli.windowMin}m (widen: --window 60)`)
  } else {
    for (const [key, n] of doneEntries.slice(0, 16)) {
      lines.push(`  ● ${key}  ${BOLD}${n}${RESET} completed`)
    }
    if (doneEntries.length > 16) {
      lines.push(`  ${DIM}… +${doneEntries.length - 16} more step type(s)${RESET}`)
    }
  }

  if (act.duplicateJobIds?.length > 0) {
    lines.push('')
    lines.push(
      `${YELLOW}${BOLD}Duplicate completions${RESET}  ${DIM}(same jobId done more than once — redelivery)${RESET}`,
    )
    for (const d of act.duplicateJobIds.slice(0, 8)) {
      lines.push(`  ● ${d.jobId}  ×${d.completions}`)
    }
  }

  lines.push('')
  lines.push(`${BOLD}Recent worker events${RESET}  ${DIM}(newest first)${RESET}`)
  const feed = (act.recentFeed ?? []).filter((r) => workerActivityMatchesFilter(r))
  if (feed.length === 0) {
    lines.push(`  ${DIM}·${RESET} No wm_step events in window`)
  } else {
    for (const r of feed.slice(0, 15)) {
      const ageMin = Math.round((Date.now() - r.eventAt) / 60_000)
      const proc = r.processingLatencyMs
        ? `${Math.round(r.processingLatencyMs / 1000)}s`
        : '—'
      const ql = r.queueLatencyMs
        ? `${Math.round(r.queueLatencyMs / 60_000)}m queue`
        : ''
      lines.push(
        `  ${r.status === 'done' ? GREEN : r.status === 'failed' ? RED : YELLOW}●${RESET} ${padCell(`${r.definitionKey} · ${r.stepId}`, 36)} ${padCell(r.status, 8)} ${ageMin}m ago  ${proc}  ${r.workerId ?? ''} ${ql}`,
      )
    }
  }

  lines.push('')
  lines.push(
    `  ${DIM}Scanned ${act.scannedMessages} status msgs (seq ${act.statusSeqRange?.[0]}..${act.statusSeqRange?.[1]})${RESET}`,
  )
  appendWorkersHelp(lines)
  if (opts.includeFooter !== false) appendWatchFooter(lines)
  return lines.join('\n')
}

function appendWorkersHelp(lines) {
  lines.push(`${BOLD}Worker activity${RESET}`)
  lines.push(
    `  ${DIM}• Matches worker logs: recv → wm_step_dispatch start → wm-knowledge ok → done settle=ack.${RESET}`,
  )
  lines.push(
    `  ${DIM}• job status (WM DB) can show RUNNING while workers already completed the NATS job.${RESET}`,
  )
}

function appendWatchFooter(lines) {
  if (!once) {
    lines.push('')
    lines.push(
      `${DIM}Refresh every ${intervalSec}s — Ctrl+C to exit${RESET}`,
    )
  }
  lines.push('')
}

function render(snapshot) {
  switch (command) {
    case 'summary':
      return renderSummary(snapshot)
    case 'queues':
      return renderQueueStatus(snapshot)
    case 'jobs':
      return renderJobStatus(snapshot)
    case 'workers':
      return renderWorkersActivity(snapshot)
    default:
      return renderAll(snapshot)
  }
}

async function collect() {
  const needRedis = command === 'all' || command === 'summary' || command === 'queues'
  const needNats = needRedis || command === 'workers'
  const needWorkerActivity =
    command === 'all' ||
    command === 'summary' ||
    command === 'workers'
  const needWm =
    command === 'all' || command === 'summary' || command === 'jobs'
  const needStuck =
    command === 'all' || command === 'summary' || command === 'jobs'

  const snapshot = {
    at: new Date().toLocaleString(),
    redis: { streams: [] },
    nats: needNats
      ? await natsSummary({ workerActivity: needWorkerActivity })
      : { connected: false, skipped: true },
    wmDb: needWm ? await wmDbWorkSummary() : null,
    stuck: needStuck ? await wmDbStuckSummary() : null,
  }

  if (!needRedis) return snapshot

  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
    lazyConnect: true,
  })

  try {
    await redis.connect()
    snapshot.redis.streams = [
      await redisStreamSummary(redis, WM_DISPATCH_STREAM, DISPATCH_GROUPS),
      await redisStreamSummary(redis, WM_COMPLETION_STREAM, COMPLETION_GROUPS),
    ]
  } catch (e) {
    const msg = String(e)
    snapshot.redis.error = msg.includes('NOAUTH')
      ? `${msg} — set WORKFLOW_MANAGER_REDIS_URL (with password)`
      : msg
  } finally {
    try {
      redis.disconnect()
    } catch {
      /* ignore */
    }
  }

  return snapshot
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
    const snapshot = await collect()
    if (!once && process.stdout.isTTY) {
      process.stdout.write('\x1b[2J\x1b[H')
    }
    process.stdout.write(render(snapshot))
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
