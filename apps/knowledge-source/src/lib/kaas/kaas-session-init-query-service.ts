/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-session-init-query-service
 *
 * KaaS session-init query modes (P1X-7): initial_prompt_context + regional_summary.
 */

import { db } from '@/lib/db'
import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import { resolveKnowledgeQueryAuthz } from '@/lib/kaas/kaas-query-authz-service'
import { KaasQueryAuthzError } from '@/lib/kaas/kaas-query-service'
import {
  runInitialPromptContextQuery,
  runRegionalSummaryQuery,
  type InitialPromptContextResult,
  type RegionalSummaryResult,
} from '@repo/lib/gentic/kg'
import type { KaasSessionInitQueryInput } from '@/lib/kaas/kaas-query-schema'
import Redis from 'ioredis'

let cachedRedis: Redis | null = null

function getDigestRedis(): Redis | null {
  if (cachedRedis) return cachedRedis
  const url =
    process.env.KNOWLEDGE_GRAPH_REDIS_URL?.trim() ||
    process.env.REDIS_URL?.trim()
  if (!url) return null
  cachedRedis = new Redis(url, { maxRetriesPerRequest: 2 })
  return cachedRedis
}

function cacheKey(input: KaasSessionInitQueryInput): string {
  const schemaVersion = process.env.KNOWLEDGE_GRAPH_SCHEMA_VERSION?.trim() || 'v1'
  if (input.queryMode === 'regional_summary') {
    return `kg:digest:${input.tenantId}:${input.regionId}:${schemaVersion}`
  }
  const collection = input.knowledgeCollectionId ?? 'all'
  const agent = input.agentId ?? 'none'
  return `kg:session-init:${input.tenantId}:${collection}:${agent}:${schemaVersion}`
}

function cacheTtlSeconds(): number {
  const raw = Number.parseInt(process.env.KG_SESSION_INIT_CACHE_TTL_SEC ?? '300', 10)
  return Number.isFinite(raw) && raw > 0 ? raw : 300
}

async function readCache<T>(key: string): Promise<T | null> {
  const redis = getDigestRedis()
  if (!redis) return null
  try {
    const raw = await redis.get(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function writeCache(key: string, value: unknown): Promise<void> {
  const redis = getDigestRedis()
  if (!redis) return
  try {
    await redis.set(key, JSON.stringify(value), 'EX', cacheTtlSeconds())
  } catch {
    // best-effort cache
  }
}

/**
 * Resolve org graph `userId` used when listing `knowledge:org` nodes.
 */
export async function resolveOrgGraphUserId(tenantId: string): Promise<string> {
  const tenantDoc = await db.askbSourceDocument.findFirst({
    where: { tenantId },
    select: { userId: true },
    orderBy: { updatedAt: 'desc' },
  })
  return tenantDoc?.userId ?? 'system'
}

/**
 * Run a session-init KG query with authZ and optional Redis digest cache.
 */
export async function runKaasSessionInitQuery(
  input: KaasSessionInitQueryInput,
): Promise<
  (InitialPromptContextResult | RegionalSummaryResult) & {
    cacheHit?: boolean
    degradedRead?: boolean
  }
> {
  const authz = await resolveKnowledgeQueryAuthz({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
  })

  if (!authz.allowed) {
    throw new KaasQueryAuthzError(authz.denials)
  }

  const key = cacheKey(input)
  const cached = await readCache<InitialPromptContextResult | RegionalSummaryResult>(key)
  if (cached) {
    return { ...cached, cacheHit: true, degradedRead: false }
  }

  const orgUserId = await resolveOrgGraphUserId(input.tenantId)
  const repo = getKnowledgeGraphRepository()

  let result: InitialPromptContextResult | RegionalSummaryResult
  if (input.queryMode === 'regional_summary') {
    result = await runRegionalSummaryQuery({
      tenantId: input.tenantId,
      orgUserId,
      regionId: input.regionId!,
      scope: authz.scope,
      repo,
      maxTokens: input.maxTokens,
      knowledgeCollectionId: input.knowledgeCollectionId,
    })
  } else {
    result = await runInitialPromptContextQuery({
      tenantId: input.tenantId,
      orgUserId,
      scope: authz.scope,
      repo,
      maxRegions: input.maxRegions,
      maxTokens: input.maxTokens,
      knowledgeCollectionId: input.knowledgeCollectionId,
    })
  }

  await writeCache(key, result)
  return { ...result, cacheHit: false, degradedRead: false }
}

/** Test hook: reset Redis singleton. */
export function resetKaasSessionInitCacheForTests(): void {
  if (cachedRedis) {
    cachedRedis.disconnect()
    cachedRedis = null
  }
}
