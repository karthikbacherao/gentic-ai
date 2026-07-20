/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SESSION_POLICY,
  buildTranscriptReplayClientContents,
  mergeSessionPolicy,
  normalizeSessionPolicy,
} from '@/lib/websocket/session-policy';

describe('normalizeSessionPolicy', () => {
  it('returns defaults for empty input', () => {
    expect(normalizeSessionPolicy(undefined)).toEqual(DEFAULT_SESSION_POLICY);
    expect(normalizeSessionPolicy({})).toEqual(DEFAULT_SESSION_POLICY);
  });

  it('clamps idleTimeoutMs and enforces idle ≤ hardEnd', () => {
    const policy = normalizeSessionPolicy({
      idleTimeoutMs: 9_999_999,
      hardEndTimeoutMs: 400_000,
    });
    expect(policy.hardEndTimeoutMs).toBe(400_000);
    expect(policy.idleTimeoutMs).toBe(400_000);
  });

  it('accepts idleBehavior end', () => {
    expect(normalizeSessionPolicy({ idleBehavior: 'end' }).idleBehavior).toBe('end');
  });

  it('defaults context compression to follow resumption flag', () => {
    expect(
      normalizeSessionPolicy({ enableSessionResumption: false }).enableContextWindowCompression,
    ).toBe(false);
    expect(
      normalizeSessionPolicy({
        enableSessionResumption: false,
        enableContextWindowCompression: true,
      }).enableContextWindowCompression,
    ).toBe(true);
  });
});

describe('mergeSessionPolicy', () => {
  it('applies playground overrides on top of agent policy', () => {
    const merged = mergeSessionPolicy(
      { idleTimeoutMs: 300_000 },
      { idleTimeoutMs: 60_000, idleBehavior: 'end' },
    );
    expect(merged.idleTimeoutMs).toBe(60_000);
    expect(merged.idleBehavior).toBe('end');
  });
});

describe('buildTranscriptReplayClientContents', () => {
  it('maps roles and caps by maxTurns', () => {
    const turns = buildTranscriptReplayClientContents(
      [
        { role: 'user', content: 'hi' },
        { role: 'assistant', content: 'hello' },
        { role: 'user', content: 'bye' },
        { role: 'assistant', content: 'later' },
      ],
      1,
    );
    expect(turns).toHaveLength(2);
    expect(turns[0]).toEqual({ role: 'user', parts: [{ text: 'bye' }] });
    expect(turns[1]).toEqual({ role: 'model', parts: [{ text: 'later' }] });
  });
});
