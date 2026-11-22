/**
 * Merge Cloud Agent PRs before advancing pipeline stages.
 *
 * STUDIO_PR_MERGE_MODE:
 * - always (default, MVP) — merge as soon as the agent finishes
 * - ci_success — wait for GitHub commit status / checks to succeed, then merge
 * - off — never auto-merge
 *
 * Conflicting PRs (common on shared docs/progress files) are auto-resolved by
 * merging the base branch into the PR head before merge is attempted.
 */

import { ensurePrMergeable } from '@/lib/github/resolve-pr-conflicts';

export type PrMergeMode = 'always' | 'ci_success' | 'off';

export type MergePullRequestResult = {
  merged: boolean;
  skipped: boolean;
  mode: PrMergeMode;
  prUrl: string | null;
  prNumber: number | null;
  message: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getPrMergeMode(): PrMergeMode {
  const raw = (readEnv('STUDIO_PR_MERGE_MODE') || 'always').toLowerCase();
  if (raw === 'off' || raw === 'false' || raw === '0' || raw === 'never') return 'off';
  if (raw === 'ci_success' || raw === 'ci' || raw === 'checks') return 'ci_success';
  return 'always';
}

function githubHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

export function parseGithubOwnerRepo(repoUrlOrName: string | null | undefined): {
  owner: string;
  repo: string;
} | null {
  if (!repoUrlOrName?.trim()) return null;
  const raw = repoUrlOrName.trim().replace(/\.git$/, '');
  try {
    if (raw.startsWith('http')) {
      const pathname = new URL(raw).pathname.replace(/^\/|\/$/g, '');
      const [owner, repo] = pathname.split('/');
      if (owner && repo) return { owner, repo };
      return null;
    }
  } catch {
    /* fall through */
  }
  const [owner, repo] = raw.split('/');
  if (owner && repo) return { owner, repo };
  return null;
}

export function parsePrNumber(prUrl: string | null | undefined): number | null {
  if (!prUrl) return null;
  const match = prUrl.match(/\/pull\/(\d+)/i);
  return match ? Number(match[1]) : null;
}

export function extractPrUrlFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/i);
  return match?.[0] ?? null;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function listOpenPullRequests(input: {
  token: string;
  owner: string;
  repo: string;
}): Promise<Array<{ number: number; htmlUrl: string; headSha: string; draft: boolean; nodeId: string | null; title: string }>> {
  const res = await fetch(
    `https://api.github.com/repos/${input.owner}/${input.repo}/pulls?state=open&sort=created&direction=desc&per_page=20`,
    { headers: githubHeaders(input.token) },
  );
  if (!res.ok) return [];
  const body = (await res.json()) as Array<{
    number: number;
    html_url: string;
    title?: string;
    draft?: boolean;
    node_id?: string;
    head?: { sha?: string };
  }>;
  return body
    .filter((p) => p?.number)
    .map((p) => ({
      number: p.number,
      htmlUrl: p.html_url,
      headSha: p.head?.sha || '',
      draft: Boolean(p.draft),
      nodeId: p.node_id || null,
      title: p.title || `#${p.number}`,
    }));
}

async function findLatestOpenPr(input: {
  token: string;
  owner: string;
  repo: string;
}): Promise<{ number: number; htmlUrl: string; headSha: string; draft: boolean; nodeId: string | null } | null> {
  const open = await listOpenPullRequests(input);
  const first = open[0];
  if (!first) return null;
  return {
    number: first.number,
    htmlUrl: first.htmlUrl,
    headSha: first.headSha,
    draft: first.draft,
    nodeId: first.nodeId,
  };
}

async function getPullRequest(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
}): Promise<{
  headSha: string | null;
  draft: boolean;
  nodeId: string | null;
  htmlUrl: string | null;
  state: string | null;
  merged: boolean;
} | null> {
  const res = await fetch(
    `https://api.github.com/repos/${input.owner}/${input.repo}/pulls/${input.prNumber}`,
    { headers: githubHeaders(input.token) },
  );
  if (!res.ok) return null;
  const body = (await res.json()) as {
    head?: { sha?: string };
    html_url?: string;
    draft?: boolean;
    node_id?: string;
    state?: string;
    merged?: boolean;
  };
  return {
    headSha: body.head?.sha || null,
    draft: Boolean(body.draft),
    nodeId: body.node_id || null,
    htmlUrl: body.html_url || null,
    state: body.state || null,
    merged: Boolean(body.merged),
  };
}

