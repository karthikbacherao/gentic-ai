import { buildCloudAgentEnv } from '@/lib/platform/provision';

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

/** Env keys required for a platform-mode Gentic Starter app on Vercel. */
export const REQUIRED_VERCEL_ENV_KEYS = [
  'NEXT_PUBLIC_APP_TENANT_ID',
  'STARTER_PG_SCHEMA',
  'STARTER_DB_MODE',
  'GENTIC_PLATFORM_BASE_URL',
  'GENTIC_PLATFORM_ACCESS_TOKEN',
] as const;

export type PublishResult = {
  dryRun: boolean;
  projectId: string | null;
  projectName: string;
  projectCreated: boolean;
  gitLinked: boolean;
  gitRepo: string | null;
  envKeysSet: string[];
  deploymentId: string | null;
  deploymentUrl: string | null;
  appUrl: string | null;
  message: string;
};

type EnvTarget = 'production' | 'preview' | 'development';

function envVarType(key: string): 'encrypted' | 'plain' {
  if (key === 'GENTIC_PLATFORM_ACCESS_TOKEN') return 'encrypted';
  return 'plain';
}

/** Build only the platform env vars the generated app needs at runtime. */
export function buildRequiredVercelEnvVars(input: {
  slug: string;
  schemaName: string;
  accessToken: string;
  platformBaseUrl: string;
}): Array<{
  key: string;
  value: string;
  type: 'encrypted' | 'plain';
  target: EnvTarget[];
}> {
  const map = buildCloudAgentEnv({
    slug: input.slug,
    schemaName: input.schemaName,
    accessToken: input.accessToken,
    baseUrl: input.platformBaseUrl,
  });

  return REQUIRED_VERCEL_ENV_KEYS.map((key) => ({
    key,
    value: map[key],
    type: envVarType(key),
    target: ['production', 'preview', 'development'] as EnvTarget[],
  }));
}

/** Normalize to GitHub `owner/name` (Vercel requires this, not a bare repo name). */
export function parseGithubRepo(input: {
  githubRepo: string | null;
  githubUrl: string | null;
  slug?: string;
}): string | null {
  const org = readEnv('GITHUB_ORG') || 'gentic-ai';

  const fromField = input.githubRepo?.trim();
  if (fromField) {
    if (fromField.includes('/')) return fromField.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
    return `${org}/${fromField}`;
  }

  if (input.githubUrl) {
    try {
      const pathname = new URL(input.githubUrl).pathname.replace(/^\/|\/$/g, '').replace(/\.git$/, '');
      if (pathname.includes('/')) return pathname;
      if (pathname) return `${org}/${pathname}`;
    } catch {
      /* ignore */
    }
  }

  if (input.slug) return `${org}/${input.slug}`;
  return null;
}

function vercelProjectName(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function isRepoNotFoundError(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return /repo_not_found|couldn't be found|could not be found/i.test(text);
}

type VercelProjectSummary = {
  id: string;
  name?: string;
  link?: unknown;
};

/**
 * Raw GET /v9/projects/:name — avoids @vercel/sdk response validation failures
 * ("Response validation failed") that block reuse of existing projects.
 */
async function getVercelProjectByName(input: {
  token: string;
  projectName: string;
  teamId?: string;
}): Promise<VercelProjectSummary | null> {
  const url = new URL(
    `https://api.vercel.com/v9/projects/${encodeURIComponent(input.projectName)}`,
  );
  if (input.teamId) url.searchParams.set('teamId', input.teamId);

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${input.token}`,
      Accept: 'application/json',
    },
  });
  const json = (await response.json().catch(() => ({}))) as
    | VercelProjectSummary
    | { error?: { message?: string } };

  if (response.ok && json && typeof json === 'object' && 'id' in json && typeof json.id === 'string') {
    return json as VercelProjectSummary;
  }
  if (response.status === 404) return null;
  const message =
    json && typeof json === 'object' && 'error' in json
      ? (json as { error?: { message?: string } }).error?.message
      : undefined;
  throw new Error(
    `Vercel getProject failed (${response.status}): ${message || JSON.stringify(json).slice(0, 300)}`,
  );
}

/**
 * Raw POST /v11/projects — same reason as getVercelProjectByName: @vercel/sdk
 * response validation rejects valid createProject payloads ("Response validation failed").
 */
async function createVercelProject(input: {
  token: string;
  teamId?: string;
  projectName: string;
  gitRepo: string | null;
  withGit: boolean;
}): Promise<{ id: string; gitLinked: boolean }> {
  const url = new URL('https://api.vercel.com/v11/projects');
  if (input.teamId) url.searchParams.set('teamId', input.teamId);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: input.projectName,
      framework: 'nextjs',
      ...(input.withGit && input.gitRepo
        ? {
            gitRepository: {
              type: 'github',
              repo: input.gitRepo,
            },
          }
        : {}),
    }),
  });

  const json = (await response.json().catch(() => ({}))) as
    | VercelProjectSummary
    | { error?: { code?: string; message?: string } };

  if (response.ok && json && typeof json === 'object' && 'id' in json && typeof json.id === 'string') {
    return { id: json.id, gitLinked: Boolean(input.withGit && input.gitRepo) };
  }

  const err =
    json && typeof json === 'object' && 'error' in json
      ? (json as { error?: { code?: string; message?: string } }).error
      : undefined;
  const detail = err?.message || JSON.stringify(json).slice(0, 300);
  const code = err?.code ? ` [${err.code}]` : '';
  throw new Error(`Vercel createProject failed (${response.status})${code}: ${detail}`);
}

/** Raw POST /v10/projects/:id/env?upsert=true — avoid SDK validation on env upsert. */
async function upsertVercelProjectEnv(input: {
  token: string;
  projectId: string;
  teamId?: string;
  envVars: Array<{
    key: string;
    value: string;
    type: 'encrypted' | 'plain';
    target: EnvTarget[];
  }>;
}): Promise<void> {
  const url = new URL(
    `https://api.vercel.com/v10/projects/${encodeURIComponent(input.projectId)}/env`,
  );
  url.searchParams.set('upsert', 'true');
  if (input.teamId) url.searchParams.set('teamId', input.teamId);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input.envVars),
  });

  const json = (await response.json().catch(() => ({}))) as {
    created?: unknown[];
    failed?: Array<{ error?: { message?: string }; key?: string }>;
    error?: { message?: string };
  };
  const failed = Array.isArray(json.failed) ? json.failed : [];
  if (!response.ok || failed.length > 0) {
    throw new Error(
      `Vercel createProjectEnv failed (${response.status}): ${
        failed[0]?.error?.message || json.error?.message || JSON.stringify(json).slice(0, 400)
      }`,
    );
  }
}

