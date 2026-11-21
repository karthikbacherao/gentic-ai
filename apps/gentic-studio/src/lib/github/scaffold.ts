export type GitHubScaffoldInput = {
  slug: string;
  title: string;
  pgSchema: string;
  prdMarkdown: string;
  agentsSpecJson: string;
  knowledgeSpecJson: string;
  toolsSpecJson: string;
  workflowsSpecJson: string;
};

export type GitHubScaffoldResult = {
  dryRun: boolean;
  repo: string;
  url: string;
  defaultBranch: string;
  commitSha: string | null;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getGithubOrg(): string {
  return readEnv('GITHUB_ORG') || 'gentic-ai';
}

export function getTemplateRepo(): string {
  return readEnv('GITHUB_TEMPLATE_REPO') || 'gentic-starter';
}

function githubHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

async function waitForRepo(token: string, org: string, repo: string, attempts = 15): Promise<string> {
  let lastError = 'repo not ready';
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(`https://api.github.com/repos/${org}/${repo}`, {
      headers: githubHeaders(token),
    });
    if (res.ok) {
      const body = (await res.json()) as { default_branch?: string };
      const branch = body.default_branch || 'main';
      const refRes = await fetch(
        `https://api.github.com/repos/${org}/${repo}/git/ref/heads/${branch}`,
        { headers: githubHeaders(token) },
      );
      if (refRes.ok) return branch;
      lastError = `branch ${branch} not ready (${refRes.status})`;
    } else {
      lastError = `repo GET ${res.status}`;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`GitHub repo ${org}/${repo} not ready: ${lastError}`);
}

/**
 * Commit many files in one shot via the Git Data API.
 * Avoids Contents API 409 "reference already exists" from rapid sequential commits on main.
 */
async function commitFiles(
  token: string,
  org: string,
  repo: string,
  branch: string,
  files: Array<{ path: string; content: string }>,
  message: string,
): Promise<string> {
  const refRes = await fetch(`https://api.github.com/repos/${org}/${repo}/git/ref/heads/${branch}`, {
    headers: githubHeaders(token),
  });
  if (!refRes.ok) {
    const text = await refRes.text();
    throw new Error(`GitHub get ref failed (${refRes.status}): ${text.slice(0, 400)}`);
  }
  const refBody = (await refRes.json()) as { object?: { sha?: string } };
  const latestCommitSha = refBody.object?.sha;
  if (!latestCommitSha) throw new Error('GitHub ref missing commit sha');

  const commitRes = await fetch(
    `https://api.github.com/repos/${org}/${repo}/git/commits/${latestCommitSha}`,
    { headers: githubHeaders(token) },
  );
  if (!commitRes.ok) {
    const text = await commitRes.text();
    throw new Error(`GitHub get commit failed (${commitRes.status}): ${text.slice(0, 400)}`);
  }
  const commitBody = (await commitRes.json()) as { tree?: { sha?: string } };
  const baseTreeSha = commitBody.tree?.sha;
  if (!baseTreeSha) throw new Error('GitHub commit missing tree sha');

  const concurrency = Math.max(
    1,
    Math.min(12, Number(process.env.GITHUB_BLOB_CONCURRENCY || 10) || 10),
  );
  const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];
  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency);
    const created = await Promise.all(
      batch.map(async (file) => {
        const blobRes = await fetch(`https://api.github.com/repos/${org}/${repo}/git/blobs`, {
          method: 'POST',
          headers: githubHeaders(token, true),
          body: JSON.stringify({ content: file.content, encoding: 'utf-8' }),
        });
        if (!blobRes.ok) {
          const text = await blobRes.text();
          throw new Error(`GitHub blob ${file.path} failed (${blobRes.status}): ${text.slice(0, 400)}`);
        }
        const blob = (await blobRes.json()) as { sha?: string };
        if (!blob.sha) throw new Error(`GitHub blob ${file.path} missing sha`);
        return { path: file.path, mode: '100644' as const, type: 'blob' as const, sha: blob.sha };
      }),
    );
    treeItems.push(...created);
  }

  const treeRes = await fetch(`https://api.github.com/repos/${org}/${repo}/git/trees`, {
    method: 'POST',
    headers: githubHeaders(token, true),
    body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
  });
  if (!treeRes.ok) {
    const text = await treeRes.text();
    throw new Error(`GitHub create tree failed (${treeRes.status}): ${text.slice(0, 400)}`);
  }
  const tree = (await treeRes.json()) as { sha?: string };
  if (!tree.sha) throw new Error('GitHub tree missing sha');

  const newCommitRes = await fetch(`https://api.github.com/repos/${org}/${repo}/git/commits`, {
    method: 'POST',
    headers: githubHeaders(token, true),
    body: JSON.stringify({
      message,
      tree: tree.sha,
      parents: [latestCommitSha],
    }),
  });
  if (!newCommitRes.ok) {
    const text = await newCommitRes.text();
    throw new Error(`GitHub create commit failed (${newCommitRes.status}): ${text.slice(0, 400)}`);
  }
  const newCommit = (await newCommitRes.json()) as { sha?: string };
  if (!newCommit.sha) throw new Error('GitHub commit missing sha');

  const updateRefRes = await fetch(
    `https://api.github.com/repos/${org}/${repo}/git/refs/heads/${branch}`,
    {
      method: 'PATCH',
      headers: githubHeaders(token, true),
      body: JSON.stringify({ sha: newCommit.sha }),
    },
  );
  if (!updateRefRes.ok) {
    const text = await updateRefRes.text();
    throw new Error(`GitHub update ref failed (${updateRefRes.status}): ${text.slice(0, 400)}`);
  }

  return newCommit.sha;
}

