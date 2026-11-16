'use client';

export type ExperimentEventName =
  | 'page_view'
  | 'cta_click'
  | 'email_submit'
  | 'survey_start'
  | 'survey_complete';

export type ExperimentEventPayload = {
  event: ExperimentEventName;
  armPath: string;
  utmCampaign: string;
  expId: string;
  icpId: string;
  hypId: string;
  email?: string;
  ctaLabel?: string;
  surveyAnswers?: string[];
  metadata?: Record<string, string | number | boolean>;
};

type TrackOptions = {
  ingestUrl: string;
  ingestToken: string;
};

const ANON_KEY = 'los_pd_anon';

function getOrCreateAnonId(): string {
  if (typeof window === 'undefined') return `srv_${Date.now()}`;
  try {
    const existing = window.localStorage.getItem(ANON_KEY);
    if (existing && existing.trim()) return existing.trim();
    const next =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(ANON_KEY, next);
    return next;
  } catch {
    return `anon_${Date.now()}`;
  }
}

/** Shape expected by LaunchOS `/api/pretotyping/events`. */
function toIngestBody(payload: ExperimentEventPayload) {
  return {
    event: payload.event,
    expId: payload.expId,
    icpId: payload.icpId,
    hypId: payload.hypId,
    anonId: getOrCreateAnonId(),
    path: payload.armPath,
    utm: { campaign: payload.utmCampaign },
    ...(payload.email ? { email: payload.email } : {}),
    ...(payload.ctaLabel ? { ctaLabel: payload.ctaLabel } : {}),
    ...(payload.surveyAnswers ? { surveyAnswers: payload.surveyAnswers } : {}),
    // Keep aliases for debugging / older ingest parsers
    armPath: payload.armPath,
    utmCampaign: payload.utmCampaign,
    metadata: payload.metadata,
    occurredAt: new Date().toISOString(),
  };
}

export async function trackExperimentEvent(
  options: TrackOptions,
  payload: ExperimentEventPayload,
): Promise<void> {
  const { ingestUrl, ingestToken } = options;
  if (!ingestUrl) {
    console.warn('[experiment-event] skipped — EVENT_INGEST_URL missing', payload.event);
    return;
  }

  // Never hit localhost/private ingest from a public page — browsers prompt for LAN access.
  const isLocalIngest =
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(
      ingestUrl,
    );
  const pageIsPublic =
    typeof window !== 'undefined' &&
    !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
  if (isLocalIngest && pageIsPublic) {
    console.warn(
      '[experiment-event] skipped localhost/private ingest URL on a public host',
      ingestUrl,
    );
    return;
  }

  if (!ingestToken) {
    console.warn('[experiment-event] skipped — EXPERIMENT_INGEST_TOKEN missing', payload.event);
    return;
  }

  try {
    const res = await fetch(ingestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ingestToken}`,
      },
      body: JSON.stringify(toIngestBody(payload)),
      keepalive: true,
      mode: 'cors',
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.warn(
        `[experiment-event] ingest failed (${res.status})`,
        payload.event,
        text.slice(0, 200),
      );
    }
  } catch (error) {
    console.warn('[experiment-event] network error', payload.event, error);
  }
}