/** POST /v9/projects/:id/link — attach GitHub repo to an existing Vercel project. */
async function linkGithubRepoToProject(input: {
  token: string;
  projectId: string;
  gitRepo: string;
  teamId?: string;
}): Promise<void> {
  const url = new URL(`https://api.vercel.com/v9/projects/${encodeURIComponent(input.projectId)}/link`);
  if (input.teamId) url.searchParams.set('teamId', input.teamId);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'github',
      repo: input.gitRepo,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Vercel git link failed (${response.status}): ${text.slice(0, 400)}`);
  }
}

/** POST /v13/deployments — start a production deployment from the linked GitHub repo. */
async function createProductionDeployment(input: {
  token: string;
  projectName: string;
  gitRepo: string;
  teamId?: string;
}): Promise<{ id: string; url: string | null }> {
  const [org, repo] = input.gitRepo.split('/');
  if (!org || !repo) {
    throw new Error(`Invalid git repo for deploy: ${input.gitRepo}`);
  }

  const url = new URL('https://api.vercel.com/v13/deployments');
  if (input.teamId) url.searchParams.set('teamId', input.teamId);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: input.projectName,
      project: input.projectName,
      gitSource: {
        type: 'github',
        org,
        repo,
        ref: 'main',
      },
      target: 'production',
    }),
  });

  const body = (await response.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !body.id) {
    throw new Error(
      `Vercel deployment failed (${response.status}): ${body.error?.message || JSON.stringify(body).slice(0, 300)}`,
    );
  }

  return {
    id: body.id,
    url: body.url ? `https://${body.url}` : null,
  };
}

function projectAlreadyHasGithub(project: { link?: unknown }): boolean {
  const link = project.link as { type?: string; repo?: string; org?: string } | undefined;
  return Boolean(link && (link.type === 'github' || link.repo));
}

/**
 * Manual publish: create (or reuse) a Vercel project for the generated app,
 * upsert required platform env vars via @vercel/sdk, optionally trigger a deploy hook.
 */
