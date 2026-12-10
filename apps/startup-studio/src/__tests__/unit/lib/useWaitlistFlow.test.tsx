import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import { useWaitlistFlow } from '@/lib/waitlist/useWaitlistFlow';

const logTelemetry = vi.fn(async () => undefined);
const trackEvent = vi.fn(async () => undefined);
const reportLeadFormConversion = vi.fn();
const reportSurveyConversion = vi.fn();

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

vi.mock('@/lib/analytics/ads-conversions', () => ({
  reportLeadFormConversion: (...args: unknown[]) => reportLeadFormConversion(...args),
  reportSurveyConversion: (...args: unknown[]) => reportSurveyConversion(...args),
}));

vi.mock('@/lib/analytics/campaign-attribution', () => ({
  getStoredCampaignAttribution: vi.fn(() => ({
    utm_source: 'google',
    gclid: 'test-gclid',
  })),
  campaignAttributionAsMetadata: vi.fn((attribution: Record<string, string>) => attribution),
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
    expect(reportLeadFormConversion).toHaveBeenCalledWith(
      expect.objectContaining({ utm_icp: 'tech_founder', email_domain: 'example.com' }),
    );

    const postCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(JSON.parse((postCall[1] as RequestInit).body as string)).toMatchObject({
      metadata: expect.objectContaining({
        utm_icp: 'tech_founder',
        utm_source: 'google',
        gclid: 'test-gclid',
      }),
    });
  });

  it('logs persona_selected when founder persona chip is chosen', () => {
    const { result } = renderHook(() => useWaitlistFlow());

    act(() => {
      result.current.selectPersona('B2B SaaS / DevTool');
    });

    expect(result.current.formData.founderPersona).toBe('B2B SaaS / DevTool');
    expect(logTelemetry).toHaveBeenCalledWith(TELEMETRY_EVENTS.personaSelected, {
      founderPersona: 'B2B SaaS / DevTool',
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
      result.current.selectPersona('B2B SaaS / DevTool');
      result.current.selectBottleneck('Getting buyer interviews');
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
        founderPersona: 'B2B SaaS / DevTool',
        mainBottleneck: 'Getting buyer interviews',
        utmIcp: 'tech_founder',
      }),
    );

    const patchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.find(
      (call) => (call[1] as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(patchCall).toBeTruthy();
    expect(JSON.parse((patchCall?.[1] as RequestInit).body as string)).toMatchObject({
      email: 'founder@example.com',
      background: 'B2B SaaS / DevTool',
      bottleneck: 'Getting buyer interviews',
      metadata: expect.objectContaining({
        utm_icp: 'tech_founder',
        utm_source: 'google',
        gclid: 'test-gclid',
      }),
    });
    expect(reportSurveyConversion).toHaveBeenCalledWith(
      expect.objectContaining({
        utm_icp: 'tech_founder',
        founder_persona: 'B2B SaaS / DevTool',
        main_bottleneck: 'Getting buyer interviews',
      }),
    );
  });
});