/** Cursor Cloud Agents often open draft PRs — GitHub refuses merge until ready. */
async function markPrReadyForReview(input: {
  token: string;
  nodeId: string;
}): Promise<void> {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: githubHeaders(input.token, true),
    body: JSON.stringify({
      query: `
        mutation MarkReady($id: ID!) {
          markPullRequestReadyForReview(input: { pullRequestId: $id }) {
            pullRequest { isDraft }
          }
        }
      `,
      variables: { id: input.nodeId },
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    errors?: Array<{ message?: string }>;
    data?: { markPullRequestReadyForReview?: { pullRequest?: { isDraft?: boolean } } };
  };
  if (!res.ok || body.errors?.length) {
    const detail = body.errors?.map((e) => e.message).filter(Boolean).join('; ') || `HTTP ${res.status}`;
    throw new Error(`Failed to mark PR ready for review: ${detail}`);
  }
}

/**
 * Wait until combined commit status is success (or no statuses reported).
 * Product path for STUDIO_PR_MERGE_MODE=ci_success.
 */
async function waitForCiSuccess(input: {
  token: string;
  owner: string;
  repo: string;
  sha: string;
  timeoutMs?: number;
}): Promise<{ ok: boolean; state: string; detail: string }> {
  const timeoutMs = input.timeoutMs ?? 10 * 60 * 1000;
  const started = Date.now();
  let lastState = 'unknown';

  while (Date.now() - started < timeoutMs) {
    const res = await fetch(
      `https://api.github.com/repos/${input.owner}/${input.repo}/commits/${input.sha}/status`,
      { headers: githubHeaders(input.token) },
    );
    if (!res.ok) {
      return {
        ok: false,
        state: 'error',
        detail: `Failed to read commit status (${res.status})`,
      };
    }
    const body = (await res.json()) as {
      state?: string;
      total_count?: number;
      statuses?: Array<{ context?: string; state?: string }>;
    };
    lastState = body.state || 'unknown';
    const total = body.total_count ?? body.statuses?.length ?? 0;

    // No CI configured yet — treat as pass so MVP apps without checks still merge.
    if (total === 0 && (lastState === 'pending' || lastState === 'success')) {
      return {
        ok: true,
        state: 'none',
        detail: 'No GitHub commit statuses; treating as success until CI is wired',
      };
    }
    if (lastState === 'success') {
      return { ok: true, state: lastState, detail: 'Commit status success' };
    }
    if (lastState === 'failure' || lastState === 'error') {
      return { ok: false, state: lastState, detail: `CI ${lastState}` };
    }
    await sleep(8000);
  }

  return {
    ok: false,
    state: lastState,
    detail: `Timed out waiting for CI (last state=${lastState})`,
  };
}

function isConflictMergeError(message: string, status: number): boolean {
  if (status !== 405 && status !== 409) return false;
  return /merge conflict|not mergeable|dirty|head ref is invalid/i.test(message);
}

function isMergeInProgressError(message: string, status: number): boolean {
  if (status !== 405 && status !== 409) return false;
  return /merge already in progress|already being merged/i.test(message);
}

/**
 * GitHub sometimes returns 405 "Merge already in progress" while a squash is
 * finishing (or after a concurrent merge PUT). Poll until the PR is merged.
 */
async function waitForPrMerged(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
  timeoutMs?: number;
}): Promise<{ merged: boolean; message: string }> {
  const timeoutMs = input.timeoutMs ?? 90_000;
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const pr = await getPullRequest(input);
    if (pr?.merged) {
      return {
        merged: true,
        message: `PR #${input.prNumber} merged after in-progress wait`,
      };
    }
    await sleep(2000);
  }
  return {
    merged: false,
    message: `Timed out waiting for PR #${input.prNumber} merge already in progress to finish`,
  };
}