export async function triggerVercelPublish(input: {
  slug: string;
  schemaName: string;
  accessToken: string | null;
  githubRepo: string | null;
  githubUrl: string | null;
  dryRun: boolean;
}): Promise<PublishResult> {
  const token = readEnv('VERCEL_TOKEN');
  const teamId = readEnv('VERCEL_TEAM_ID');
  const projectUrlHint = readEnv('VERCEL_PROJECT_URL');
  const hook = readEnv('VERCEL_DEPLOY_HOOK_URL');
  const platformBaseUrl = (readEnv('GENTIC_PLATFORM_BASE_URL') || 'http://localhost:3000').replace(
    /\/$/,
    '',
  );
  const projectName = vercelProjectName(input.slug);
  const accessToken = input.accessToken || `gpt_pending_${input.slug.replace(/-/g, '')}`;
  const envVars = buildRequiredVercelEnvVars({
    slug: input.slug,
    schemaName: input.schemaName,
    accessToken,
    platformBaseUrl,
  });
  const gitRepo = parseGithubRepo({
    githubRepo: input.githubRepo,
    githubUrl: input.githubUrl,
    slug: input.slug,
  });

  if (input.dryRun || !token) {
    const appUrl = projectUrlHint || `https://${projectName}.vercel.app`;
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
        ? `[dry-run] Would create/update Vercel project "${projectName}"` +
          (gitRepo ? ` linked to ${gitRepo}` : '') +
          ` and set ${envVars.map((e) => e.key).join(', ')}`
        : `Publish recorded for ${projectName}. Set VERCEL_TOKEN to create the Vercel app and push platform env (${envVars.map((e) => e.key).join(', ')}).`,
    };
  }

  let projectId: string | null = null;
  let projectCreated = false;
  let gitLinked = false;
  let gitWarning: string | null = null;

  try {
    const existing = await getVercelProjectByName({
      token,
      projectName,
      teamId,
    });
    if (existing) {
      projectId = existing.id;
      gitLinked = projectAlreadyHasGithub(existing);
    }
  } catch (error) {
    // Fall through to create; conflict path below can still reuse.
    console.warn(
      'Vercel getProject failed; will try create',
      error instanceof Error ? error.message : error,
    );
  }

  if (!projectId) {
    try {
      const created = await createVercelProject({
        token,
        teamId,
        projectName,
        gitRepo,
        withGit: Boolean(gitRepo),
      });
      projectId = created.id;
      projectCreated = true;
      gitLinked = created.gitLinked;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      if (gitRepo && isRepoNotFoundError(error)) {
        const created = await createVercelProject({
          token,
          teamId,
          projectName,
          gitRepo,
          withGit: false,
        });
        projectId = created.id;
        projectCreated = true;
        gitLinked = false;
        gitWarning =
          `Git link skipped on create: Vercel could not access GitHub repo "${gitRepo}". ` +
          `Install/configure the Vercel GitHub App for the gentic-ai org (Account Settings → Login Connections / Git), ` +
          `then republish or connect the repo on the project. Origin alone is not enough — Vercel needs GitHub.`;
      } else if (/already exists|conflict/i.test(detail)) {
        const existing = await getVercelProjectByName({
          token,
          projectName,
          teamId,
        });
        if (!existing) {
          throw new Error(
            `Vercel project "${projectName}" already exists but could not be loaded` +
              (gitRepo ? ` (git ${gitRepo})` : '') +
              `: ${detail}`,
          );
        }
        projectId = existing.id;
        projectCreated = false;
        gitLinked = projectAlreadyHasGithub(existing);
      } else {
        throw new Error(
          `Vercel createProject failed for "${projectName}"` +
            (gitRepo ? ` (git ${gitRepo})` : '') +
            `: ${detail}`,
        );
      }
    }
  }

  if (!projectId) {
    throw new Error('Vercel project id missing after create/get');
  }

  // Existing project with no (or wrong) git link — try POST /link
  if (!gitLinked && gitRepo) {
    try {
      await linkGithubRepoToProject({
        token,
        projectId,
        gitRepo,
        teamId,
      });
      gitLinked = true;
      gitWarning = null;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      gitWarning =
        `Could not link GitHub "${gitRepo}" to Vercel project "${projectName}": ${detail}. ` +
        `Fix: (1) Install Vercel GitHub App on org gentic-ai with access to this repo. ` +
        `(2) On the Vercel project → Settings → Git → Disconnect the wrong repo if any → Connect Git Repository → pick gentic-ai/${input.slug}. ` +
        `Note: linking Origin is separate from GitHub; deployments from Studio use GitHub.`;
    }
  }

  await upsertVercelProjectEnv({
    token,
    projectId,
    teamId,
    envVars,
  });

  let deploymentId: string | null = null;
  let deploymentUrl =
    projectUrlHint || (projectName ? `https://${projectName}.vercel.app` : null);
  const appUrl = projectName ? `https://${projectName}.vercel.app` : deploymentUrl;

  // Linking alone does not deploy — always kick a production build when git is available.
  if (gitRepo && (gitLinked || !gitWarning)) {
    try {
      const deployment = await createProductionDeployment({
        token,
        projectName,
        gitRepo,
        teamId,
      });
      deploymentId = deployment.id;
      if (deployment.url) deploymentUrl = deployment.url;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      gitWarning = `${gitWarning ? `${gitWarning} ` : ''}Deploy trigger failed: ${detail}`;
    }
  } else if (hook) {
    const response = await fetch(hook, { method: 'POST' });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Vercel deploy hook failed (${response.status}): ${text.slice(0, 300)}`);
    }
  }

  const baseMessage = projectCreated
    ? `Created Vercel project "${projectName}" and set ${envVars.length} env vars`
    : `Updated Vercel project "${projectName}" env vars (${envVars.map((e) => e.key).join(', ')})`;
  const gitMessage = gitLinked && gitRepo ? ` Linked to GitHub ${gitRepo}.` : '';
  const deployMessage = deploymentId ? ` Started production deployment ${deploymentId}.` : '';

  return {
    dryRun: false,
    projectId,
    projectName,
    projectCreated,
    gitLinked,
    gitRepo,
    envKeysSet: envVars.map((e) => e.key),
    deploymentId,
    deploymentUrl,
    appUrl,
    message: gitWarning
      ? `${baseMessage}.${gitMessage}${deployMessage} ${gitWarning}`
      : `${baseMessage}.${gitMessage}${deployMessage}`,
  };
}
