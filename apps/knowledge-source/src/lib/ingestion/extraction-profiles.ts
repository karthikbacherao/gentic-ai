/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/extraction-profiles
 *
 * Phase 1 extraction profiles: quick-extract to markdown for every class.
 */

import type { DocumentClass } from '@/lib/ingestion/document-classifier'

export type ExtractionStrategy = `quick_extract` | `native_parse`

export type ExtractionProfile = {
  profileId: string
  strategy: ExtractionStrategy
  outputFormat: `markdown`
  authoritativeForGraph: boolean
}

const PHASE1_QUICK_EXTRACT: ExtractionProfile = {
  profileId: `phase1-quick-extract-markdown`,
  strategy: `quick_extract`,
  outputFormat: `markdown`,
  authoritativeForGraph: true,
}

const PROFILES_BY_CLASS: Record<DocumentClass, ExtractionProfile> = {
  text: PHASE1_QUICK_EXTRACT,
  markdown: PHASE1_QUICK_EXTRACT,
  json: PHASE1_QUICK_EXTRACT,
  xml: PHASE1_QUICK_EXTRACT,
  html: PHASE1_QUICK_EXTRACT,
  pdf: PHASE1_QUICK_EXTRACT,
  tabular: PHASE1_QUICK_EXTRACT,
  binary: PHASE1_QUICK_EXTRACT,
}

/**
 * Resolves the Phase 1 extraction profile for a document class.
 *
 * @param documentClass - Output of `classifyDocument`.
 * @returns Profile metadata (CMS override hook in later phases).
 *
 * Invariants:
 *
 * - Phase 1 always uses `quick_extract` with markdown output.
 */
export function getExtractionProfile(
  documentClass: DocumentClass,
): ExtractionProfile {
  return PROFILES_BY_CLASS[documentClass] ?? PHASE1_QUICK_EXTRACT
}
