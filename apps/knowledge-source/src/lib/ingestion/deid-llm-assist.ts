/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/deid-llm-assist
 *
 * Optional Gemini-assisted PII candidate discovery for I6 (policy + env gated).
 */

import { createUserContent, type GoogleGenAI } from '@google/genai'
import { randomUUID } from 'node:crypto'
import { createGoogleGenAIClient } from '@/lib/services/google-genai-client'
import type { DeidMapping } from '@/lib/ingestion/deid-transform'
import type { IngestTransformPolicy } from '@/lib/ingestion/ingest-transform-policy'

const TRUE = `true`
const DEFAULT_DEID_LLM_MODEL = `gemini-2.0-flash`
const DEFAULT_MAX_CANDIDATES = 25
const DEFAULT_MAX_INPUT_CHARS = 12_000

const LLM_DEID_PROMPT = `
You identify sensitive personally identifiable information (PII) in text.
Return ONLY a JSON array (no markdown fences, no commentary) of objects:
[{"kind":"person_name|address|id_number|account|other","originalValue":"exact substring"}]

Rules:
- Include at most ${DEFAULT_MAX_CANDIDATES} candidates.
- originalValue MUST be copied verbatim from the input text.
- Skip emails, phone numbers, and SSN-style values (handled elsewhere).
- Skip any value listed under "already redacted".
- Do not invent values that are not present in the text.
`.trim()

export type LlmDeidCandidate = {
  kind: string
  originalValue: string
}

export type LlmDeidAssistResult = {
  candidates: LlmDeidCandidate[]
  model: string | null
  applied: boolean
  error?: string
}

/**
 * Returns whether LLM-assisted mapping is active for this request.
 *
 * @param policy - Resolved tenant transform policy.
 *
 * Invariants:
 *
 * - Requires both tenant policy `enableLlmAssist` and env
 *   `KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST=true`.
 */
export function isLlmDeidAssistEnabled(
  policy: Pick<IngestTransformPolicy, `enableLlmAssist`>,
): boolean {
  if (!policy.enableLlmAssist) {
    return false
  }
  return process.env.KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST?.toLowerCase() ===
    TRUE
}

/**
 * Asks Gemini for additional PII mapping candidates (fail-safe).
 *
 * @param markdown - Source markdown (pre-regex) for span discovery.
 * @param existingMappings - Regex mappings already applied.
 * @param client - Optional mocked Gemini client for tests.
 *
 * Invariants:
 *
 * - Never throws; returns empty candidates on model/parse failure.
 * - Candidates are not applied here; caller merges via
 *   {@link mergeLlmDeidCandidates}.
 */
export async function proposeLlmDeidMappingCandidates(
  markdown: string,
  existingMappings: DeidMapping[],
  client?: GoogleGenAI,
): Promise<LlmDeidAssistResult> {

  const model = resolveDeidLlmModel()
  const excerpt = truncateForLlm(markdown)

  if (!excerpt.trim()) {
    return { candidates: [], model, applied: false }
  }

  const redactedList = existingMappings
    .map((row) => row.originalValue)
    .slice(0, 100)
    .join(`\n`)

  const userText =
    `${LLM_DEID_PROMPT}\n\n` +
    `already redacted:\n${redactedList || `(none)`}\n\n` +
    `text:\n${excerpt}`

  try {
    const ai = client ?? createGoogleGenAIClient()
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([userText]),
    })

    const raw = response.text?.trim()
    if (!raw) {
      return {
        candidates: [],
        model,
        applied: false,
        error: `empty model response`,
      }
    }

    const candidates = parseLlmCandidateJson(raw)
    return {
      candidates: dedupeCandidates(candidates, existingMappings),
      model,
      applied: true,
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : `LLM de-id assist failed`
    console.error(`LLM de-id assist failed`, { model, message })
    return {
      candidates: [],
      model,
      applied: false,
      error: message,
    }
  }
}

/**
 * Applies LLM-proposed spans on top of regex-transformed markdown.
 *
 * @param transformedMarkdown - Text after regex de-id.
 * @param existingMappings - Regex mapping rows (mutated copy returned).
 * @param candidates - LLM-proposed additional spans.
 */
