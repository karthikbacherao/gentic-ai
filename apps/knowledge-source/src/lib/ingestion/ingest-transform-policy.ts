/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-transform-policy
 *
 * Tenant-aware policy for I6 de-identification and re-identification.
 */

import { db } from '@/lib/db'
import {
  getDefaultDeidPatternConfigs,
  type DeidPatternConfig,
} from '@/lib/ingestion/deid-transform'

const DEID_POLICY_SETTINGS_KEY = `askb.ingestion.deidPolicy`
const SYSTEM_POLICY_USER_ID = `system`
const TRUE = `true`

export type IngestTransformPolicy = {
  allowReidentify: boolean
  enableLlmAssist: boolean
  deidPatterns: DeidPatternConfig[]
  source: `defaults` | `settings`
}

type StoredPolicyValue = {
  allowReidentify?: boolean
  enableLlmAssist?: boolean
  deidPatterns?: DeidPatternConfig[]
}

/**
 * Loads tenant-level I6 policy from `AskbSettings`, with safe defaults.
 *
 * @param tenantId - Tenant boundary for policy resolution.
 * @param userId - Requesting user for per-user override precedence.
 */
export async function loadIngestTransformPolicy(
  tenantId: string,
  userId: string,
): Promise<IngestTransformPolicy> {

  const globalAllowReidentify =
    process.env.KNOWLEDGE_INGEST_ALLOW_REIDENTIFY?.toLowerCase() === TRUE
  const globalEnableLlmAssist =
    process.env.KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST?.toLowerCase() === TRUE

  const defaults: IngestTransformPolicy = {
    allowReidentify: globalAllowReidentify,
    enableLlmAssist: globalEnableLlmAssist,
    deidPatterns: getDefaultDeidPatternConfigs(),
    source: `defaults`,
  }

  const settings = await db.askbSettings.findMany({
    where: {
      tenantId,
      key: DEID_POLICY_SETTINGS_KEY,
      userId: {
        in: [userId, SYSTEM_POLICY_USER_ID],
      },
    },
    orderBy: { updatedAt: `desc` },
  })
  const setting =
    settings.find((row) => row.userId === userId) ??
    settings.find((row) => row.userId === SYSTEM_POLICY_USER_ID)
  if (!setting?.value) {
    return defaults
  }

  const parsed = parseStoredPolicyValue(setting.value)
  if (!parsed) {
    return defaults
  }

  return {
    allowReidentify:
      parsed.allowReidentify ?? defaults.allowReidentify,
    enableLlmAssist:
      parsed.enableLlmAssist ?? defaults.enableLlmAssist,
    deidPatterns:
      parsed.deidPatterns && parsed.deidPatterns.length > 0
        ? parsed.deidPatterns
        : defaults.deidPatterns,
    source: `settings`,
  }
}

/**
 * Parses and validates JSON from `AskbSettings.value`.
 *
 * @param raw - JSON string stored in `AskbSettings.value`.
 */
export function parseStoredPolicyValue(raw: string): StoredPolicyValue | null {

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== `object` || Array.isArray(parsed)) {
      return null
    }
    return parsed as StoredPolicyValue
  } catch {
    return null
  }
}

/**
 * Stores tenant-level policy in `AskbSettings`.
 *
 * @param tenantId - Tenant identifier.
 * @param userId - User writing the policy row.
 * @param value - Policy fields to persist as JSON.
 */
export async function saveIngestTransformPolicy(
  tenantId: string,
  userId: string,
  value: StoredPolicyValue,
): Promise<void> {

  await db.askbSettings.upsert({
    where: {
      tenantId_userId_key: {
        tenantId,
        userId,
        key: DEID_POLICY_SETTINGS_KEY,
      },
    },
    update: {
      value: JSON.stringify(value),
    },
    create: {
      tenantId,
      userId,
      key: DEID_POLICY_SETTINGS_KEY,
      value: JSON.stringify(value),
    },
  })
}
