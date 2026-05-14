import { describe, expect, it, vi, afterEach } from 'vitest';
import { buildHumanApprovalHitlPayload, sha256HexUtf8 } from './hitl-resume';

describe('sha256HexUtf8', () => {
  it('matches known vector', () => {
    expect(sha256HexUtf8('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('is stable for utf8', () => {
    expect(sha256HexUtf8('café')).toBe(sha256HexUtf8('café'));
  });
});

describe('buildHumanApprovalHitlPayload', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('includes resumeTokenSha256 matching plain token', () => {
    const r = buildHumanApprovalHitlPayload({
      triggeredBy: 'INSTANCE_START',
      correlationId: 'c1',
    });
    expect(r.payloadJson.resumeTokenSha256).toBe(sha256HexUtf8(r.plainResumeToken));
    expect(r.plainResumeToken.length).toBeGreaterThan(10);
  });

  it('sets hitlExpiresAt when timeoutSeconds provided', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-15T12:00:00.000Z'));
    const r = buildHumanApprovalHitlPayload({
      triggeredBy: 'STEP_COMPLETED',
      completedStepId: 'approve',
      timeoutSeconds: 60,
    });
    expect(r.payloadJson.hitlExpiresAt).toBe('2026-01-15T12:01:00.000Z');
  });
});
