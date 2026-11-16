import { parseGithubRepo, type PublishResult } from '@/lib/platform/publish';

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

function vercelProjectName(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

type EnvTarget = 'production' | 'preview' | 'development';

type VercelProject = {
  id: string;
  name?: string;
  link?: { type?: string; repo?: string };
};

async function vercelFetch<T>(
  path: string,
  init: RequestInit & { teamId?: string } = {},
): Promise<{ ok: boolean; status: number; json: T }> {
  const token = readEnv('VERCEL_TOKEN');
  if (!token) throw new Error('VERCEL_TOKEN is not set');

  const { teamId, ...rest } = init;
  const url = new URL(`https://api.vercel.com${path}`);
  const resolvedTeam = teamId || readEnv('VERCEL_TEAM_ID');
  if (resolvedTeam) url.searchParams.set('teamId', resolvedTeam);

  const res = await fetch(url, {
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(rest.headers || {}),
    },
  });
  const json = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, json };
}

async function getProjectByName(projectName: string): Promise<VercelProject | null> {
  const { ok, status, json } = await vercelFetch<VercelProject | { error?: { message?: string } }>(
    `/v9/projects/${encodeURIComponent(projectName)}`,
  );
  if (ok && json && typeof json === 'object' && 'id' in json && typeof json.id === 'string') {
    return json as VercelProject;
  }
  if (status === 404) return null;
  const message =
    json && typeof json === 'object' && 'error' in json
      ? (json as { error?: { message?: string } }).error?.message
      : undefined;
  throw new Error(`Vercel getProject failed (${status}): ${message || JSON.stringify(json).slice(0, 300)}`);
}

async function createProject(input: {
  projectName: string;
  gitRepo: string | null;
  withGit: boolean;
}): Promise<VercelProject> {
  const { ok, status, json } = await vercelFetch<VercelProject | { error?: { code?: string; message?: string } }>(
    '/v11/projects',
    {
      method: 'POST',
      body: JSON.stringify({
        name: input.projectName,
        framework: 'nextjs',
        ...(input.withGit && input.gitRepo
          ? { gitRepository: { type: 'github', repo: input.gitRepo } }
          : {}),
      }),
    },
  );
  if (ok && json && typeof json === 'object' && 'id' in json && typeof json.id === 'string') {
    return json as VercelProject;
  }
  const err = json && typeof json === 'object' && 'error' in json ? json.error : undefined;
  throw new Error(
    `Vercel createProject failed (${status}): ${err?.message || JSON.stringify(json).slice(0, 300)}`,
  );
}

async function linkGithubRepo(projectId: string, gitRepo: string): Promise<boolean> {
  const { ok } = await vercelFetch(`/v9/projects/${encodeURIComponent(projectId)}/link`, {
    method: 'POST',
    body: JSON.stringify({ type: 'github', repo: gitRepo }),
  });
  return ok;
}


async function disableDeploymentProtection(projectId: string): Promise<string | null> {
  // Team defaults often enable Vercel Authentication (SSO), which forces
  // visitors to log into Vercel. Painted-door landings must be publicly reachable.
  const { ok, status, json } = await vercelFetch<{ error?: { message?: string } }>(
    `/v9/projects/${encodeURIComponent(projectId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        ssoProtection: null,
        passwordProtection: null,
      }),
    },
  );
  if (!ok) {
    return (
      `Could not disable Vercel Deployment Protection (${status}): ${
        json?.error?.message || JSON.stringify(json).slice(0, 300)
      }`
    );
  }
  return null;
}

async function upsertProjectEnv(
  projectId: string,
  envVars: Array<{ key: string; value: string; type: 'encrypted' | 'plain'; target: EnvTarget[] }>,
): Promise<void> {
  const { ok, status, json } = await vercelFetch<{
    created?: unknown[];
    failed?: Array<{ error?: { message?: string }; key?: string }>;
    error?: { message?: string };
  }>(`/v10/projects/${encodeURIComponent(projectId)}/env?upsert=true`, {
    method: 'POST',
    body: JSON.stringify(envVars),
  });
  const failed = Array.isArray(json?.failed) ? json.failed : [];
  if (!ok || failed.length > 0) {
    throw new Error(
      `Vercel createProjectEnv failed (${status}): ${
        failed[0]?.error?.message || json?.error?.message || JSON.stringify(json).slice(0, 400)
      }`,
    );
  }
}

async function createProductionDeployment(input: {
  projectName: string;
  gitRepo: string;
}): Promise<{ id: string | null; url: string | null }> {
  const [org, repo] = input.gitRepo.split('/');
  if (!org || !repo) return { id: null, url: null };

  const { ok, json } = await vercelFetch<{ id?: string; url?: string; error?: { message?: string } }>(
    '/v13/deployments',
    {
      method: 'POST',
      body: JSON.stringify({
        name: input.projectName,
        project: input.projectName,
        gitSource: { type: 'github', org, repo, ref: 'main' },
        target: 'production',
      }),
    },
  );
  if (!ok || !json.id) {
    throw new Error(
      `Vercel deployment failed: ${json.error?.message || JSON.stringify(json).slice(0, 300)}`,
    );
  }
  return {
    id: json.id,
    url: json.url ? (json.url.startsWith('http') ? json.url : `https://${json.url}`) : null,
  };
}