async function putMergeOnce(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
}): Promise<{
  merged: boolean;
  message: string;
  conflict: boolean;
  inProgress: boolean;
  status: number;
}> {
  const res = await fetch(
    `https://api.github.com/repos/${input.owner}/${input.repo}/pulls/${input.prNumber}/merge`,
    {
      method: 'PUT',
      headers: githubHeaders(input.token, true),
      body: JSON.stringify({
        merge_method: 'squash',
        commit_title: `studio: merge agent PR #${input.prNumber}`,
      }),
    },
  );
  const body = (await res.json().catch(() => ({}))) as {
    merged?: boolean;
    message?: string;
    sha?: string;
  };
  const message = body.message || '';

  // GitHub uses 405 for several non-mergeable states (draft, not mergeable, already merged).
  if (/already merged/i.test(message)) {
    return {
      merged: true,
      message: message || 'PR already merged',
      conflict: false,
      inProgress: false,
      status: res.status,
    };
  }
  if (/still a draft/i.test(message)) {
    throw new Error(
      `PR #${input.prNumber} is still a draft — mark ready for review before merge`,
    );
  }
  if (!res.ok) {
    return {
      merged: false,
      message: message || JSON.stringify(body).slice(0, 200),
      conflict: isConflictMergeError(message || JSON.stringify(body), res.status),
      inProgress: isMergeInProgressError(message || JSON.stringify(body), res.status),
      status: res.status,
    };
  }
  return {
    merged: Boolean(body.merged ?? true),
    message: message || `Merged PR #${input.prNumber}`,
    conflict: false,
    inProgress: false,
    status: res.status,
  };
}

async function putMerge(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
}): Promise<{ merged: boolean; message: string }> {
  // Proactively sync base → head when GitHub already reports conflicts.
  const prep = await ensurePrMergeable(input);
  const first = await putMergeOnce(input);
  if (first.merged) {
    return {
      merged: true,
      message: prep.resolved ? `${prep.message}; ${first.message}` : first.message,
    };
  }

  if (first.inProgress) {
    const waited = await waitForPrMerged(input);
    if (waited.merged) {
      return {
        merged: true,
        message: prep.resolved ? `${prep.message}; ${waited.message}` : waited.message,
      };
    }
    throw new Error(
      `GitHub merge failed for PR #${input.prNumber} (${first.status}): ${waited.message}`,
    );
  }

  if (first.conflict) {
    const retryPrep = await ensurePrMergeable(input);
    const second = await putMergeOnce(input);
    if (second.merged) {
      return {
        merged: true,
        message: `${retryPrep.message || prep.message}; ${second.message}`,
      };
    }
    if (second.inProgress) {
      const waited = await waitForPrMerged(input);
      if (waited.merged) {
        return {
          merged: true,
          message: `${retryPrep.message || prep.message}; ${waited.message}`,
        };
      }
    }
    throw new Error(
      `GitHub merge failed for PR #${input.prNumber} (${second.status}) after conflict resolve: ${second.message}`,
    );
  }

  throw new Error(
    `GitHub merge failed for PR #${input.prNumber} (${first.status}): ${first.message}`,
  );
}

/**
 * After a Cloud Agent stage finishes, optionally merge its PR before advancing.
 */
