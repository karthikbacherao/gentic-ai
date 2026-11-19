import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import { useWaitlistFlow } from '@/lib/waitlist/useWaitlistFlow';

const logTelemetry = vi.fn(async () => undefined);
const trackEvent = vi.fn(async () => undefined);

vi.mock('@/lib/analytics/telemetry', async () => {
  const actual = await vi.importActual<typeof import('@/lib/analytics/telemetry')>(
    '@/lib/analytics/telemetry',
  );
  return {
    ...actual,
    logTelemetry: (...args: unknown[]) => logTelemetry(...args),
  };
});

vi.mock('@/lib/analytics/client', () => ({
  getOrCreateSessionId: vi.fn(() => 'test-session-id'),
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

describe('useWaitlistFlow', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = originalFetch;
  });

  it('starts with isSubmitted=false and empty formData', () => {
    const { result } = renderHook(() => useWaitlistFlow());
    expect(result.current.isSubmitted).toBe(false);
    expect(result.current.formData).toEqual({
      email: '',
      founderPersona: null,
      stage: null,
      mainBottleneck: null,
      bottleneckOther: '',
    });
    expect(result.current.flowStep).toBe('capture');
  });

  it('marks isSubmitted and advances to qualify after email submit', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'w1' }),
    }) as typeof fetch;

    const { result } = renderHook(() => useWaitlistFlow());

    await act(async () => {
      const ok = await result.current.submitEmail('founder@example.com');
      expect(ok).toBe(true);
    });

    expect(result.current.isSubmitted).toBe(true);
    expect(result.current.formData.email).toBe('founder@example.com');
    expect(result.current.flowStep).toBe('qualify');
    expect(logTelemetry).toHaveBeenCalledWith(
      TELEMETRY_EVENTS.heroEmailSubmitted,
      expect.objectContaining({ emailDomain: 'example.com' }),
    );
  });

  it('logs persona_selected when founder persona chip is chosen', () => {
    const { result } = renderHook(() => useWaitlistFlow());

    act(() => {
      result.current.selectPersona('Technical');
    });

    expect(result.current.formData.founderPersona).toBe('Technical');
    expect(logTelemetry).toHaveBeenCalledWith(TELEMETRY_EVENTS.personaSelected, {
      founderPersona: 'Technical',
    });
  });

  it('completes application, logs qualification_survey_completed, and shows confirm', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'w1', status: 'qualified' }),
    }) as typeof fetch;

    const { result } = renderHook(() => useWaitlistFlow());

    await act(async () => {
      await result.current.submitEmail('founder@example.com');
    });

    act(() => {
      result.current.selectPersona('Growth');
      result.current.selectStage('Building MVP');
      result.current.selectBottleneck('Scope Creep');
    });

    await act(async () => {
      const ok = await result.current.completeApplication();
      expect(ok).toBe(true);
    });

    await waitFor(() => {
      expect(result.current.flowStep).toBe('confirm');
    });

    expect(logTelemetry).toHaveBeenCalledWith(
      TELEMETRY_EVENTS.qualificationSurveyCompleted,
      expect.objectContaining({
        founderPersona: 'Growth',
        stage: 'Building MVP',
        mainBottleneck: 'Scope Creep',
      }),
    );

    const patchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.find(
      (call) => (call[1] as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(patchCall).toBeTruthy();
    expect(JSON.parse((patchCall?.[1] as RequestInit).body as string)).toMatchObject({
      email: 'founder@example.com',
      background: 'Growth',
      stage: 'Building MVP',
      bottleneck: 'Scope Creep',
    });
  });
});
