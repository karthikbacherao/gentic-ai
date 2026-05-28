/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kg/processors/quality-gate
 *
 * K5: knowledge.post.quality_gate — per-document gate metrics (no HITL in P1).
 */

import { db } from '@/lib/db'
import { evaluateDocumentQualityGates } from '@/lib/kaas/kaas-quality-gates'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'

/**
 * Records document-level quality gate evaluation (metrics only).
 */
export async function runQualityGateProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const client = db as any
  const document = await client.askbSourceDocument.findFirst({
    where: { id: ctx.document.id, tenantId: ctx.document.tenantId },
    include: {
      sourceChunks: { select: { id: true } },
      ingestProcessorRuns: {
        select: { processorKey: true, status: true },
      },
    },
  })

  if (!document) {
    throw new Error(`Source document not found for quality gate`)
  }

  const gateResult = evaluateDocumentQualityGates(document)

  return {
    nodesUpserted: 0,
    edgesUpserted: 0,
    gatesPassed: gateResult.passed,
    gateFailures: gateResult.checks
      .filter((c) => !c.passed)
      .map((c) => c.gateId),
    detail: gateResult.passed ? `gates_passed` : `gates_failed`,
    gateChecks: gateResult.checks,
  }
}
