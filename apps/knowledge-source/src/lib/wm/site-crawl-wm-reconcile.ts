/**
 * Bridges KS auto-advance (discover + fan_out) with WM instance lifecycle.
 */

import {
  completeKnowledgeWorkflowStep,
  getKnowledgeWorkflowInstanceStatus,
} from '@/lib/wm/knowledge-workflow-manager-client'

const FAN_OUT_STEP_ID = `fan_out_pages`

export type ReconcileSiteCrawlWmResult = {
  reconciled: boolean
  reason?: string
  stepId?: string
  wmStatus?: string
}

/**
 * When ingest checkpoint is `fan_out_complete` but WM is still on `fan_out_pages`,
 * post STEP_COMPLETED so the site-crawl instance can finish (sequential graph only).
 */
export async function reconcileSiteCrawlWmAfterFanOut(input: {
  tenantId: string
  parentJobId: string
  wmInstanceId?: string | null
  correlationId?: string
  pagesQueued?: number
}): Promise<ReconcileSiteCrawlWmResult> {
  const wmInstanceId = input.wmInstanceId?.trim()
  if (!wmInstanceId) {
    return { reconciled: false, reason: `no_wm_instance` }
  }

  const wm = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: wmInstanceId,
  })
  if (!wm) {
    return { reconciled: false, reason: `wm_unreachable` }
  }

  if (wm.status === `COMPLETED` || wm.status === `FAILED` || wm.status === `INTERRUPTED`) {
    return { reconciled: false, reason: `wm_terminal`, wmStatus: wm.status }
  }

  if (wm.currentStepId !== FAN_OUT_STEP_ID) {
    return {
      reconciled: false,
      reason: `wm_not_on_fan_out`,
      wmStatus: wm.status,
    }
  }

  const completion = await completeKnowledgeWorkflowStep({
    tenantId: input.tenantId,
    instanceId: wmInstanceId,
    stepId: FAN_OUT_STEP_ID,
    completionDedupeKey: `ks:site-crawl:fan-out:${wmInstanceId}`,
    correlationId: input.correlationId,
    payloadJson: {
      ingestJobId: input.parentJobId,
      pagesQueued: input.pagesQueued ?? null,
      reconciledAfterKsFanOut: true,
    },
  })

  if (!completion.ok) {
    return {
      reconciled: false,
      reason: completion.reason ?? `completion_failed`,
      wmStatus: wm.status,
    }
  }

  const after = await getKnowledgeWorkflowInstanceStatus({
    tenantId: input.tenantId,
    instanceId: wmInstanceId,
  })

  return {
    reconciled: true,
    stepId: FAN_OUT_STEP_ID,
    wmStatus: after?.status ?? wm.status,
  }
}