export function mergeLlmDeidCandidates(
  transformedMarkdown: string,
  existingMappings: DeidMapping[],
  candidates: LlmDeidCandidate[],
): {
  transformedMarkdown: string
  mappings: DeidMapping[]
  llmAddedCount: number
} {

  let output = transformedMarkdown
  const mappings = [...existingMappings]
  const knownValues = new Set(
    mappings.map((row) => normalizeValue(row.originalValue)),
  )
  const perKindCount = new Map<string, number>()

  for (const mapping of mappings) {
    if (mapping.token.startsWith(`<PII_LLM_`)) {
      const kind = mapping.kind
      perKindCount.set(kind, (perKindCount.get(kind) ?? 0) + 1)
    }
  }

  let llmAddedCount = 0

  for (const candidate of candidates) {
    const value = candidate.originalValue.trim()
    if (value.length < 2) {
      continue
    }
    const normalized = normalizeValue(value)
    if (knownValues.has(normalized)) {
      continue
    }
    if (!output.includes(value)) {
      continue
    }

    const kind = sanitizeKind(candidate.kind)
    const next = (perKindCount.get(kind) ?? 0) + 1
    perKindCount.set(kind, next)
    const entityUuid = randomUUID()
    const token = `<PII_LLM_${kind.toUpperCase()}_${entityUuid}>`

    output = output.split(value).join(token)
    mappings.push({ token, kind, originalValue: value, entityUuid })
    knownValues.add(normalized)
    llmAddedCount += 1
  }

  return {
    transformedMarkdown: output,
    mappings,
    llmAddedCount,
  }
}

function resolveDeidLlmModel(): string {
  return process.env.KNOWLEDGE_INGEST_DEID_LLM_MODEL?.trim() ||
    process.env.KNOWLEDGE_EXTRACT_MODEL?.trim() ||
    DEFAULT_DEID_LLM_MODEL
}

function truncateForLlm(markdown: string): string {
  const maxChars = Number.parseInt(
    process.env.KNOWLEDGE_INGEST_DEID_LLM_MAX_CHARS ??
      String(DEFAULT_MAX_INPUT_CHARS),
    10,
  )
  const limit = Number.isFinite(maxChars) && maxChars > 0
    ? maxChars
    : DEFAULT_MAX_INPUT_CHARS

  if (markdown.length <= limit) {
    return markdown
  }
  return markdown.slice(0, limit)
}

function parseLlmCandidateJson(raw: string): LlmDeidCandidate[] {
  const jsonText = stripJsonFence(raw)
  const parsed = JSON.parse(jsonText) as unknown
  if (!Array.isArray(parsed)) {
    return []
  }

  const maxCandidates = Number.parseInt(
    process.env.KNOWLEDGE_INGEST_DEID_LLM_MAX_CANDIDATES ??
      String(DEFAULT_MAX_CANDIDATES),
    10,
  )
  const limit = Number.isFinite(maxCandidates) && maxCandidates > 0
    ? maxCandidates
    : DEFAULT_MAX_CANDIDATES

  const rows: LlmDeidCandidate[] = []
  for (const item of parsed.slice(0, limit)) {
    if (!item || typeof item !== `object` || Array.isArray(item)) {
      continue
    }
    const record = item as Record<string, unknown>
    const originalValue =
      typeof record.originalValue === `string`
        ? record.originalValue.trim()
        : ``
    const kind =
      typeof record.kind === `string` ? record.kind.trim() : `other`
    if (!originalValue) {
      continue
    }
    rows.push({ kind: sanitizeKind(kind), originalValue })
  }

  return rows
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, ``)
      .replace(/\s*```$/, ``)
      .trim()
  }
  return trimmed
}

function dedupeCandidates(
  candidates: LlmDeidCandidate[],
  existingMappings: DeidMapping[],
): LlmDeidCandidate[] {

  const seen = new Set(
    existingMappings.map((row) => normalizeValue(row.originalValue)),
  )
  const unique: LlmDeidCandidate[] = []

  for (const candidate of candidates) {
    const key = normalizeValue(candidate.originalValue)
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    unique.push(candidate)
  }

  return unique
}

function normalizeValue(value: string): string {
  return value.trim().toLowerCase()
}

function sanitizeKind(kind: string): string {
  const cleaned = kind.replace(/[^a-z0-9_]/gi, `_`).toLowerCase()
  return cleaned.length > 0 ? cleaned : `other`
}
