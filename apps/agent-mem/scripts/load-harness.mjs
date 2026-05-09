#!/usr/bin/env node
/**
 * Minimal HTTP load harness for AgentMem debug performance checks.
 *
 * Env (required):
 * - AGENT_MEM_BASE_URL (e.g. http://127.0.0.1:3010)
 * - AGENT_MEM_API_TOKEN
 * - AGENT_MEM_TENANT_ID
 *
 * Env (optional):
 * - AGENT_MEM_LOAD_USERS=100
 * - AGENT_MEM_LOAD_CONCURRENCY=8
 * - AGENT_MEM_LOAD_QUERY_EVERY=5
 * - AGENT_MEM_LOAD_SWEEP_EVERY=25
 * - AGENT_MEM_LOAD_DELETE_EVERY=0 (disabled when 0)
 * - AGENT_MEM_LOAD_PRESET=smoke|standard|soak
 * - AGENT_MEM_LOAD_SLO_P95_MS=800
 * - AGENT_MEM_LOAD_SLO_P99_MS=1500
 * - AGENT_MEM_LOAD_SLO_ERROR_RATE=0.02
 * - AGENT_MEM_LOAD_ARTIFACT_PATH=./load-baseline.json
 */

import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

function getEnv(name, fallback = '') {
  return process.env[name]?.trim() || fallback;
}

function mustEnv(name) {
  const v = getEnv(name);
  if (!v) throw new Error(`Missing required env: ${name}`);
  return v;
}

function asInt(v, dflt) {
  const n = Number.parseInt(String(v), 10);
  return Number.isFinite(n) && n > 0 ? n : dflt;
}

const baseUrl = mustEnv('AGENT_MEM_BASE_URL').replace(/\/$/, '');
const token = mustEnv('AGENT_MEM_API_TOKEN');
const tenantId = mustEnv('AGENT_MEM_TENANT_ID');
const preset = getEnv('AGENT_MEM_LOAD_PRESET', 'standard').toLowerCase();
const presetDefaults = {
  smoke: { users: 20, concurrency: 4, queryEvery: 4, sweepEvery: 15 },
  standard: { users: 100, concurrency: 8, queryEvery: 5, sweepEvery: 25 },
  soak: { users: 500, concurrency: 20, queryEvery: 5, sweepEvery: 30 },
}[preset] ?? { users: 100, concurrency: 8, queryEvery: 5, sweepEvery: 25 };

const totalUsers = asInt(getEnv('AGENT_MEM_LOAD_USERS', String(presetDefaults.users)), presetDefaults.users);
const concurrency = asInt(getEnv('AGENT_MEM_LOAD_CONCURRENCY', String(presetDefaults.concurrency)), presetDefaults.concurrency);
const queryEvery = asInt(getEnv('AGENT_MEM_LOAD_QUERY_EVERY', String(presetDefaults.queryEvery)), presetDefaults.queryEvery);
const sweepEvery = asInt(getEnv('AGENT_MEM_LOAD_SWEEP_EVERY', String(presetDefaults.sweepEvery)), presetDefaults.sweepEvery);
const deleteEvery = Math.max(0, Number.parseInt(getEnv('AGENT_MEM_LOAD_DELETE_EVERY', '0'), 10) || 0);
const sloP95Ms = asInt(getEnv('AGENT_MEM_LOAD_SLO_P95_MS', '800'), 800);
const sloP99Ms = asInt(getEnv('AGENT_MEM_LOAD_SLO_P99_MS', '1500'), 1500);
const sloErrorRate = Number.parseFloat(getEnv('AGENT_MEM_LOAD_SLO_ERROR_RATE', '0.02')) || 0.02;
const artifactPath = getEnv('AGENT_MEM_LOAD_ARTIFACT_PATH', '');
const spaceName = 'session:short-term';

const headers = {
  Authorization: `Bearer ${token}`,
  'X-Tenant-Id': tenantId,
  'Content-Type': 'application/json',
};

const stats = {
  ok: 0,
  fail: 0,
  durationsMs: [],
};

async function call(path, method, payload) {
  const started = Date.now();
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const elapsed = Date.now() - started;
  stats.durationsMs.push(elapsed);
  if (res.ok) {
    stats.ok += 1;
    return res;
  }
  stats.fail += 1;
  const body = await res.text();
  throw new Error(`${method} ${path} -> ${res.status}: ${body.slice(0, 280)}`);
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

function evalSlo({ p95, p99, fail, total }) {
  const errorRate = total <= 0 ? 1 : fail / total;
  return {
    p95: { actual: p95, threshold: sloP95Ms, pass: p95 <= sloP95Ms },
    p99: { actual: p99, threshold: sloP99Ms, pass: p99 <= sloP99Ms },
    errorRate: { actual: errorRate, threshold: sloErrorRate, pass: errorRate <= sloErrorRate },
  };
}

async function runOne(i) {
  const userId = `load-user-${String(i).padStart(4, '0')}`;
  const text = `AgentMem load harness fact ${randomUUID()}`;
  const addRes = await call('/api/mem/add', 'POST', {
    userId,
    spaceName,
    nodeType: 'fact',
    content: { text },
  });
  const node = await addRes.json();
  if (i % queryEvery === 0) {
    await call('/api/mem/query', 'POST', {
      mode: 'keyed',
      userId,
      spaceName,
      query: 'load harness',
      limit: 3,
    });
  }
  if (i % sweepEvery === 0) {
    await call('/api/mem/sweep/recency-decay', 'POST', {
      userId,
      nodesBudget: 25,
      incremental: false,
    });
  }
  if (deleteEvery > 0 && i % deleteEvery === 0) {
    await call(`/api/mem/user/${encodeURIComponent(userId)}`, 'DELETE');
  }
  return node.id;
}

async function worker(startIdx, step) {
  for (let i = startIdx; i < totalUsers; i += step) {
    await runOne(i);
  }
}

async function main() {
  console.log(`Starting load harness: preset=${preset}, users=${totalUsers}, concurrency=${concurrency}`);
  const started = Date.now();
  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i, concurrency)));
  const totalMs = Date.now() - started;
  const sorted = [...stats.durationsMs].sort((a, b) => a - b);
  const p50 = percentile(sorted, 50);
  const p95 = percentile(sorted, 95);
  const p99 = percentile(sorted, 99);

  const requests = sorted.length;
  const slo = evalSlo({ p95, p99, fail: stats.fail, total: requests });
  const passed = slo.p95.pass && slo.p99.pass && slo.errorRate.pass;
  const report = {
    preset,
    totalMs,
    requests,
    ok: stats.ok,
    fail: stats.fail,
    errorRate: requests === 0 ? 0 : stats.fail / requests,
    p50_ms: p50,
    p95_ms: p95,
    p99_ms: p99,
    slo,
    passed,
    generatedAt: new Date().toISOString(),
  };

  console.log(JSON.stringify(report, null, 2));
  if (artifactPath) {
    await writeFile(artifactPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`Wrote load artifact: ${artifactPath}`);
  }
  if (!passed) {
    process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error('[agent-mem load harness] failed:', err);
  process.exitCode = 1;
});

