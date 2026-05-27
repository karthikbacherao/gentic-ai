/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/inline-text-extract
 *
 * Inline text-to-markdown for small structured/text uploads (no Files API).
 */

import type { DocumentClass } from '@/lib/ingestion/document-classifier'

export const INLINE_TEXT_MAX_BYTES = 512 * 1024

const INLINE_TEXT_CLASSES: DocumentClass[] = [
  `text`,
  `markdown`,
  `json`,
  `xml`,
  `html`,
]

/**
 * Whether Phase 1 should read bytes locally instead of Gemini Files API.
 *
 * @param documentClass - Classifier output.
 * @param sizeBytes - Blob size.
 *
 * Invariants:
 *
 * - Only text-like classes under {@link INLINE_TEXT_MAX_BYTES} qualify.
 */
export function shouldUseInlineTextExtract(
  documentClass: DocumentClass,
  sizeBytes: number,
): boolean {
  if (sizeBytes > INLINE_TEXT_MAX_BYTES) {
    return false
  }
  return INLINE_TEXT_CLASSES.includes(documentClass)
}

/**
 * Converts small text-like blobs to markdown without model calls.
 *
 * @param buffer - Raw file bytes (UTF-8 expected for text types).
 * @param documentClass - Classifier output.
 * @param fileName - Original file name (used in markdown title).
 */
export function inlineTextToMarkdown(
  buffer: Buffer,
  documentClass: DocumentClass,
  fileName: string,
): string {

  const raw = buffer.toString(`utf8`)

  if (documentClass === `markdown`) {
    return raw
  }

  if (documentClass === `text`) {
    return `# ${fileName}\n\n${raw}`
  }

  const fenceLang =
    documentClass === `json` ? `json` :
    documentClass === `xml` ? `xml` :
    documentClass === `html` ? `html` :
    `text`

  return `# ${fileName}\n\n\`\`\`${fenceLang}\n${raw}\n\`\`\``
}
