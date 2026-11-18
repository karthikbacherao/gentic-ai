/**
 * LaunchOS → Gentic Studio Experiment Landing API client.
 */

export type StudioLandingSection = {
  key: string;
  title: string;
  body?: string;
  bullets?: string[];
};

export type StudioLandingProductContext = {
  productName?: string;
  oneLiner?: string;
  problem?: string;
  audience?: string;
  industry?: string;
  valueProps?: string[];
  differentiation?: string;
};

export type StudioLandingArm = {
  expId: string;
  icpId: string;
  hypId: string;
  path: string;
  utmCampaign: string;
  copy: {
    hero: string;
    subhead: string;
    proofBullets: string[];
    ctaLabel: string;
    waitlistFraming: string;
    surveyQuestions: [string, string, string];
    faqAeo: Array<{ q: string; a: string }>;
    seo: { title: string; description: string; ogImageHint?: string };
    sections?: StudioLandingSection[];
  };
};

export type StudioLandingResource = {
  id: string;
  status: string;
  appUrl?: string;
  vercelProjectId?: string;
  agentId?: string;
  runId?: string;
  errorMessage?: string;
  arms?: Array<{ expId: string; path: string; utmCampaign: string }>;
};

function studioBaseUrl(): string {
  return (
    process.env.GENTIC_STUDIO_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_GENTIC_STUDIO_BASE_URL?.trim() ||
    ''
  );
}

/** Live Studio only when base URL is set and LAUNCHOS_STUDIO_LANDING_LIVE=1. */
export function shouldCallLiveStudio(): boolean {
  const live =
    process.env.LAUNCHOS_STUDIO_LANDING_LIVE === '1' ||
    process.env.LAUNCHOS_STUDIO_LANDING_LIVE === 'true';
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
  if (trimmed.startsWith('<') || trimmed.startsWith('<!')) {
    throw new Error(
      `Studio returned HTML (${res.status}) instead of JSON — check GENTIC_STUDIO_BASE_URL and that /api/experiments-landing is deployed.`,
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
  if (!base) {
    throw new Error('GENTIC_STUDIO_BASE_URL is not set');
  }

  const timeoutMs =
    init?.timeoutMs ??
    Number(process.env.LAUNCHOS_STUDIO_FETCH_TIMEOUT_MS || 120000);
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
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Studio request timed out after ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function createStudioExperimentLanding(input: {
  tenantId: string;
  founderUserId: string;
  launchOsProjectId: string;
  slug: string;
  title: string;
  arms: StudioLandingArm[];
  eventIngestUrl: string;
  ingestToken: string;
  productContext?: StudioLandingProductContext;
}): Promise<StudioLandingResource> {
  const { ok, status, json } = await studioFetch('/api/experiments-landing', {
    method: 'POST',
    body: JSON.stringify(input),
    timeoutMs: Number(process.env.LAUNCHOS_STUDIO_CREATE_TIMEOUT_MS || 180000),
  });
  const body = json as { success?: boolean; landing?: StudioLandingResource; error?: string };
  if (!ok || !body.landing) {
    throw new Error(body.error || `Studio create failed (${status})`);
  }
  return body.landing;
}

export async function buildStudioExperimentLanding(id: string): Promise<StudioLandingResource> {
  const { ok, status, json } = await studioFetch(`/api/experiments-landing/${id}/build`, {
    method: 'POST',
    timeoutMs: Number(process.env.LAUNCHOS_STUDIO_BUILD_TIMEOUT_MS || 90000),
  });
  const body = json as { success?: boolean; landing?: StudioLandingResource; error?: string };
  if (!ok || !body.landing) {
    throw new Error(body.error || `Studio build failed (${status})`);
  }
  return body.landing;
}

export async function publishStudioExperimentLanding(id: string): Promise<StudioLandingResource> {
  const { ok, status, json } = await studioFetch(`/api/experiments-landing/${id}/publish`, {
    method: 'POST',
    timeoutMs: Number(process.env.LAUNCHOS_STUDIO_PUBLISH_TIMEOUT_MS || 120000),
  });
  const body = json as { success?: boolean; landing?: StudioLandingResource; error?: string };
  if (!ok || !body.landing) {
    throw new Error(body.error || `Studio publish failed (${status})`);
  }
  return body.landing;
}

export async function getStudioExperimentLanding(id: string): Promise<StudioLandingResource> {
  const { ok, status, json } = await studioFetch(`/api/experiments-landing/${id}`);
  const body = json as { success?: boolean; landing?: StudioLandingResource; error?: string };
  if (!ok || !body.landing) {
    throw new Error(body.error || `Studio get failed (${status})`);
  }
  return body.landing;
}

/** Dry-run when Studio is unreachable / not configured — keeps LaunchOS demos unblocked. */
export function dryRunStudioLanding(input: {
  slug: string;
  arms: StudioLandingArm[];
}): StudioLandingResource {
  return {
    id: `dry_${input.slug}`,
    status: 'ready',
    appUrl: `https://${input.slug}.experiment.localhost`,
    vercelProjectId: 'dry-vercel',
    agentId: 'dry-agent',
    runId: 'dry-run',
    arms: input.arms.map((a) => ({
      expId: a.expId,
      path: a.path,
      utmCampaign: a.utmCampaign,
    })),
  };
}

/**
 * Create → build → publish against Studio, or dry-run immediately.
 */
export async function publishExperimentLandingViaStudio(input: {
  tenantId: string;
  founderUserId: string;
  slug: string;
  title: string;
  arms: StudioLandingArm[];
  eventIngestUrl: string;
  ingestToken: string;
  productContext?: StudioLandingProductContext;
}): Promise<{ landing: StudioLandingResource; mode: 'live' | 'dry-run'; warning?: string }> {
  if (!shouldCallLiveStudio()) {
    return {
      landing: dryRunStudioLanding({ slug: input.slug, arms: input.arms }),
      mode: 'dry-run',
      warning:
        'Studio live publish is off (set GENTIC_STUDIO_BASE_URL + LAUNCHOS_STUDIO_LANDING_LIVE=1). Using demo URL.',
    };
  }

  try {
    let landing = await createStudioExperimentLanding({
      tenantId: input.tenantId,
      founderUserId: input.founderUserId,
      launchOsProjectId: `${input.tenantId}:${input.founderUserId}`,
      slug: input.slug,
      title: input.title,
      arms: input.arms,
      eventIngestUrl: input.eventIngestUrl,
      ingestToken: input.ingestToken,
      productContext: input.productContext,
    });
    landing = await buildStudioExperimentLanding(landing.id);
    landing = await publishStudioExperimentLanding(landing.id);
    return { landing, mode: 'live' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('Studio Experiment Landing unavailable; using dry-run', error);
    return {
      landing: dryRunStudioLanding({ slug: input.slug, arms: input.arms }),
      mode: 'dry-run',
      warning: `Studio publish failed (${message}). Using demo URL.`,
    };
  }
}
