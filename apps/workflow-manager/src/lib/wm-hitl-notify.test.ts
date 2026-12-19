import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWmHttpMetricsForTests, getWmHttpMetricsSnapshot } from './wm-metrics';

vi.mock('@/lib/env', () => ({
  getWorkflowManagerHitlNotifyWebhookUrl: vi.fn(),
  getWorkflowManagerHitlNotifyWebhookBearer: vi.fn(),
  getWorkflowManagerHitlNotifyIncludeResumeToken: vi.fn(() => false),
}));

import {
  getWorkflowManagerHitlNotifyIncludeResumeToken,
  getWorkflowManagerHitlNotifyWebhookBearer,
  getWorkflowManagerHitlNotifyWebhookUrl,
} from '@/lib/env';
import {
  notifyHitlIfAwaitingFromAdvance,
  notifyHitlRequestedWebhook,
} from './wm-hitl-notify';

describe('wm-hitl-notify (W10)', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
    vi.mocked(getWorkflowManagerHitlNotifyWebhookUrl)
      .mockReset()
      .mockReturnValue(undefined);
    vi.mocked(getWorkflowManagerHitlNotifyWebhookBearer)
      .mockReset()
      .mockReturnValue(undefined);
    vi.mocked(getWorkflowManagerHitlNotifyIncludeResumeToken)
      .mockReset()
      .mockReturnValue(false);
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('no-ops when webhook URL is unset', async () => {
    await notifyHitlRequestedWebhook({
      tenantId: 't',
      instanceId: 'i',
      stepId: 's',
      definitionKey: 'k',
      definitionVersion: 'v',
    });
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookAttempt).toBe(0);
  });

  it('POSTs JSON when URL is set and counts attempts', async () => {
    vi.mocked(getWorkflowManagerHitlNotifyWebhookUrl).mockReturnValue('http://example.test/hitl');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await notifyHitlRequestedWebhook({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
      definitionKey: 'dk',
      definitionVersion: 'dv',
      correlationId: 'c1',
      resumeTokenSha256: 'abc',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.headers && (init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(String(init.body)).toContain('"event":"hitl_requested"');
    expect(String(init.body)).toContain('"resumeTokenSha256":"abc"');
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookAttempt).toBe(1);
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookFailure).toBe(0);
  });

  it('counts failure on non-2xx', async () => {
    vi.mocked(getWorkflowManagerHitlNotifyWebhookUrl).mockReturnValue('http://example.test/hitl');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await notifyHitlRequestedWebhook({
      tenantId: 't',
      instanceId: 'i',
      stepId: 's',
      definitionKey: 'k',
      definitionVersion: 'v',
    });
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookFailure).toBe(1);
  });
});

describe('notifyHitlIfAwaitingFromAdvance', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
    vi.mocked(getWorkflowManagerHitlNotifyWebhookUrl)
      .mockReset()
      .mockReturnValue(undefined);
    vi.mocked(getWorkflowManagerHitlNotifyWebhookBearer)
      .mockReset()
      .mockReturnValue(undefined);
    vi.mocked(getWorkflowManagerHitlNotifyIncludeResumeToken)
      .mockReset()
      .mockReturnValue(false);
  });

  it('no-ops when advance has no hitlAwaiting', async () => {
    notifyHitlIfAwaitingFromAdvance({
      tenantId: 't',
      instanceId: 'i',
      definitionKey: 'k',
      definitionVersion: 'v',
      advance: { action: 'skipped', reason: 'current_step_mismatch' },
    });
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookAttempt).toBe(0);
  });

  it('POSTs when advance includes hitlAwaiting with resumeTokenSha256', async () => {
    vi.mocked(getWorkflowManagerHitlNotifyWebhookUrl).mockReturnValue('http://example.test/hitl');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    notifyHitlIfAwaitingFromAdvance({
      tenantId: 't1',
      instanceId: 'i1',
      definitionKey: 'dk',
      definitionVersion: 'dv',
      correlationId: 'c1',
      advance: {
        action: 'enqueued_next',
        nextStepId: 'h1',
        hitlAwaiting: {
          stepId: 'h1',
          resumeToken: 'plain',
          resumeTokenSha256: 'deadbeef',
        },
      },
    });
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(
      String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body),
    ).toContain('"resumeTokenSha256":"deadbeef"');
    expect(getWmHttpMetricsSnapshot().hitlNotifyWebhookAttempt).toBe(1);
  });
});