export async function maybeMergeAgentPullRequest(input: {
  repoUrl: string | null;
  githubRepo: string | null;
  prUrl?: string | null;
  resultText?: string | null;
  dryRun: boolean;
}): Promise<MergePullRequestResult> {
  const mode = getPrMergeMode();
  if (mode === 'off') {
    return {
      merged: false,
      skipped: true,
      mode,
      prUrl: input.prUrl ?? null,
      prNumber: null,
      message: 'PR auto-merge disabled (STUDIO_PR_MERGE_MODE=off)',
    };
  }

  if (input.dryRun) {
    return {
      merged: false,
      skipped: true,
      mode,
      prUrl: input.prUrl ?? null,
      prNumber: null,
      message: `[dry-run] Would merge PR (${mode})`,
    };
  }

  const token = readEnv('GITHUB_TOKEN');
  if (!token) {
    return {
      merged: false,
      skipped: true,
      mode,
      prUrl: input.prUrl ?? null,
      prNumber: null,
      message: 'GITHUB_TOKEN missing — skipped PR merge',
    };
  }

  const parsed =
    parseGithubOwnerRepo(input.githubRepo) || parseGithubOwnerRepo(input.repoUrl);
  if (!parsed) {
    return {
      merged: false,
      skipped: true,
      mode,
      prUrl: input.prUrl ?? null,
      prNumber: null,
      message: 'Could not resolve GitHub owner/repo for merge',
    };
  }

  let prUrl =
    input.prUrl || extractPrUrlFromText(input.resultText) || null;
  let prNumber = parsePrNumber(prUrl);
  let headSha: string | null = null;
  let draft = false;
  let nodeId: string | null = null;

  if (!prNumber) {
    const latest = await findLatestOpenPr({
      token,
      owner: parsed.owner,
      repo: parsed.repo,
    });
    if (!latest) {
      return {
        merged: false,
        skipped: true,
        mode,
        prUrl: null,
        prNumber: null,
        message: 'No open PR found to merge after agent stage',
      };
    }
    prNumber = latest.number;
    prUrl = latest.htmlUrl;
    headSha = latest.headSha;
    draft = latest.draft;
    nodeId = latest.nodeId;
  } else {
    const pr = await getPullRequest({
      token,
      owner: parsed.owner,
      repo: parsed.repo,
      prNumber,
    });
    if (pr?.merged) {
      return {
        merged: true,
        skipped: false,
        mode,
        prUrl: pr.htmlUrl || prUrl,
        prNumber,
        message: `PR #${prNumber} already merged`,
      };
    }
    headSha = pr?.headSha ?? null;
    draft = Boolean(pr?.draft);
    nodeId = pr?.nodeId ?? null;
    if (pr?.htmlUrl) prUrl = pr.htmlUrl;
  }

  if (draft) {
    if (!nodeId) {
      throw new Error(
        `PR #${prNumber} is a draft but GitHub node_id is missing — cannot mark ready for review`,
      );
    }
    await markPrReadyForReview({ token, nodeId });
  }

  if (mode === 'ci_success') {
    if (!headSha) {
      throw new Error(`Cannot wait for CI: missing head SHA for PR #${prNumber}`);
    }
    const ci = await waitForCiSuccess({
      token,
      owner: parsed.owner,
      repo: parsed.repo,
      sha: headSha,
    });
    if (!ci.ok) {
      throw new Error(
        `PR #${prNumber} blocked by CI (${ci.state}): ${ci.detail}. Set STUDIO_PR_MERGE_MODE=always to skip checks.`,
      );
    }
  }

  const merged = await putMerge({
    token,
    owner: parsed.owner,
    repo: parsed.repo,
    prNumber,
  });

  // Agents can leave extra draft PRs (retries / parallel runs). Sweep all remaining
  // open PRs so the pipeline never advances with orphan merges left behind.
  const extraNotes: string[] = [];
  const remaining = await listOpenPullRequests({
    token,
    owner: parsed.owner,
    repo: parsed.repo,
  });
  for (const openPr of remaining) {
    if (openPr.number === prNumber) continue;
    try {
      if (openPr.draft) {
        if (!openPr.nodeId) {
          throw new Error(`draft PR #${openPr.number} missing node_id`);
        }
        await markPrReadyForReview({ token, nodeId: openPr.nodeId });
      }
      if (mode === 'ci_success' && openPr.headSha) {
        const ci = await waitForCiSuccess({
          token,
          owner: parsed.owner,
          repo: parsed.repo,
          sha: openPr.headSha,
        });
        if (!ci.ok) {
          throw new Error(`CI ${ci.state}: ${ci.detail}`);
        }
      }
      const extra = await putMerge({
        token,
        owner: parsed.owner,
        repo: parsed.repo,
        prNumber: openPr.number,
      });
      extraNotes.push(`also merged #${openPr.number} (${openPr.title}): ${extra.message}`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Unmerged open PR #${openPr.number} "${openPr.title}" (${openPr.htmlUrl}) after stage merge: ${detail}. ` +
          `Merge or close it, then retry. Studio will not advance while open PRs remain.`,
      );
    }
  }

  const stillOpen = await listOpenPullRequests({
    token,
    owner: parsed.owner,
    repo: parsed.repo,
  });
  if (stillOpen.length > 0) {
    const list = stillOpen.map((p) => `#${p.number} ${p.htmlUrl}`).join(', ');
    throw new Error(
      `Stage merge incomplete — open PRs still remain: ${list}. Merge or close them before advancing.`,
    );
  }

  const primary = draft
    ? `Marked PR #${prNumber} ready and merged`
    : merged.message;
  return {
    merged: merged.merged,
    skipped: false,
    mode,
    prUrl,
    prNumber,
    message: extraNotes.length > 0 ? `${primary}; ${extraNotes.join('; ')}` : primary,
  };
}
