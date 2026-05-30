/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/ingest-chunk-config
 *
 * Tenant-aware I7 fixed-token chunking settings (AskbSettings).
 */

import { db } from '@/lib/db'
import {
  DEFAULT_CHARS_PER_TOKEN,
  DEFAULT_CHUNK_TOKENS,
  DEFAULT_OVERLAP_TOKENS,
  type FixedTokenChunkConfig,
} from '@/lib/ingestion/fixed-token-chunker'

const CHUNK_CONFIG_SETTINGS_KEY = `askb.ingestion.chunkConfig`
const SYSTEM_CONFIG_USER_ID = `system`

export type IngestChunkConfig = FixedTokenChunkConfig & {
  source: `defaults` | `env` | `settings`
}

type StoredChunkConfigValue = {
  chunkTokens?: number
  overlapTokens?: number
  charsPerToken?: number
}

function readEnvChunkConfig(): Partial<FixedTokenChunkConfig> {
  return {
    chunkTokens: readPositiveInt(process.env.KNOWLEDGE_INGEST_CHUNK_TOKENS),
    overlapTokens: readPositiveInt(process.env.KNOWLEDGE_INGEST_CHUNK_OVERLAP_TOKENS),
    charsPerToken: readPositiveInt(process.env.KNOWLEDGE_INGEST_CHARS_PER_TOKEN),
  }
}

function normalizeChunkConfig(
  input: Partial<FixedTokenChunkConfig>,
  fallback: FixedTokenChunkConfig,
): FixedTokenChunkConfig {
  const chunkTokens = input.chunkTokens ?? fallback.chunkTokens
  const overlapTokens = Math.min(
    input.overlapTokens ?? fallback.overlapTokens,
    chunkTokens - 1,
  )
  const charsPerToken = input.charsPerToken ?? fallback.charsPerToken
  return { chunkTokens, overlapTokens, charsPerToken }
}

/**
 * Loads tenant chunk settings with precedence: AskbSettings → env → defaults.
 */
export async function loadIngestChunkConfig(
  tenantId: string,
  userId?: string,
): Promise<IngestChunkConfig> {
  const defaults: FixedTokenChunkConfig = {
    chunkTokens: DEFAULT_CHUNK_TOKENS,
    overlapTokens: DEFAULT_OVERLAP_TOKENS,
    charsPerToken: DEFAULT_CHARS_PER_TOKEN,
  }

  const envOverrides = readEnvChunkConfig()
  const hasEnv =
    envOverrides.chunkTokens !== undefined ||
    envOverrides.overlapTokens !== undefined ||
    envOverrides.charsPerToken !== undefined
  const fromEnv = normalizeChunkConfig(envOverrides, defaults)

  const effectiveUserId = userId?.trim() || SYSTEM_CONFIG_USER_ID
  const settings = await db.askbSettings.findMany({
    where: {
      tenantId,
      key: CHUNK_CONFIG_SETTINGS_KEY,
      userId: {
        in: [effectiveUserId, SYSTEM_CONFIG_USER_ID],
      },
    },
    orderBy: { updatedAt: `desc` },
  })
  const setting =
    settings.find((row) => row.userId === effectiveUserId) ??
    settings.find((row) => row.userId === SYSTEM_CONFIG_USER_ID)

  if (!setting?.value) {
    return {
      ...fromEnv,
      source: hasEnv ? `env` : `defaults`,
    }
  }

  const parsed = parseStoredChunkConfigValue(setting.value)
  if (!parsed) {
    return {
      ...fromEnv,
      source: hasEnv ? `env` : `defaults`,
    }
  }

  return {
    ...normalizeChunkConfig(parsed, fromEnv),
    source: `settings`,
  }
}

export function parseStoredChunkConfigValue(
  raw: string,
): StoredChunkConfigValue | null {
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== `object` || Array.isArray(parsed)) {
      return null
    }
    return parsed as StoredChunkConfigValue
  } catch {
    return null
  }
}

/**
 * Persists tenant chunk settings in `AskbSettings` (tenant `system` scope by default).
 */
export async function saveIngestChunkConfig(input: {
  tenantId: string
  userId?: string
  chunkTokens: number
  overlapTokens: number
}): Promise<void> {
  const userId = input.userId?.trim() || SYSTEM_CONFIG_USER_ID
  const chunkTokens = input.chunkTokens
  const overlapTokens = Math.min(input.overlapTokens, chunkTokens - 1)

  await db.askbSettings.upsert({
    where: {
      tenantId_userId_key: {
        tenantId: input.tenantId,
        userId,
        key: CHUNK_CONFIG_SETTINGS_KEY,
      },
    },
    update: {
      value: JSON.stringify({
        chunkTokens,
        overlapTokens,
        charsPerToken: DEFAULT_CHARS_PER_TOKEN,
      }),
    },
    create: {
      tenantId: input.tenantId,
      userId,
      key: CHUNK_CONFIG_SETTINGS_KEY,
      value: JSON.stringify({
        chunkTokens,
        overlapTokens,
        charsPerToken: DEFAULT_CHARS_PER_TOKEN,
      }),
    },
  })
}

function readPositiveInt(raw: string | undefined): number | undefined {
  if (!raw) {
    return undefined
  }
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined
  }
  return parsed
}
