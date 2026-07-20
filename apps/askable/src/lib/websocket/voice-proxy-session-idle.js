/**
 * Pure helpers for website session idle / resume (used by voice-proxy.js).
 * CommonJS so the JS proxy can require without TS path issues.
 */

const DEFAULT_SESSION_POLICY = {
  idleTimeoutMs: 300000,
  hardEndTimeoutMs: 1800000,
  resumeWindowMs: 3600000,
  idleBehavior: 'pause',
  enableSessionResumption: true,
  enableContextWindowCompression: true,
  resumeReplayMaxTurns: 12,
};

function clampNumber(value, fallback, min, max) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function normalizeSessionPolicy(raw) {
  const record = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const defaults = DEFAULT_SESSION_POLICY;
  let idleTimeoutMs = clampNumber(record.idleTimeoutMs, defaults.idleTimeoutMs, 60000, 1800000);
  const hardEndTimeoutMs = clampNumber(
    record.hardEndTimeoutMs,
    defaults.hardEndTimeoutMs,
    300000,
    7200000,
  );
  if (idleTimeoutMs > hardEndTimeoutMs) idleTimeoutMs = hardEndTimeoutMs;
  const idleBehavior = record.idleBehavior === 'end' ? 'end' : 'pause';
  const enableSessionResumption =
    record.enableSessionResumption === false || record.enableSessionResumption === 'false'
      ? false
      : true;
  const enableContextWindowCompression =
    record.enableContextWindowCompression === false ||
    record.enableContextWindowCompression === 'false'
      ? false
      : record.enableContextWindowCompression === true ||
          record.enableContextWindowCompression === 'true'
        ? true
        : enableSessionResumption;
  return {
    idleTimeoutMs,
    hardEndTimeoutMs,
    resumeWindowMs: clampNumber(record.resumeWindowMs, defaults.resumeWindowMs, 300000, 86400000),
    idleBehavior,
    enableSessionResumption,
    enableContextWindowCompression,
    resumeReplayMaxTurns: clampNumber(
      record.resumeReplayMaxTurns,
      defaults.resumeReplayMaxTurns,
      0,
      40,
    ),
  };
}

function resolveSessionPolicyFromSession(session) {
  return normalizeSessionPolicy(session?.sessionPolicy);
}

function shouldSoftIdle(policy) {
  return policy.idleBehavior !== 'end';
}

function isResumeExpired(session, now = Date.now()) {
  if (session?.lifecycleStatus !== 'idle') return false;
  if (typeof session.resumeUntil === 'number' && Number.isFinite(session.resumeUntil)) {
    return now > session.resumeUntil;
  }
  return false;
}

function canResumeSession(session, now = Date.now()) {
  if (!session) return false;
  if (session.lifecycleStatus === 'ended') return false;
  if (session.lifecycleStatus === 'idle') {
    return !isResumeExpired(session, now);
  }
  return true;
}

function buildTranscriptReplayClientContents(transcript, maxTurns) {
  if (!Array.isArray(transcript) || maxTurns <= 0) return [];
  const maxMessages = Math.max(0, maxTurns * 2);
  return transcript
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: String(m.content).trim() }))
    .filter((m) => m.content.length > 0)
    .slice(-maxMessages)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
}

function extractResumptionHandle(message) {
  const update =
    message?.sessionResumptionUpdate ||
    message?.session_resumption_update ||
    message?.sessionResumption ||
    message?.session_resumption;
  if (!update || typeof update !== 'object') return null;
  const handle =
    (typeof update.newHandle === 'string' && update.newHandle) ||
    (typeof update.new_handle === 'string' && update.new_handle) ||
    (typeof update.handle === 'string' && update.handle) ||
    null;
  return handle;
}

function resolveSessionRedisTtlSeconds(policy) {
  const resumeMs = policy?.resumeWindowMs ?? DEFAULT_SESSION_POLICY.resumeWindowMs;
  return Math.min(86400, Math.max(3600, Math.ceil(resumeMs / 1000)));
}

const SESSION_RESUME_NUDGE_TEXT =
  'The user is continuing a paused conversation. Continue naturally from prior context; do not re-introduce yourself unless asked.';

module.exports = {
  DEFAULT_SESSION_POLICY,
  normalizeSessionPolicy,
  resolveSessionPolicyFromSession,
  shouldSoftIdle,
  isResumeExpired,
  canResumeSession,
  buildTranscriptReplayClientContents,
  extractResumptionHandle,
  resolveSessionRedisTtlSeconds,
  SESSION_RESUME_NUDGE_TEXT,
};
