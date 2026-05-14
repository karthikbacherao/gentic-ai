import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';

const TERMINAL = new Set(['COMPLETED', 'FAILED', 'INTERRUPTED']);

export type FinalizeStepFailureResult =
  | { action: 'instance_failed' }
  | { action: 'skipped'; reason: string };

/**
 * After a durable **`STEP_FAILED`** transition is appended for `stepId`, mark the instance **FAILED**
 * when it is still the **current** step (sequential executor error). Idempotent if already terminal.
 * Uses **`SELECT … FOR UPDATE`** on the instance row.
 */
export async function finalizeStepFailureAfterAppend(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
}): Promise<FinalizeStepFailureResult> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM askable_wm_instances WHERE id = ${params.instanceId} FOR UPDATE`,
    );

    const inst = await tx.askableWmInstance.findFirst({
      where: { id: params.instanceId, tenantId: params.tenantId },
    });
    if (!inst) {
      return { action: 'skipped', reason: 'instance_not_found' };
    }
    if (TERMINAL.has(inst.status)) {
      return { action: 'skipped', reason: 'terminal_status' };
    }
    if (inst.currentStepId !== params.stepId) {
      return { action: 'skipped', reason: 'current_step_mismatch' };
    }

    await tx.askableWmInstance.update({
      where: { id: inst.id },
      data: {
        status: 'FAILED',
        currentStepId: null,
      },
    });

    return { action: 'instance_failed' };
  });
}
