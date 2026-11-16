import { Vercel } from '@vercel/sdk';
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

/**
 * Publish a painted-door landing: Vercel Next.js project linked to GitHub,
 * with experiment ingest env (not full platform starter env).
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
  const teamId = readEnv('VERCEL_TEAM_ID');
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

  const vercel = new Vercel({ bearerToken: token });
  const teamOpts = teamId ? { teamId } : {};

  let projectId: string | null = null;
  let projectCreated = false;
  let gitLinked = false;

  try {
    const existing = await vercel.projects.getProject({
      idOrName: projectName,
      ...teamOpts,
    });
    projectId = existing.id;
    const link = (existing as { link?: { type?: string } }).link;
    gitLinked = Boolean(link?.type === 'github');
  } catch {
    const created = await vercel.projects.createProject({
      ...teamOpts,
      requestBody: {
        name: projectName,
        framework: 'nextjs',
        ...(gitRepo
          ? { gitRepository: { type: 'github' as const, repo: gitRepo } }
          : {}),
      },
    });
    projectId = created.id;
    projectCreated = true;
    gitLinked = Boolean(gitRepo);
  }

  if (!projectId) throw new Error('Vercel project id missing');

  if (!gitLinked && gitRepo) {
    const url = new URL(`https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}/link`);
    if (teamId) url.searchParams.set('teamId', teamId);
    const linkRes = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'github', repo: gitRepo }),
    });
    if (linkRes.ok) gitLinked = true;
  }

  await vercel.projects.createProjectEnv({
    idOrName: projectId,
    upsert: 'true',
    ...teamOpts,
    requestBody: envVars,
  });

  let deploymentId: string | null = null;
  let deploymentUrl: string | null = `https://${projectName}.vercel.app`;
  const appUrl = `https://${projectName}.vercel.app`;

  if (gitRepo) {
    const [org, repo] = gitRepo.split('/');
    if (org && repo) {
      const deployUrl = new URL('https://api.vercel.com/v13/deployments');
      if (teamId) deployUrl.searchParams.set('teamId', teamId);
      const deployRes = await fetch(deployUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: projectName,
          project: projectName,
          gitSource: { type: 'github', org, repo, ref: 'main' },
          target: 'production',
        }),
      });
      const body = (await deployRes.json()) as { id?: string; url?: string };
      if (deployRes.ok && body.id) {
        deploymentId = body.id;
        if (body.url) deploymentUrl = `https://${body.url}`;
      }
    }
  }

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
    appUrl: deploymentUrl || appUrl,
    message: projectCreated
      ? `Created Vercel project "${projectName}" for experiment landing`
      : `Updated Vercel project "${projectName}" for experiment landing`,
  };
}
