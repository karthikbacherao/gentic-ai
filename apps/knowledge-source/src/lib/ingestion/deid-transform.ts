import { randomUUID } from 'node:crypto'

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/deid-transform
 *
 * Regex-based de-identification for Phase 1 transform pipeline.
 */

export type DeidKind = string

export type DeidMapping = {
  token: string
  kind: DeidKind
  originalValue: string
  entityUuid?: string
}

type PatternRule = {
  kind: DeidKind
  regex: RegExp
}

export type DeidPatternConfig = {
  kind: DeidKind
  pattern: string
  flags?: string
}

const DEFAULT_PATTERN_RULES: PatternRule[] = [
  {
    kind: `email`,
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    kind: `phone`,
    regex: /\b(?:\+?\d[\d\s\-().]{7,}\d)\b/g,
  },
  {
    kind: `ssn`,
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
]

/**
 * Returns the default regex pack used by I6 when no tenant override exists.
 */
export function getDefaultDeidPatternConfigs(): DeidPatternConfig[] {

  return [
    {
      kind: `email`,
      pattern: `\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b`,
      flags: `gi`,
    },
    {
      kind: `phone`,
      pattern: `\\b(?:\\+?\\d[\\d\\s\\-().]{7,}\\d)\\b`,
      flags: `g`,
    },
    {
      kind: `ssn`,
      pattern: `\\b\\d{3}-\\d{2}-\\d{4}\\b`,
      flags: `g`,
    },
  ]
}

function toPatternRules(configs?: DeidPatternConfig[]): PatternRule[] {
  if (!configs || configs.length === 0) {
    return DEFAULT_PATTERN_RULES
  }

  const compiled: PatternRule[] = []
  for (const config of configs) {
    const flags = normalizeFlags(config.flags)
    try {
      compiled.push({
        kind: config.kind,
        regex: new RegExp(config.pattern, flags),
      })
    } catch {
      continue
    }
  }

  if (compiled.length === 0) {
    return DEFAULT_PATTERN_RULES
  }

  return compiled
}

function normalizeFlags(rawFlags?: string): string {
  const seed = rawFlags ?? `g`
  const withGlobal = seed.includes(`g`) ? seed : `${seed}g`
  return Array.from(new Set(withGlobal.split(``))).join(``)
}

/**
 * Applies deterministic token replacement for known PII regex families.
 *
 * @param markdown - Extracted markdown text from I5.
 * @returns Redacted markdown plus mapping rows for optional re-identification.
 *
 * Invariants:
 *
 * - The same original value for one kind maps to one token per invocation.
 * - Token format is `<PII_<KIND>_<UUID>>`.
 * - Same PII value in a run reuses the same UUID token (stable map for de-id/re-id).
 */
export function deidentifyMarkdown(
  markdown: string,
  patternConfigs?: DeidPatternConfig[],
): {
  transformedMarkdown: string
  mappings: DeidMapping[]
  redactionCount: number
} {

  let transformedMarkdown = markdown
  const mappings: DeidMapping[] = []
  const rules = toPatternRules(patternConfigs)

  for (const rule of rules) {
    const seen = new Map<string, string>()
    const seenUuids = new Map<string, string>()
    transformedMarkdown = transformedMarkdown.replace(rule.regex, (match) => {
      const normalized = match.trim()
      const existingToken = seen.get(normalized)
      if (existingToken) {
        return existingToken
      }
      const entityUuid = randomUUID()
      const token = `<PII_${rule.kind.toUpperCase()}_${entityUuid}>`
      seen.set(normalized, token)
      seenUuids.set(normalized, entityUuid)
      mappings.push({
        token,
        kind: rule.kind,
        originalValue: normalized,
        entityUuid,
      })
      return token
    })
  }

  return {
    transformedMarkdown,
    mappings,
    redactionCount: mappings.length,
  }
}

/**
 * Replaces de-identification tokens with the original sensitive values.
 *
 * @param redactedText - Text containing one or more de-id tokens.
 * @param mappings - Token map rows from transform persistence.
 */
export function reidentifyText(
  redactedText: string,
  mappings: DeidMapping[],
): string {

  let output = redactedText
  for (const mapping of mappings) {
    output = output.split(mapping.token).join(mapping.originalValue)
  }
  return output
}
