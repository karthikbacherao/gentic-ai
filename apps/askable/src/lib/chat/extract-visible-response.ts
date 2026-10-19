/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/chat/extract-visible-response
 *
 * Strip Gemini thinking / deliberation leaks from assistant chat text so live
 * UI shows only the spoken (or Response) content.
 */

const RESPONSE_SECTION =
  /(?:^|\n)\s*(?:\*\*|__|#+\s*)?(?:Response|Answer|Final\s*Response)(?:\*\*|__)?\s*[:.\-–—]?\s*\n?([\s\S]*)$/i;

const THOUGHTS_OR_DECISIONS_HEADER =
  /(?:^|\n)\s*(?:\*\*|__|#+\s*)?(Thoughts?|Thinking|Reasoning|Internal\s*Monologue|Decisions?|Decision\s*Patterns?)(?:\*\*|__)?\s*[:.\-–—]?\s*/i;

const PLAN_PREFIX = /^(?:plan|steps?|approach|outline|strategy)\s*:\s*/i;

/** Spoken reply often glued after the last numbered planning step. */
const SPOKEN_TAIL_AFTER_STEP =
  /\d+\.\s+[\s\S]*?(?:[.?!]"?)\s*((?:Hi\b|Hello\b|Hey\b|Sure\b|Of course\b|Absolutely\b|Thanks\b|Thank you\b|I'd\b|I can\b|I('m| am)\b|What\b|How\b|Yes\b|No\b|Great\b|Okay\b|Ok\b)[\s\S]*)$/i;

function extractSpokenTailAfterPlan(text: string): string | null {
  const trimmed = text.trim();
  if (!PLAN_PREFIX.test(trimmed) && !/^\s*\d+\.\s+(?:Respond with|Ask|Say|Greet)\b/i.test(trimmed)) {
    return null;
  }

  // Prefer prose after a blank line following the plan.
  const blocks = trimmed.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length >= 2) {
    const last = blocks[blocks.length - 1]!;
    if (last && !PLAN_PREFIX.test(last) && !/^\d+\.\s+/.test(last)) {
      return last;
    }
  }

  const glued = trimmed.match(SPOKEN_TAIL_AFTER_STEP);
  if (glued?.[1]?.trim()) {
    return glued[1].trim();
  }

  return null;
}

/** True when text looks like a Gemini thinking monologue, not a user-facing reply. */
export function isLikelyThinkingMonologue(text: string): boolean {
  const t = text.trim();
  if (!t) return true;

  // Explicit Response/Answer section means user-facing content is present.
  if (RESPONSE_SECTION.test(t)) {
    return false;
  }

  // plan: … with spoken reply already present → not a pure monologue.
  if (extractSpokenTailAfterPlan(t)) {
    return false;
  }

  if (PLAN_PREFIX.test(t) || /^\s*\d+\.\s+(?:Respond with|Ask|Say|Greet)\b/i.test(t)) {
    return true;
  }

  if (THOUGHTS_OR_DECISIONS_HEADER.test(t)) {
    return true;
  }

  const markdownHeaders = (t.match(/\*\*[^*]+\*\*/g) ?? []).length;
  if (markdownHeaders >= 2) return true;
  if (/^\*\*[^*]+\*\*/m.test(t) && t.length > 200) return true;
  if (
    /\bI've been instructed\b|\bI'm finalizing\b|\bI'm crafting\b|\bMy priorities\b|\bInitiating Introductions\b/i.test(
      t,
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Return user-visible assistant prose: prefer an explicit Response section,
 * otherwise strip Thoughts/Decisions/plan blocks, otherwise drop pure thinking monologues.
 */
export function extractVisibleAssistantResponse(raw: string): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return '';

  const responseMatch = trimmed.match(RESPONSE_SECTION);
  if (responseMatch?.[1]?.trim()) {
    return responseMatch[1].trim();
  }

  const planSpoken = extractSpokenTailAfterPlan(trimmed);
  if (planSpoken) {
    return planSpoken;
  }

  if (
    !THOUGHTS_OR_DECISIONS_HEADER.test(trimmed) &&
    !PLAN_PREFIX.test(trimmed) &&
    !isLikelyThinkingMonologue(trimmed)
  ) {
    return trimmed;
  }

  const withoutDeliberation = trimmed
    .replace(
      /(?:^|\n)\s*(?:\*\*|__|#+\s*)?(Thoughts?|Thinking|Reasoning|Internal\s*Monologue)(?:\*\*|__)?\s*[:.\-–—]?[\s\S]*?(?=(?:\n\s*(?:\*\*|__|#+\s*)?(?:Decisions?|Decision\s*Patterns?|Response|Answer|Final\s*Response)(?:\*\*|__)?\s*[:.\-–—]?)|$)/gi,
      '\n',
    )
    .replace(
      /(?:^|\n)\s*(?:\*\*|__|#+\s*)?(Decisions?|Decision\s*Patterns?)(?:\*\*|__)?\s*[:.\-–—]?[\s\S]*?(?=(?:\n\s*(?:\*\*|__|#+\s*)?(?:Response|Answer|Final\s*Response)(?:\*\*|__)?\s*[:.\-–—]?)|$)/gi,
      '\n',
    )
    .replace(PLAN_PREFIX, '')
    .replace(/^\s*\d+\.\s+[^\n]+(?:\n|$)/gm, '\n')
    .replace(
      /(?:^|\n)\s*(?:\*\*|__|#+\s*)?(Thoughts?|Thinking|Reasoning|Internal\s*Monologue|Decisions?|Decision\s*Patterns?|Response|Answer|Final\s*Response)(?:\*\*|__)?\s*[:.\-–—]?\s*/gi,
      '\n',
    )
    .replace(/\*\*[^*]+\*\*\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (withoutDeliberation.length >= 12 && !isLikelyThinkingMonologue(withoutDeliberation)) {
    return withoutDeliberation;
  }

  const paragraphs = trimmed
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  for (let i = paragraphs.length - 1; i >= 0; i--) {
    const original = paragraphs[i]!;
    if (THOUGHTS_OR_DECISIONS_HEADER.test(original) || PLAN_PREFIX.test(original)) continue;
    const p = original.replace(/\*\*[^*]+\*\*\s*/g, '').trim();
    if (p.length >= 15 && !/^\*\*/.test(original) && !/^\d+\.\s+/.test(original)) return p;
  }

  return '';
}

/** Whether a modelTurn part is a Gemini thought summary (not user-facing). */
export function isThoughtPart(part: { thought?: boolean; text?: string } | null | undefined): boolean {
  return !!part && part.thought === true;
}
