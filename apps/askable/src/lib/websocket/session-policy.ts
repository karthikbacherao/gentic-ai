/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/session-policy
 *
 * Per-agent idle / resume / hard-end policy for website Live API sessions.
 * Stored on AskbAgent.configuration.sessionPolicy; normalized at mint time.
 */

export type SessionIdleBehavior = 'pause' | 'end';

export type SessionLifecycleStatus = 'active' | 'idle' | 'ended';

export interface AgentSessionPolicy {
  /**
   * After this much user silence, enter idle (pause) or hard-end.
   * Default: 300_000 (5 min). Clamped [60_000, 1_800_000].
   */
  idleTimeoutMs: number;
  /**
   * Absolute max wall-clock duration of a conversation (active + idle).
   * Default: 1_800_000 (30 min). Clamped [300_000, 7_200_000].
   */
  hardEndTimeoutMs: number;
  /**
   * How long an idle conversation may be resumed.
   * Default: 3_600_000 (1 h). Clamped [300_000, 86_400_000].
   */
  resumeWindowMs: number;
  /** `pause` (default) — soft idle; `end` — legacy terminate on silence. */
  idleBehavior: SessionIdleBehavior;
  /** Enable Gemini sessionResumption in Live setup. Default: true. */
  enableSessionResumption: boolean;
  /** Enable contextWindowCompression on Live setup. Default: true. */
  enableContextWindowCompression: boolean;
  /** Max recent turns to replay if resumption handle missing. Default: 12. */
  resumeReplayMaxTurns: number;
}

export const DEFAULT_SESSION_POLICY: AgentSessionPolicy = {
  idleTimeoutMs: 300_000,
  hardEndTimeoutMs: 1_800_000,
  resumeWindowMs: 3_600_000,
  idleBehavior: 'pause',
  enableSessionResumption: true,
  enableContextWindowCompression: true,
  resumeReplayMaxTurns: 12,
};

const CLAMPS = {
  idleTimeoutMs: { min: 60_000, max: 1_800_000 },
  hardEndTimeoutMs: { min: 300_000, max: 7_200_000 },
  resumeWindowMs: { min: 300_000, max: 86_400_000 },
  resumeReplayMaxTurns: { min: 0, max: 40 },
} as const;

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(n)));
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

/**
 * Normalize raw agent/playground sessionPolicy into a fully clamped policy.
 */
export function normalizeSessionPolicy(raw?: unknown): AgentSessionPolicy {
  const record = asRecord(raw) ?? {};
  const defaults = DEFAULT_SESSION_POLICY;

  let idleTimeoutMs = clampNumber(
    record.idleTimeoutMs,
    defaults.idleTimeoutMs,
    CLAMPS.idleTimeoutMs.min,
    CLAMPS.idleTimeoutMs.max,
  );
  const hardEndTimeoutMs = clampNumber(
    record.hardEndTimeoutMs,
    defaults.hardEndTimeoutMs,
    CLAMPS.hardEndTimeoutMs.min,
    CLAMPS.hardEndTimeoutMs.max,
  );
  if (idleTimeoutMs > hardEndTimeoutMs) {
    idleTimeoutMs = hardEndTimeoutMs;
  }

  const idleBehavior: SessionIdleBehavior =
    record.idleBehavior === 'end' ? 'end' : 'pause';

  const enableSessionResumption =
    record.enableSessionResumption === false || record.enableSessionResumption === 'false'
      ? false
      : true;
  // Default follows enableSessionResumption unless explicitly set.
  const enableContextWindowCompression =
    record.enableContextWindowCompression === false ||
    record.enableContextWindowCompression === 'false'
      ? false
      : record.enableContextWindowCompression === true ||
          record.enableContextWindowCompression === 'true'
        ? true
        : enableSessionResumption;

  const resumeReplayMaxTurns = clampNumber(
    record.resumeReplayMaxTurns,
    defaults.resumeReplayMaxTurns,
    CLAMPS.resumeReplayMaxTurns.min,
    CLAMPS.resumeReplayMaxTurns.max,
  );

  return {
    idleTimeoutMs,
    hardEndTimeoutMs,
    resumeWindowMs: clampNumber(
      record.resumeWindowMs,
      defaults.resumeWindowMs,
      CLAMPS.resumeWindowMs.min,
      CLAMPS.resumeWindowMs.max,
    ),
    idleBehavior,
    enableSessionResumption,
    enableContextWindowCompression,
    resumeReplayMaxTurns,
  };
}

/** Merge playground override on top of agent policy, then normalize. */
export function mergeSessionPolicy(
  agentPolicy: unknown,
  playgroundOverride?: unknown,
): AgentSessionPolicy {
  const base = asRecord(agentPolicy) ?? {};
  const override = asRecord(playgroundOverride);
  if (!override) {
    return normalizeSessionPolicy(base);
  }
  return normalizeSessionPolicy({ ...base, ...override });
}

export type ConversationTranscriptMessage = {
  role: 'user' | 'assistant';
  content: string;
};

/**
 * Build Gemini clientContent turns from recent transcript for resume replay.
 * Returns newest-last turns, capped by maxTurns (counting user+assistant pairs loosely as messages).
 */
export function buildTranscriptReplayClientContents(
  transcript: ConversationTranscriptMessage[],
  maxTurns: number,
): Array<{ role: string; parts: Array<{ text: string }> }> {
  if (!Array.isArray(transcript) || maxTurns <= 0) {
    return [];
  }
  const maxMessages = Math.max(0, maxTurns * 2);
  const slice = transcript
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim() }))
    .filter((m) => m.content.length > 0)
    .slice(-maxMessages);

  return slice.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
}

/** Resume nudge after soft idle reconnect. */
export const SESSION_RESUME_NUDGE_TEXT =
  'The user is continuing a paused conversation. Continue naturally from prior context; do not re-introduce yourself unless asked.';
