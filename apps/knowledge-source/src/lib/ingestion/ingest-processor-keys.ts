/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-processor-keys
 */

export const INGEST_PROCESSOR_KEYS = [
  `graph-project`,
  `tag`,
  `ner-re`,
  `regions`,
  `link-inference`,
  `quality-gate`,
] as const

export type IngestProcessorKey = (typeof INGEST_PROCESSOR_KEYS)[number]

/** WM definition key → internal processor key (I9). */
export const WM_DEFINITION_TO_PROCESSOR: Record<string, IngestProcessorKey> = {
  'knowledge.graph.project': `graph-project`,
  'knowledge.post.tag': `tag`,
  'knowledge.post.ner_re': `ner-re`,
  'knowledge.post.regions': `regions`,
  'knowledge.post.link_inference': `link-inference`,
  'knowledge.post.quality_gate': `quality-gate`,
}

export const PROCESSOR_RUN_ORDER: IngestProcessorKey[] = [
  `graph-project`,
  `tag`,
  `ner-re`,
  `regions`,
  `link-inference`,
]

/**
 * Normalizes WM definition keys or processor keys to a canonical key.
 */
export function normalizeProcessorKey(
  key: string,
): IngestProcessorKey | null {
  const trimmed = key.trim()
  const fromWm = WM_DEFINITION_TO_PROCESSOR[trimmed]
  if (fromWm) {
    return fromWm
  }
  if ((INGEST_PROCESSOR_KEYS as readonly string[]).includes(trimmed)) {
    return trimmed as IngestProcessorKey
  }
  return null
}
