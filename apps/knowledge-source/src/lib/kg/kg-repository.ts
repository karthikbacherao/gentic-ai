/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/kg-repository
 */

import Redis from 'ioredis'
import {
  createInMemoryKnowledgeGraphRepository,
  createRedisKnowledgeGraphRepository,
  type KnowledgeGraphRepository,
} from '@repo/lib/gentic/kg'

let cachedRepo: KnowledgeGraphRepository | null = null
let cachedRedis: Redis | null = null

/**
 * Resolves the KnowledgeGraph repository (Redis or in-memory).
 */
export function getKnowledgeGraphRepository(): KnowledgeGraphRepository {
  if (cachedRepo) {
    return cachedRepo
  }

  const url =
    process.env.KNOWLEDGE_GRAPH_REDIS_URL?.trim() ||
    process.env.REDIS_URL?.trim()

  if (url) {
    cachedRedis = new Redis(url, { maxRetriesPerRequest: 2 })
    cachedRepo = createRedisKnowledgeGraphRepository(cachedRedis)
    return cachedRepo
  }

  cachedRepo = createInMemoryKnowledgeGraphRepository()
  return cachedRepo
}

/** Test hook: reset singleton repository. */
export function resetKnowledgeGraphRepositoryForTests(): void {
  cachedRepo = null
  if (cachedRedis) {
    cachedRedis.disconnect()
    cachedRedis = null
  }
}