/** Create repo from gentic-starter template and commit agent-native bootstrap files. */
export async function scaffoldGithubRepo(
  input: GitHubScaffoldInput,
  options: { dryRun: boolean },
): Promise<GitHubScaffoldResult> {
  const org = getGithubOrg();
  const repo = `${org}/${input.slug}`;
  const url = `https://github.com/${repo}`;

  if (options.dryRun || !readEnv('GITHUB_TOKEN')) {
    return {
      dryRun: true,
      repo,
      url,
      defaultBranch: 'main',
      commitSha: `dryrun-${Date.now().toString(16)}`,
    };
  }

  const token = readEnv('GITHUB_TOKEN')!;
  const template = getTemplateRepo();

  const createRes = await fetch(`https://api.github.com/repos/${org}/${template}/generate`, {
    method: 'POST',
    headers: githubHeaders(token, true),
    body: JSON.stringify({
      owner: org,
      name: input.slug,
      private: true,
      include_all_branches: false,
    }),
  });

  // 422 = name already exists (retry after a partial scaffold) — continue and overwrite bootstrap files.
  if (!createRes.ok && createRes.status !== 422) {
    const text = await createRes.text();
    if (createRes.status === 401 || createRes.status === 403) {
      throw new Error(
        `GitHub authentication failed (${createRes.status}). ` +
          `Set a valid GITHUB_TOKEN on Studio (Cloud Run) — expired tokens leave projects stuck in scaffold. ` +
          text.slice(0, 200),
      );
    }
    throw new Error(`GitHub template generate failed (${createRes.status}): ${text.slice(0, 400)}`);
  }

  const defaultBranch = await waitForRepo(token, org, input.slug);

  const files: Array<{ path: string; content: string }> = [
    { path: 'docs/product/PRD.md', content: input.prdMarkdown },
    { path: 'docs/agents/agents.spec.json', content: input.agentsSpecJson },
    { path: 'docs/knowledge/knowledge.spec.json', content: input.knowledgeSpecJson },
    { path: 'docs/tools/tools.spec.json', content: input.toolsSpecJson },
    { path: 'docs/workflows/workflows.spec.json', content: input.workflowsSpecJson },
    {
      path: 'STUDIO_BOOTSTRAP.md',
      content: `# ${input.title}\n\nAgent-native bootstrap from Gentic Studio.\n\n- Tenant/slug: \`${input.slug}\`\n- Prisma schema: \`${input.pgSchema}\`\n- Define agents, knowledge, tools, and workflows before feature code.\n`,
    },
  ];

  const commitSha = await commitFiles(
    token,
    org,
    input.slug,
    defaultBranch,
    files,
    `studio: bootstrap ${input.slug}`,
  );

  return {
    dryRun: false,
    repo,
    url,
    defaultBranch,
    commitSha,
  };
}


