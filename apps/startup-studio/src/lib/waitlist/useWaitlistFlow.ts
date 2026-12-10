'use client';

import * as React from 'react';
import {
  reportLeadFormConversion,
  reportSurveyConversion,
} from '@/lib/analytics/ads-conversions';
import { getOrCreateSessionId, trackEvent } from '@/lib/analytics/client';
import {
  campaignAttributionAsMetadata,
  getStoredCampaignAttribution,
} from '@/lib/analytics/campaign-attribution';
import { logTelemetry, TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import {
  emptyWaitlistFormData,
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
  selectPersona: (persona: string) => void;
  selectStage: (stage: string) => void;
  selectBottleneck: (bottleneck: string) => void;
  setBottleneckOther: (value: string) => void;
  completeApplication: () => Promise<boolean>;
  resetError: () => void;
  focusCapture: () => void;
};

export function useWaitlistFlow(
  landingCopy: LandingCopy = techFounderLandingCopy,
): UseWaitlistFlowResult {
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [formData, setFormData] = React.useState<WaitlistFormData>(emptyWaitlistFormData);
  const [flowStep, setFlowStep] = React.useState<WaitlistFlowStep>('capture');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setEmailDraft = React.useCallback((email: string) => {
    setFormData((prev) => ({ ...prev, email }));
  }, []);

  const submitEmail = React.useCallback(
    async (email: string) => {
      const trimmed = email.trim();
      setLoading(true);
      setError(null);

      try {
        const sessionId = getOrCreateSessionId();
        await logTelemetry(TELEMETRY_EVENTS.heroEmailSubmitted, {
          emailDomain: trimmed.split('@')[1] ?? null,
          utmIcp: landingCopy.icp,
        });

        const attribution = {
          utm_icp: landingCopy.icp,
          ...campaignAttributionAsMetadata(getStoredCampaignAttribution()),
        };

        const response = await fetch('/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: trimmed,
            sessionId,
            source: 'landing-hero',
            metadata: attribution,
          }),
        });
        const data = (await response.json()) as { error?: string };

        if (!response.ok) {
          setError(data.error || landingCopy.hero.emailGenericError);
          return false;
        }

        reportLeadFormConversion({
          utm_icp: landingCopy.icp,
          email_domain: trimmed.split('@')[1] ?? null,
        });

        setFormData((prev) => ({ ...prev, email: trimmed.toLowerCase() }));
        setIsSubmitted(true);
        setFlowStep('qualify');
        return true;
      } catch {
        setError(landingCopy.hero.emailNetworkError);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [landingCopy.hero.emailGenericError, landingCopy.hero.emailNetworkError, landingCopy.icp],
  );

  const selectPersona = React.useCallback((persona: string) => {
    setFormData((prev) => ({ ...prev, founderPersona: persona }));
    void logTelemetry(TELEMETRY_EVENTS.personaSelected, {
      founderPersona: persona,
    });
  }, []);

  const selectStage = React.useCallback((stage: string) => {
    setFormData((prev) => ({ ...prev, stage }));
    void trackEvent('survey_step', 'stage_selected', { stage });
  }, []);

  const selectBottleneck = React.useCallback((bottleneck: string) => {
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
    const questions = landingCopy.waitlist.questions;
    const required = questions.filter((q) => !q.optional);

    for (const q of required) {
      const value =
        q.formKey === 'founderPersona'
          ? formData.founderPersona
          : q.formKey === 'stage'
            ? formData.stage
            : formData.mainBottleneck;
      if (!value) {
        setError(landingCopy.waitlist.incompleteError);
        return false;
      }
      if (value === 'Other' && formData.bottleneckOther.trim().length < 3) {
        setError('Please add a short detail for Other.');
        return false;
      }
    }

    const background = formData.founderPersona;
    const bottleneck = formData.mainBottleneck;
    if (!background || !bottleneck) {
      setError(landingCopy.waitlist.incompleteError);
      return false;
    }

    const stageQuestion = questions.find((q) => q.formKey === 'stage');
    const stage =
      (stageQuestion?.optional
        ? formData.stage?.trim() ||
          formData.bottleneckOther.trim() ||
          landingCopy.waitlist.defaultStage
        : formData.stage) ||
      landingCopy.waitlist.defaultStage ||
      'Independent / exploring';

    setLoading(true);
    setError(null);

    try {
      const sessionId = getOrCreateSessionId();
      const metadata: Record<string, unknown> = {
        utm_icp: landingCopy.icp,
        ...campaignAttributionAsMetadata(getStoredCampaignAttribution()),
      };
      if (formData.bottleneckOther.trim()) {
        metadata.bottleneckOther = formData.bottleneckOther.trim();
        if (landingCopy.icp === 'tech_founder') {
          metadata.incubatorProgram = formData.bottleneckOther.trim();
        }
      }

      const response = await fetch('/api/waitlist', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          sessionId,
          background,
          stage,
          bottleneck,
          metadata,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error || landingCopy.waitlist.errorFallback);
        return false;
      }

      await logTelemetry(TELEMETRY_EVENTS.qualificationSurveyCompleted, {
        founderPersona: background,
        stage,
        mainBottleneck: bottleneck,
        utmIcp: landingCopy.icp,
        bottleneckOther: formData.bottleneckOther.trim() || null,
      });

      reportSurveyConversion({
        utm_icp: landingCopy.icp,
        founder_persona: background,
        stage,
        main_bottleneck: bottleneck,
      });

      setFlowStep('confirm');
      return true;
    } catch {
      setError(landingCopy.waitlist.errorFallback);
      return false;
    } finally {
      setLoading(false);
    }
  }, [formData, landingCopy]);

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
