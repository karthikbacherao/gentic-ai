/**
 * LaunchOS → Gentic Studio Experiment Landing API client.
 */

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
    'http://localhost:3030'
  );
}

function studioAuthHeader(): HeadersInit {
  const token =
    process.env.GENTIC_STUDIO_SERVICE_TOKEN?.trim() ||
    process.env.STUDIO_SERVICE_TOKEN?.trim() ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function studioFetch(
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; json: unknown }> {
  const res = await fetch(`${studioBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...studioAuthHeader(),
      ...(init?.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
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
}): Promise<StudioLandingResource> {
  const { ok, status, json } = await studioFetch('/api/experiments-landing', {
    method: 'POST',
    body: JSON.stringify(input),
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

/** Local dry-run when Studio is unreachable — keeps LaunchOS demos unblocked. */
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
