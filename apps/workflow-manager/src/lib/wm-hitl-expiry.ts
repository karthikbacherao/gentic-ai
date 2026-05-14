import prisma from '@repo/database';
import { getWorkflowStepById } from '@repo/lib/gentic/wm';
import { appendCompletionAndUpdateInstance } from '@/lib/wm-apply-completion';
import { finalizeHitlResolutionAfterAppend } from '@/lib/wm-hitl';

export type HitlExpiryTickSummary = {
  examined: number;
  appended: number;
  finalized: number;
  skippedNoDeadline: number;
  skippedNotYet: number;
  skippedDuplicate: number;
  errors: string[];
};

/**
 * Scans **`AWAITING_HUMAN`** instances and, when **`hitlExpiresAt`** on the latest **`HITL_REQUESTED`** is in the past,
 * appends **`HITL_RESOLVED`** (idempotent **`hitl-timeout:`** dedupe key) and runs **`finalizeHitlResolutionAfterAppend`**
 * with **`onTimeout`** from the compiled step (**reject** default).
 */
export async function tickHitlTimeouts(params: { limit: number }): Promise<HitlExpiryTickSummary> {
  const summary: HitlExpiryTickSummary = {
    examined: 0,
    appended: 0,
    finalized: 0,
    skippedNoDeadline: 0,
    skippedNotYet: 0,
    skippedDuplicate: 0,
    errors: [],
  };

  const insts = await prisma.askableWmInstance.findMany({
    where: { status: 'AWAITING_HUMAN', currentStepId: { not: null } },
    take: params.limit,
    orderBy: { startedAt: 'asc' },
  });

  const now = Date.now();

  for (const inst of insts) {
    summary.examined += 1;
    const stepId = inst.currentStepId;
    if (!stepId) {
      summary.skippedNoDeadline += 1;
      continue;
    }

    try {
      const hitlRow = await prisma.askableWmTransition.findFirst({
        where: { instanceId: inst.id, stepId, type: 'HITL_REQUESTED' },
        orderBy: { seq: 'desc' },
      });
      const payload = hitlRow?.payloadJson;
      const expRaw =
        payload && typeof payload === 'object' && !Array.isArray(payload)
          ? (payload as Record<string, unknown>)['hitlExpiresAt']
          : undefined;
      if (typeof expRaw !== 'string' || !expRaw.trim()) {
        summary.skippedNoDeadline += 1;
        continue;
      }
      const deadline = Date.parse(expRaw);
      if (Number.isNaN(deadline) || deadline > now) {
        summary.skippedNotYet += 1;
        continue;
      }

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
        summary.errors.push(`${inst.id}:no_compiled_graph`);
        continue;
      }
      const step = getWorkflowStepById(def.compiledGraphJson, stepId);
      if (!step || step.kind !== 'human_approval') {
        summary.errors.push(`${inst.id}:not_human_approval`);
        continue;
      }
      const onTimeout = step.onTimeout ?? 'reject';
      const approved = onTimeout === 'approve';
      const dedupeKey = `hitl-timeout:${inst.id}:${stepId}`;

      const { skippedDuplicate } = await appendCompletionAndUpdateInstance({
        tenantId: inst.tenantId,
        instanceId: inst.id,
        type: 'HITL_RESOLVED',
        stepId,
        actorType: 'system',
        payloadJson: {
          approved,
          resolution: 'timed_out',
          completionDedupeKey: dedupeKey,
        },
        completionDedupeKey: dedupeKey,
      });

      if (skippedDuplicate) {
        summary.skippedDuplicate += 1;
        continue;
      }
      summary.appended += 1;

      await finalizeHitlResolutionAfterAppend({
        tenantId: inst.tenantId,
        instanceId: inst.id,
        stepId,
        approved,
        viaTimeout: true,
        correlationId: `hitl-expiry:${inst.id}:${stepId}`,
      });
      summary.finalized += 1;
    } catch (e) {
      summary.errors.push(
        `${inst.id}:${e instanceof Error ? e.message : 'tick_row_failed'}`,
      );
    }
  }

  return summary;
}
