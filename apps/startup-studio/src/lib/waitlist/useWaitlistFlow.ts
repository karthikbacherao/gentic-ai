'use client';

import * as React from 'react';
import { getOrCreateSessionId, trackEvent } from '@/lib/analytics/client';
import { logTelemetry, TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import {
  emptyWaitlistFormData,
  type FounderPersona,
  type FounderStage,
  type MainBottleneck,
  type WaitlistFlowStep,
  type WaitlistFormData,
} from './types';

export type UseWaitlistFlowResult = {
  /** True after the user successfully completes Step 1 (email capture). */
  isSubmitted: boolean;
  formData: WaitlistFormData;
  flowStep: WaitlistFlowStep;
  loading: boolean;
  error: string | null;
  setEmailDraft: (email: string) => void;
  submitEmail: (email: string) => Promise<boolean>;
  selectPersona: (persona: FounderPersona) => void;
  selectStage: (stage: FounderStage) => void;
  selectBottleneck: (bottleneck: MainBottleneck) => void;
  setBottleneckOther: (value: string) => void;
  completeApplication: () => Promise<boolean>;
  resetError: () => void;
  focusCapture: () => void;
};

export function useWaitlistFlow(): UseWaitlistFlowResult {
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [formData, setFormData] = React.useState<WaitlistFormData>(emptyWaitlistFormData);
  const [flowStep, setFlowStep] = React.useState<WaitlistFlowStep>('capture');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setEmailDraft = React.useCallback((email: string) => {
    setFormData((prev) => ({ ...prev, email }));
  }, []);

  const submitEmail = React.useCallback(async (email: string) => {
    const trimmed = email.trim();
    setLoading(true);
    setError(null);

    try {
      const sessionId = getOrCreateSessionId();
      await logTelemetry(TELEMETRY_EVENTS.heroEmailSubmitted, {
        emailDomain: trimmed.split('@')[1] ?? null,
      });

      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          sessionId,
          source: 'landing-hero',
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error || 'Could not join waitlist. Try again.');
        return false;
      }

      setFormData((prev) => ({ ...prev, email: trimmed.toLowerCase() }));
      setIsSubmitted(true);
      setFlowStep('qualify');
      return true;
    } catch {
      setError('Network error. Check your connection and try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const selectPersona = React.useCallback((persona: FounderPersona) => {
    setFormData((prev) => ({ ...prev, founderPersona: persona }));
    void logTelemetry(TELEMETRY_EVENTS.personaSelected, {
      founderPersona: persona,
    });
  }, []);

  const selectStage = React.useCallback((stage: FounderStage) => {
    setFormData((prev) => ({ ...prev, stage }));
    void trackEvent('survey_step', 'stage_selected', { stage });
  }, []);

  const selectBottleneck = React.useCallback((bottleneck: MainBottleneck) => {
    setFormData((prev) => ({
      ...prev,
      mainBottleneck: bottleneck,
      bottleneckOther: bottleneck === 'Other' ? prev.bottleneckOther : '',
    }));
    void trackEvent('survey_step', 'bottleneck_selected', { mainBottleneck: bottleneck });
  }, []);

  const setBottleneckOther = React.useCallback((value: string) => {
    setFormData((prev) => ({ ...prev, bottleneckOther: value }));
  }, []);

  const completeApplication = React.useCallback(async () => {
    const { email, founderPersona, stage, mainBottleneck, bottleneckOther } = formData;
    if (!email || !founderPersona || !stage || !mainBottleneck) {
      setError('Please answer all three questions.');
      return false;
    }
    if (mainBottleneck === 'Other' && bottleneckOther.trim().length < 3) {
      setError('Please describe your bottleneck.');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const sessionId = getOrCreateSessionId();
      const response = await fetch('/api/waitlist', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          sessionId,
          background: founderPersona,
          stage,
          bottleneck: mainBottleneck,
          metadata:
            mainBottleneck === 'Other'
              ? { bottleneckOther: bottleneckOther.trim() }
              : undefined,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        return false;
      }

      await logTelemetry(TELEMETRY_EVENTS.qualificationSurveyCompleted, {
        founderPersona,
        stage,
        mainBottleneck,
        bottleneckOther: mainBottleneck === 'Other' ? bottleneckOther.trim() : null,
      });

      setFlowStep('confirm');
      return true;
    } catch {
      setError('Something went wrong. Please try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, [formData]);

  const resetError = React.useCallback(() => setError(null), []);

  const focusCapture = React.useCallback(() => {
    setFlowStep('capture');
    const input = document.getElementById('launchos-hero-email-input');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (input as HTMLInputElement).focus();
    }
  }, []);

  return {
    isSubmitted,
    formData,
    flowStep,
    loading,
    error,
    setEmailDraft,
    submitEmail,
    selectPersona,
    selectStage,
    selectBottleneck,
    setBottleneckOther,
    completeApplication,
    resetError,
    focusCapture,
  };
}
