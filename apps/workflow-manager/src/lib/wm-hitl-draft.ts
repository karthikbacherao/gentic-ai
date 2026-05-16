import {
  mergeHitlApprovalDraftIntoStepConfig,
  pickAgentOutputFromTransitionPayload,
  wmDispatchExtrasFromCompiledStep,
} from '@repo/lib/gentic/wm';
import prisma from '@repo/database';

type WmPrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export type WmDispatchExtras = ReturnType<typeof wmDispatchExtrasFromCompiledStep>;

/** Latest **`STEP_COMPLETED`** output for a specific step (e.g. **`draft_email`**). */
export async function loadAgentOutputForCompletedStep(
  tx: WmPrismaTx,
  instanceId: string,
  completedStepId: string,
): Promise<string | undefined> {
  const row = await tx.askableWmTransition.findFirst({
    where: {
      instanceId,
      stepId: completedStepId,
      type: 'STEP_COMPLETED',
    },
    orderBy: { seq: 'desc' },
    select: { payloadJson: true },
  });
  return pickAgentOutputFromTransitionPayload(row?.payloadJson);
}

/**
 * When re-dispatching **`human_approval`**, use the most recent prior step completion that carried **`agentOutput`**.
 */
export async function loadLatestAgentOutputBeforeHitlStep(
  tx: WmPrismaTx,
  instanceId: string,
  hitlStepId: string,
): Promise<string | undefined> {
  const rows = await tx.askableWmTransition.findMany({
    where: { instanceId, type: 'STEP_COMPLETED' },
    orderBy: { seq: 'desc' },
    take: 32,
    select: { stepId: true, payloadJson: true },
  });
  for (const row of rows) {
    if (row.stepId === hitlStepId) continue;
    const out = pickAgentOutputFromTransitionPayload(row.payloadJson);
    if (out) return out;
  }
  return undefined;
}

export function attachHitlApprovalDraftToDispatchExtras(
  extras: WmDispatchExtras,
  approvalDraft: string | undefined,
): WmDispatchExtras {
  const stepConfig = mergeHitlApprovalDraftIntoStepConfig(extras.stepConfig, approvalDraft);
  if (stepConfig === extras.stepConfig) return extras;
  return { ...extras, stepConfig };
}
