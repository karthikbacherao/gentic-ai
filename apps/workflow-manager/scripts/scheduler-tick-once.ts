/**
 * **W19** — Run one scheduler tick: optional **interrupt** then **`POST /api/v1/instances`** per job with a stable
 * **`Idempotency-Key`** (hourly or daily UTC bucket + **`scheduleKey`**).
 *
 * Env:
 * - **`WORKFLOW_MANAGER_SCHEDULER_WM_BASE_URL`** — WM base (default **`http://127.0.0.1:3020`**)
 * - **`WORKFLOW_MANAGER_API_TOKEN`** — Bearer when WM mutating auth is on
 * - **`WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON`** — JSON array of jobs (required to do work; if empty/missing, exits 0)
 * - **`WORKFLOW_MANAGER_SCHEDULER_IDEMPOTENCY_GRANULARITY`** — **`hour`** \| **`day`** (default **`hour`**)
 * - **`WORKFLOW_MANAGER_SCHEDULER_NOW_ISO`** — optional fixed clock for tests (**ISO 8601**)
 * - **`WORKFLOW_MANAGER_SCHEDULER_X_WM_SYSTEM_REGISTRATION`** — optional header **`X-WM-System-Registration`** on starts (**W12**)
 *
 * Run: **`npm run wm:scheduler-tick --workspace workflow-manager`**
 */
import { z } from 'zod';
import {
  buildSchedulerIdempotencyKey,
  type SchedulerIdempotencyGranularity,
  schedulerTimeBucketUtc,
} from '../src/lib/wm-scheduler';

const jobSchema = z.object({
  tenantId: z.string().min(1).max(256),
  definitionKey: z.string().min(1).max(256),
  definitionVersion: z.string().min(1).max(128),
  /** Stable label for this schedule (used in idempotency key). */
  scheduleKey: z.string().min(1).max(256),
  userId: z.string().max(256).optional(),
  inputPayloadJson: z.record(z.unknown()).optional(),
  registrationSource: z.string().min(1).max(256).optional(),
  /** When set, **`POST …/interrupt`** runs before this job’s start (same **`tenantId`**). */
  interruptInstanceId: z.string().min(1).optional(),
});

const jobsSchema = z.array(jobSchema);

function baseUrl(): string {
  return (process.env.WORKFLOW_MANAGER_SCHEDULER_WM_BASE_URL?.trim() || 'http://127.0.0.1:3020').replace(/\/+$/, '');
}

function bearer(): string | undefined {
  const t = process.env.WORKFLOW_MANAGER_API_TOKEN?.trim();
  return t && t.length > 0 ? t : undefined;
}

function granularity(): SchedulerIdempotencyGranularity {
  const g = process.env.WORKFLOW_MANAGER_SCHEDULER_IDEMPOTENCY_GRANULARITY?.trim().toLowerCase();
  return g === 'day' ? 'day' : 'hour';
}

function now(): Date {
  const iso = process.env.WORKFLOW_MANAGER_SCHEDULER_NOW_ISO?.trim();
  if (iso) return new Date(iso);
  return new Date();
}

function systemRegHeader(): string | undefined {
  const v = process.env.WORKFLOW_MANAGER_SCHEDULER_X_WM_SYSTEM_REGISTRATION?.trim();
  return v && v.length > 0 ? v : undefined;
}

async function postInterrupt(args: {
  base: string;
  token: string | undefined;
  tenantId: string;
  instanceId: string;
  scheduleKey: string;
}): Promise<{ ok: boolean; status: number; body: unknown }> {
  const url = new URL(
    `${args.base}/api/v1/instances/${encodeURIComponent(args.instanceId)}/interrupt`,
  );
  url.searchParams.set('tenantId', args.tenantId);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (args.token) headers.Authorization = `Bearer ${args.token}`;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      reason: `scheduler:cancel_or_replace:${args.scheduleKey}`,
      actorType: 'system',
      actorId: 'wm-scheduler-tick',
    }),
  });
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { ok: res.ok, status: res.status, body };
}

async function postStart(args: {
  base: string;
  token: string | undefined;
  systemReg: string | undefined;
  idempotencyKey: string;
  body: Record<string, unknown>;
}): Promise<{ ok: boolean; status: number; body: unknown }> {
  const url = `${args.base}/api/v1/instances`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Idempotency-Key': args.idempotencyKey,
  };
  if (args.token) headers.Authorization = `Bearer ${args.token}`;
  if (args.systemReg) headers['X-WM-System-Registration'] = args.systemReg;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(args.body),
  });
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { ok: res.ok, status: res.status, body };
}

async function main(): Promise<void> {
  const raw = process.env.WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON?.trim();
  if (!raw) {
    console.log(JSON.stringify({ ok: true, skipped: true, reason: 'WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON unset' }));
    return;
  }

  let jobs: z.infer<typeof jobsSchema>;
  try {
    jobs = jobsSchema.parse(JSON.parse(raw));
  } catch (e) {
    console.error('Invalid WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON', e);
    process.exit(1);
  }

  if (jobs.length === 0) {
    console.log(JSON.stringify({ ok: true, skipped: true, reason: 'jobs array empty' }));
    return;
  }

  const base = baseUrl();
  const token = bearer();
  const g = granularity();
  const bucket = schedulerTimeBucketUtc(now(), g);
  const systemReg = systemRegHeader();

  const results: unknown[] = [];
  for (const job of jobs) {
    if (job.interruptInstanceId) {
      const ir = await postInterrupt({
        base,
        token,
        tenantId: job.tenantId,
        instanceId: job.interruptInstanceId,
        scheduleKey: job.scheduleKey,
      });
      results.push({ phase: 'interrupt', scheduleKey: job.scheduleKey, ...ir });
    }

    const idempotencyKey = buildSchedulerIdempotencyKey(job.scheduleKey, bucket);
    const startBody: Record<string, unknown> = {
      tenantId: job.tenantId,
      definitionKey: job.definitionKey,
      definitionVersion: job.definitionVersion,
      ...(job.userId !== undefined ? { userId: job.userId } : {}),
      ...(job.inputPayloadJson !== undefined ? { inputPayloadJson: job.inputPayloadJson } : {}),
      ...(job.registrationSource !== undefined ? { registrationSource: job.registrationSource } : {}),
    };

    const sr = await postStart({
      base,
      token,
      systemReg,
      idempotencyKey,
      body: startBody,
    });
    results.push({
      phase: 'start',
      scheduleKey: job.scheduleKey,
      idempotencyKey,
      ...sr,
    });
  }

  console.log(JSON.stringify({ ok: true, bucket, granularity: g, results }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
