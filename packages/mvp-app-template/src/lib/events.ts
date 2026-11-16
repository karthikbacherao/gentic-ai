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
  metadata?: Record<string, string | number | boolean>;
};

type TrackOptions = {
  ingestUrl: string;
  ingestToken: string;
};

export async function trackExperimentEvent(
  options: TrackOptions,
  payload: ExperimentEventPayload,
): Promise<void> {
  const { ingestUrl, ingestToken } = options;
  if (!ingestUrl) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[experiment-event]', payload);
    }
    return;
  }

  // Never hit localhost/private ingest from a public page — browsers prompt for LAN access.
  const isLocalIngest = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(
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

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (ingestToken) {
    headers.Authorization = `Bearer ${ingestToken}`;
  }

  try {
    await fetch(ingestUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...payload,
        occurredAt: new Date().toISOString(),
      }),
      keepalive: true,
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Failed to send experiment event', error);
    }
  }
}