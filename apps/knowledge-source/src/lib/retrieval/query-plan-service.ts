/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/retrieval/query-plan-service
 *
 * G5: classify query and resolve effective activation profile.
 */

import {
  resolveKnowledgeGraphConfig,
  resolveQueryActivationProfile,
  type KgActivationProfile,
  type QueryProfileResolution,
} from '@repo/lib/gentic/kg'

export type BuildKnowledgeQueryPlanInput = {
  tenantId: string
  query: string
  role?: string | null
  agentId?: string | null
  context?: Record<string, string | number | boolean | null | undefined>
  profileOverrides?: Partial<KgActivationProfile>
  explicitProfileId?: string | null
}

export type KnowledgeQueryPlan = QueryProfileResolution & {
  tenantId: string
  agentId: string | null
  schemaVersion: string
}

/**
 * Builds auditable query plan before hybrid retrieval (G5).
 */
export function buildKnowledgeQueryPlan(
  input: BuildKnowledgeQueryPlanInput,
): KnowledgeQueryPlan {
  const { schema, activationProfiles } = resolveKnowledgeGraphConfig(
    input.tenantId,
  )

  const resolution = resolveQueryActivationProfile({
    query: input.query,
    role: input.role,
    context: {
      ...input.context,
      ...(input.agentId ? { agent_id: input.agentId } : {}),
    },
    activationProfiles,
    profileOverrides: input.profileOverrides,
    explicitProfileId: input.explicitProfileId,
    schemaVersion: schema.version,
  })

  return {
    ...resolution,
    tenantId: input.tenantId,
    agentId: input.agentId ?? null,
    schemaVersion: schema.version,
  }
}
