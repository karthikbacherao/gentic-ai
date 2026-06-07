/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-query-trace-service
 *
 * G7: persist KnowledgeQueryPlan + trace rows.
 */

import { db } from '@/lib/db'
import {
  knowledgeQueryPlanSchema,
  type AuthzDenial,
  type KnowledgeQueryPlanRecord,
} from '@repo/lib/gentic/kg'

export type PersistQueryTraceInput = {
  tenantId: string
  userId: string
  knowledgeCollectionId?: string | null
  queryText: string
  queryHash: string
  topK: number
  latencyMs: number
  degradedRead: boolean
  deniedRead: boolean
  plan: KnowledgeQueryPlanRecord
  authzDenials: AuthzDenial[]
  traceJson?: Record<string, unknown>
}

/**
 * Set KNOWLEDGE_QUERY_TRACE_PERSIST=false to skip Supabase writes (dev / perf runs).
 */
export function isKnowledgeQueryTracePersistEnabled(): boolean {
  return process.env.KNOWLEDGE_QUERY_TRACE_PERSIST?.trim() !== `false`
}

/**
 * Persists query trace with first-class planJson / authzJson (G7).
 */
export async function persistKnowledgeQueryTrace(input: PersistQueryTraceInput) {
  const client = db as any
  const plan = knowledgeQueryPlanSchema.parse(input.plan)

  return client.askbKnowledgeQueryTrace.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      queryText: input.queryText,
      queryHash: input.queryHash,
      topK: input.topK,
      resultCount: plan.chunkAttributions.length,
      latencyMs: input.latencyMs,
      degradedRead: input.degradedRead,
      deniedRead: input.deniedRead,
      planJson: plan,
      authzJson: {
        scope: plan.authzScope,
        denials: input.authzDenials,
      },
      traceJson: input.traceJson ?? null,
    },
  })
}
