/**
 * Poll Vercel deployment readiness for Studio publish progress.
 */

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export type VercelReadyState =
  | 'QUEUED'
  | 'BUILDING'
  | 'INITIALIZING'
  | 'READY'
  | 'ERROR'
  | 'CANCELED'
  | 'DELETED'
  | string;

export type DeploymentStatusResult = {
  deploymentId: string | null;
  readyState: VercelReadyState | null;
  /** Alias URL such as https://crm-workflows.vercel.app */
  appUrl: string | null;
  /** Deployment-specific URL */
  deploymentUrl: string | null;
  done: boolean;
  failed: boolean;
  message: string;
};

function normalizeUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('http')) return trimmed;
  return `https://${trimmed}`;
}

export async function fetchVercelDeploymentStatus(input: {
  deploymentId: string;
  /** Fallback alias if deployment payload has no alias yet */
  fallbackAppUrl?: string | null;
}): Promise<DeploymentStatusResult> {
  const token = readEnv('VERCEL_TOKEN');
  const teamId = readEnv('VERCEL_TEAM_ID');
  if (!token) {
    return {
      deploymentId: input.deploymentId,
      readyState: null,
      appUrl: input.fallbackAppUrl ?? null,
      deploymentUrl: null,
      done: false,
      failed: true,
      message: 'VERCEL_TOKEN is not set',
    };
  }

  const qs = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
  const res = await fetch(
    `https://api.vercel.com/v13/deployments/${encodeURIComponent(input.deploymentId)}${qs}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    alias?: string[];
    readyState?: string;
    state?: string;
    error?: { message?: string };
  };

  if (!res.ok) {
    return {
      deploymentId: input.deploymentId,
      readyState: null,
      appUrl: input.fallbackAppUrl ?? null,
      deploymentUrl: null,
      done: false,
      failed: true,
      message: body.error?.message || `Vercel deployment lookup failed (${res.status})`,
    };
  }

  const readyState = (body.readyState || body.state || null) as VercelReadyState | null;
  const deploymentUrl = normalizeUrl(body.url);
  const aliasUrl = body.alias?.[0] ? normalizeUrl(body.alias[0]) : null;
  const appUrl = aliasUrl || input.fallbackAppUrl || deploymentUrl;
  const failed = readyState === 'ERROR' || readyState === 'CANCELED' || readyState === 'DELETED';
  const done = readyState === 'READY' || failed;

  return {
    deploymentId: body.id || input.deploymentId,
    readyState,
    appUrl,
    deploymentUrl,
    done,
    failed,
    message: failed
      ? `Deployment ${readyState}`
      : readyState === 'READY'
        ? 'Deployment ready'
        : `Deployment ${readyState || 'unknown'}`,
  };
}