async function resolveGithubOwnerKind(
  token: string,
  owner: string,
): Promise<'Organization' | 'User'> {
  const orgRes = await fetch(`https://api.github.com/orgs/${owner}`, {
    headers: githubHeaders(token),
  });
  if (orgRes.ok) return 'Organization';

  const userRes = await fetch(`https://api.github.com/users/${owner}`, {
    headers: githubHeaders(token),
  });
  if (userRes.ok) {
    const body = (await userRes.json()) as { type?: string; login?: string };
    if (body.type === 'Organization') return 'Organization';
    return 'User';
  }

  throw new Error(
    `GitHub owner "${owner}" not found for this token (check GITHUB_ORG / GITHUB_TOKEN access).`,
  );
}

async function assertTokenCanCreateUnderOwner(token: string, owner: string, kind: 'Organization' | 'User') {
  if (kind === 'Organization') return;
  const meRes = await fetch('https://api.github.com/user', { headers: githubHeaders(token) });
  if (!meRes.ok) {
    throw new Error(`GitHub token cannot resolve authenticated user (${meRes.status})`);
  }
  const me = (await meRes.json()) as { login?: string };
  if (!me.login || me.login.toLowerCase() !== owner.toLowerCase()) {
    throw new Error(
      `GITHUB_ORG="${owner}" is a user account, but GITHUB_TOKEN authenticates as "${me.login || 'unknown'}". ` +
        `Use an org as GITHUB_ORG, or a token for the "${owner}" user.`,
    );
  }
}

async function createGithubRepository(input: {
  token: string;
  owner: string;
  name: string;
  description: string;
}): Promise<Response> {
  const kind = await resolveGithubOwnerKind(input.token, input.owner);
  await assertTokenCanCreateUnderOwner(input.token, input.owner, kind);

  const endpoint =
    kind === 'Organization'
      ? `https://api.github.com/orgs/${input.owner}/repos`
      : 'https://api.github.com/user/repos';

  return fetch(endpoint, {
    method: 'POST',
    headers: githubHeaders(input.token, true),
    body: JSON.stringify({
      name: input.name,
      description: input.description.slice(0, 350),
      private: true,
      auto_init: true,
    }),
  });
}

/**
 * Create an empty (auto-init) GitHub repo and commit a flat file tree —
 * used for painted-door landings scaffolded from packages/mvp-app-template
 * (not gentic-starter).
 */
export async function scaffoldGithubRepoFromFiles(
  input: {
    slug: string;
    title: string;
    files: Array<{ path: string; content: string }>;
    commitMessage?: string;
  },
  options: { dryRun: boolean },
): Promise<GitHubScaffoldResult> {
  const org = getGithubOrg();
  const repo = `${org}/${input.slug}`;
  const url = `https://github.com/${repo}`;

  if (options.dryRun || !readEnv('GITHUB_TOKEN')) {
    return {
      dryRun: true,
      repo,
      url,
      defaultBranch: 'main',
      commitSha: `dryrun-${Date.now().toString(16)}`,
    };
  }

  const token = readEnv('GITHUB_TOKEN')!;

  const createRes = await createGithubRepository({
    token,
    owner: org,
    name: input.slug,
    description: input.title,
  });

  // 422 = already exists — continue and overwrite files
  if (!createRes.ok && createRes.status !== 422) {
    const body = await createRes.text();
    throw new Error(
      `GitHub create repo failed for ${org}/${input.slug} (${createRes.status}): ${body.slice(0, 400)}`,
    );
  }

  const defaultBranch = await waitForRepo(token, org, input.slug);
  const commitSha = await commitFiles(
    token,
    org,
    input.slug,
    defaultBranch,
    input.files,
    input.commitMessage || `studio: experiment landing ${input.slug}`,
  );

  return {
    dryRun: false,
    repo,
    url,
    defaultBranch,
    commitSha,
  };
}