/**
 * Publish a painted-door landing: Vercel Next.js project linked to GitHub,
 * with experiment ingest env (not full platform starter env).
 *
 * Uses raw Vercel REST (not @vercel/sdk) — SDK response validation currently
 * rejects valid getProject payloads ("Response validation failed").
 */
export async function triggerExperimentLandingPublish(input: {
  slug: string;
  githubRepo: string | null;
  githubUrl: string | null;
  eventIngestUrl: string;
  ingestToken: string;
  dryRun: boolean;
}): Promise<PublishResult> {
  const token = readEnv('VERCEL_TOKEN');
  const projectName = vercelProjectName(input.slug);
  const gitRepo = parseGithubRepo({
    githubRepo: input.githubRepo,
    githubUrl: input.githubUrl,
    slug: input.slug,
  });

  const envVars: Array<{
    key: string;
    value: string;
    type: 'encrypted' | 'plain';
    target: EnvTarget[];
  }> = [
    {
      key: 'EVENT_INGEST_URL',
      value: input.eventIngestUrl,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      // Client-readable fallback if a page ever tracks without SSR props.
      key: 'NEXT_PUBLIC_EVENT_INGEST_URL',
      value: input.eventIngestUrl,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      key: 'EXPERIMENT_INGEST_TOKEN',
      value: input.ingestToken,
      type: 'encrypted',
      target: ['production', 'preview', 'development'],
    },
  ];

  if (input.dryRun || !token) {
    const appUrl = `https://${projectName}.vercel.app`;
    return {
      dryRun: true,
      projectId: null,
      projectName,
      projectCreated: false,
      gitLinked: false,
      gitRepo,
      envKeysSet: envVars.map((e) => e.key),
      deploymentId: null,
      deploymentUrl: appUrl,
      appUrl,
      message: token
        ? `[dry-run] Would publish experiment landing "${projectName}"`
        : `Set VERCEL_TOKEN to publish "${projectName}" with EVENT_INGEST_URL + EXPERIMENT_INGEST_TOKEN.`,
    };
  }

  let project = await getProjectByName(projectName);
  let projectCreated = false;
  let gitLinked = Boolean(project?.link?.type === 'github');
  let gitWarning: string | null = null;

  if (!project) {
    try {
      project = await createProject({
        projectName,
        gitRepo,
        withGit: Boolean(gitRepo),
      });
      projectCreated = true;
      gitLinked = Boolean(gitRepo);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      if (gitRepo && /repo_not_found|couldn'?t be found|could not be found/i.test(detail)) {
        project = await createProject({ projectName, gitRepo, withGit: false });
        projectCreated = true;
        gitLinked = false;
        gitWarning =
          `Git link skipped on create: Vercel could not access GitHub repo "${gitRepo}". ` +
          `Install/configure the Vercel GitHub App for the owner, then republish.`;
      } else if (/already exists|conflict/i.test(detail)) {
        project = await getProjectByName(projectName);
        if (!project) throw error instanceof Error ? error : new Error(detail);
        gitLinked = Boolean(project.link?.type === 'github');
      } else {
        throw error instanceof Error ? error : new Error(detail);
      }
    }
  }

  if (!project?.id) throw new Error('Vercel project id missing');

  // Public by default for pretotype traffic (overrides team SSO protection defaults).
  const protectionWarning = await disableDeploymentProtection(project.id);
  if (protectionWarning) {
    gitWarning = `${gitWarning ? `${gitWarning} ` : ''}${protectionWarning}`;
  }

  if (!gitLinked && gitRepo) {
    const linked = await linkGithubRepo(project.id, gitRepo);
    if (linked) {
      gitLinked = true;
      gitWarning = null;
    } else if (!gitWarning) {
      gitWarning = `Could not link GitHub "${gitRepo}" to Vercel project "${projectName}".`;
    }
  }

  await upsertProjectEnv(project.id, envVars);

  let deploymentId: string | null = null;
  let deploymentUrl: string | null = `https://${projectName}.vercel.app`;
  const appUrl = `https://${projectName}.vercel.app`;

  if (gitRepo && (gitLinked || !gitWarning)) {
    try {
      const deployment = await createProductionDeployment({ projectName, gitRepo });
      deploymentId = deployment.id;
      if (deployment.url) deploymentUrl = deployment.url;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      gitWarning = `${gitWarning ? `${gitWarning} ` : ''}Deploy trigger failed: ${detail}`;
    }
  }

  const baseMessage = projectCreated
    ? `Created Vercel project "${projectName}" for experiment landing`
    : `Updated Vercel project "${projectName}" for experiment landing`;

  return {
    dryRun: false,
    projectId: project.id,
    projectName,
    projectCreated,
    gitLinked,
    gitRepo,
    envKeysSet: envVars.map((e) => e.key),
    deploymentId,
    deploymentUrl,
    appUrl: deploymentUrl || appUrl,
    message: gitWarning ? `${baseMessage}. ${gitWarning}` : baseMessage,
  };
}
