/**
 * Re-publishes Redis step dispatch for WM instances stuck at STEP_ENQUEUED
 * (bridge/worker missed the first message after it was already XACK'd).
 *
 * Usage:
 *   dotenv -e .env.development -- tsx scripts/republish-stuck-dispatch.ts
 *   dotenv -e .env.development -- tsx scripts/republish-stuck-dispatch.ts --tenant dev-tenant
 *   dotenv -e .env.development -- tsx scripts/republish-stuck-dispatch.ts --dry-run
 */
import prisma from '@repo/database';
import {
  buildWorkflowStepDispatchPayload,
  getWorkflowStepById,
  normalizeWmInstanceInputPayload,
  wmDispatchExtrasFromCompiledStep,
} from '@repo/lib/gentic/wm';
import { tryPublishStepDispatch } from '../src/lib/wm-dispatch';
import { getWorkflowManagerRedisUrl } from '../src/lib/env';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const tenantIdx = args.indexOf('--tenant');
const tenantId =
  tenantIdx >= 0 ? args[tenantIdx + 1]?.trim() : process.env.WORKFLOW_MANAGER_WM_TENANT_ID?.trim() || 'dev-tenant';

function isStuckAtEnqueued(
  transitions: Array<{ type: string; stepId: string | null }>,
  currentStepId: string,
): boolean {
  let enqueued = false;
  let completed = false;
  for (const t of transitions) {
    if (t.stepId !== currentStepId) continue;
    if (t.type === 'STEP_ENQUEUED') enqueued = true;
    if (t.type === 'STEP_COMPLETED') completed = true;
  }
  return enqueued && !completed;
}

async function main(): Promise<void> {
  const redisUrl = getWorkflowManagerRedisUrl();
  if (!redisUrl) {
    console.error('WORKFLOW_MANAGER_REDIS_URL is not set');
    process.exit(1);
  }

  const instances = await prisma.askableWmInstance.findMany({
    where: { tenantId, status: 'RUNNING' },
    include: {
      transitions: { orderBy: { seq: 'asc' } },
    },
    orderBy: { startedAt: 'desc' },
    take: 100,
  });

  const stuck = instances.filter(
    (i) => i.currentStepId && isStuckAtEnqueued(i.transitions, i.currentStepId),
  );

  if (stuck.length === 0) {
    console.log(`No RUNNING instances stuck at STEP_ENQUEUED for tenantId=${tenantId}`);
    return;
  }

  console.log(
    `${dryRun ? '[dry-run] ' : ''}Republishing dispatch for ${stuck.length} instance(s) (tenant=${tenantId})`,
  );

  let published = 0;
  let failed = 0;

  for (const inst of stuck) {
    const stepId = inst.currentStepId!;
    const def = await prisma.askableWmDefinition.findUnique({
      where: {
        askable_wm_def_tenant_key_version: {
          tenantId: inst.tenantId,
          definitionKey: inst.definitionKey,
          definitionVersion: inst.definitionVersion,
        },
      },
    });
    if (!def?.compiledGraphJson) {
      console.log(`  skip ${inst.id} — no compiled graph`);
      failed += 1;
      continue;
    }

    const step = getWorkflowStepById(def.compiledGraphJson, stepId);
    if (!step || step.kind !== 'sequential') {
      console.log(`  skip ${inst.id} — step ${stepId} not sequential`);
      failed += 1;
      continue;
    }

    const instInput = normalizeWmInstanceInputPayload(inst.inputPayloadJson);
    const payload = buildWorkflowStepDispatchPayload({
      tenantId: inst.tenantId,
      instanceId: inst.id,
      correlationId: inst.correlationId,
      definitionKey: inst.definitionKey,
      definitionVersion: inst.definitionVersion,
      policySnapshotHash: def.policySnapshotHash,
      workflowClass: def.workflowClass,
      userId: inst.userId,
      stepId: step.stepId,
      stepOrder: step.order,
      stepKind: step.kind,
      parallelMap: step.parallelMap,
      ...wmDispatchExtrasFromCompiledStep(step),
      ...(instInput ? { inputPayloadJson: instInput } : {}),
    });

    if (dryRun) {
      console.log(`  would publish ${inst.id} step=${stepId}`);
      published += 1;
      continue;
    }

    const result = await tryPublishStepDispatch(payload);
    if (result.published) {
      console.log(`  published ${inst.id} step=${stepId} streamId=${result.streamId ?? ''}`);
      published += 1;
    } else {
      console.log(`  failed ${inst.id} step=${stepId} error=${result.error ?? 'not published'}`);
      failed += 1;
    }
  }

  console.log(`Done: published=${published} failed=${failed}`);
  console.log('Ensure wm-dispatch-bridge + agent-runtime workers are running to consume new messages.');
}

void main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
