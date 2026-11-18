/**
 * LaunchOS → Gentic Studio MVP App Build API client.
 */

import type { BuildProgressDraft } from '@/lib/mvp-launch/artifacts/schemas';

export type StudioMvpAppResource = {
  id: string;
  studioProjectId?: string;
  slug: string;
  title: string;
  pgSchema: string;
  stage: string;
  status: string;
  dryRun: boolean;
  appUrl?: string;
  githubUrl?: string;
  founderProgress: Array<{
    milestoneId: string;
    label: string;
    status: 'pending' | 'active' | 'done' | 'error';
    studioStage?: string;
  }>;
  technical?: {
    agentId?: string;
    lastMessage?: string;
  };
};

export type CreateMvpAppBrief = {
  launchOsProjectId: string;
  briefHash: string;
  title: string;
  pitch: string;
  tier?: 'mvp' | 'startup' | 'enterprise';
  slugHint?: string;
  tenantId?: string;
  founderUserId?: string;
  prdMarkdown: string;
  homepage: {
    sections: Array<{
      id: string;
      kind: string;
      headline: string;
      body: string;
      ctaLabel?: string;
      ctaHrefHint?: string;
      bullets?: string[];
    }>;
  };
  features: Array<{
    featId: string;
    name: string;
    moscow: string;
    valueSummary?: string;
  }>;
  journeys: Array<{
    ujId: string;
    persona: string;
    ahaOutcome: string;
    featIds: string[];
  }>;
  nfrNotes?: string;
  measurement: {
    ingestUrl: string;
    ingestToken: string;
    events: Array<'mvp_page_view' | 'mvp_signup' | 'mvp_login'>;
  };
};

function studioBaseUrl(): string {
  return (
    process.env.GENTIC_STUDIO_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_GENTIC_STUDIO_BASE_URL?.trim() ||
    ''
  );
}

/** Live Studio MVP apps only when base URL set and LAUNCHOS_STUDIO_MVP_LIVE=1. */
export function shouldCallLiveMvpStudio(): boolean {
  const live =
    process.env.LAUNCHOS_STUDIO_MVP_LIVE === '1' ||
    process.env.LAUNCHOS_STUDIO_MVP_LIVE === 'true';
  return live && Boolean(studioBaseUrl());
}

function studioAuthHeader(): HeadersInit {
  const token =
    process.env.GENTIC_STUDIO_SERVICE_TOKEN?.trim() ||
    process.env.STUDIO_SERVICE_TOKEN?.trim() ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseResponseJson(res: Response): Promise<unknown> {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('<')) {
    throw new Error(
      `Studio returned HTML (${res.status}) instead of JSON — check GENTIC_STUDIO_BASE_URL and /api/mvp-apps.`,
    );
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    throw new Error(`Studio returned non-JSON (${res.status}): ${trimmed.slice(0, 120)}`);
  }
}

async function studioFetch(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<{ ok: boolean; status: number; json: unknown }> {
  const base = studioBaseUrl();
  if (!base) throw new Error('GENTIC_STUDIO_BASE_URL is not set');

  const timeoutMs =
    init?.timeoutMs ?? Number(process.env.LAUNCHOS_STUDIO_FETCH_TIMEOUT_MS || 180000);
  const { timeoutMs: _timeoutMs, ...fetchInit } = init || {};
  void _timeoutMs;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
      ...fetchInit,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...studioAuthHeader(),
        ...(fetchInit.headers || {}),
      },
    });
    const json = await parseResponseJson(res);
    return { ok: res.ok, status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

function asApp(json: unknown): StudioMvpAppResource {
  const root = json as { app?: StudioMvpAppResource; success?: boolean; error?: string };
  if (!root.app) {
    throw new Error(root.error || 'Studio MVP app response missing app');
  }
  return root.app;
}

export async function createStudioMvpApp(
  brief: CreateMvpAppBrief,
): Promise<StudioMvpAppResource> {
  const { ok, status, json } = await studioFetch('/api/mvp-apps', {
    method: 'POST',
    body: JSON.stringify({ ...brief, skipQuestionnaire: true, tier: brief.tier || 'mvp' }),
  });
  if (!ok) {
    const err = (json as { error?: string })?.error || `Studio create failed (${status})`;
    throw new Error(err);
  }
  return asApp(json);
}

export async function getStudioMvpApp(id: string): Promise<StudioMvpAppResource> {
  const { ok, status, json } = await studioFetch(`/api/mvp-apps/${id}`, { method: 'GET' });
  if (!ok) {
    const err = (json as { error?: string })?.error || `Studio get failed (${status})`;
    throw new Error(err);
  }
  return asApp(json);
}

export async function advanceStudioMvpApp(
  id: string,
  until: 'implement' | 'publish' = 'implement',
): Promise<StudioMvpAppResource> {
  const { ok, status, json } = await studioFetch(`/api/mvp-apps/${id}/advance`, {
    method: 'POST',
    body: JSON.stringify({ until }),
  });
  if (!ok) {
    const err = (json as { error?: string })?.error || `Studio advance failed (${status})`;
    throw new Error(err);
  }
  return asApp(json);
}

export async function publishStudioMvpApp(id: string): Promise<StudioMvpAppResource> {
  const { ok, status, json } = await studioFetch(`/api/mvp-apps/${id}/publish`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (!ok) {
    const err = (json as { error?: string })?.error || `Studio publish failed (${status})`;
    throw new Error(err);
  }
  return asApp(json);
}

export function mapStudioProgressToDraft(app: StudioMvpAppResource): BuildProgressDraft {
  return {
    milestones: app.founderProgress.map((m) => ({
      milestoneId: m.milestoneId as 'workspace' | 'design' | 'plan' | 'build' | 'publish' | 'live',
      label: m.label,
      status: m.status,
      studioStage: m.studioStage,
    })),
    appUrl: app.appUrl,
    technical: {
      githubUrl: app.githubUrl,
      agentId: app.technical?.agentId || app.studioProjectId,
      lastMessage: app.technical?.lastMessage,
    },
    celebratedLiveAt: app.appUrl ? new Date().toISOString() : undefined,
  };
}
