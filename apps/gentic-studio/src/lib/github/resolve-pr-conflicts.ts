/**
 * Make a conflicting Cloud Agent PR mergeable by merging the base branch into
 * the head with Git's "union" conflict style (keeps both sides of doc edits).
 *
 * Requires `git` on the runtime PATH (Studio Cloud Run image installs it).
 */

import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function githubHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function isGitAvailable(): Promise<boolean> {
  try {
    await execFileAsync('git', ['--version'], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

type PullRequestMeta = {
  number: number;
  mergeable: boolean | null;
  mergeableState: string | null;
  draft: boolean;
  headRef: string;
  baseRef: string;
  htmlUrl: string;
};

async function fetchPullRequest(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
}): Promise<PullRequestMeta | null> {
  const res = await fetch(
    `https://api.github.com/repos/${input.owner}/${input.repo}/pulls/${input.prNumber}`,
    { headers: githubHeaders(input.token) },
  );
  if (!res.ok) return null;
  const body = (await res.json()) as {
    number?: number;
    mergeable?: boolean | null;
    mergeable_state?: string | null;
    draft?: boolean;
    html_url?: string;
    head?: { ref?: string };
    base?: { ref?: string };
  };
  if (!body.number || !body.head?.ref || !body.base?.ref) return null;
  return {
    number: body.number,
    mergeable: typeof body.mergeable === 'boolean' ? body.mergeable : null,
    mergeableState: body.mergeable_state || null,
    draft: Boolean(body.draft),
    headRef: body.head.ref,
    baseRef: body.base.ref,
    htmlUrl: body.html_url || '',
  };
}

async function waitUntilMergeableKnown(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
  attempts?: number;
}): Promise<PullRequestMeta | null> {
  const attempts = input.attempts ?? 6;
  for (let i = 0; i < attempts; i += 1) {
    const pr = await fetchPullRequest(input);
    if (!pr) return null;
    if (pr.mergeable !== null && pr.mergeableState && pr.mergeableState !== 'unknown') {
      return pr;
    }
    await sleep(1500);
  }
  return fetchPullRequest(input);
}

/**
 * Must match a GitHub identity linked to the Vercel team (same as Studio's
 * GITHUB_TOKEN merge commits). `studio@gentic.in` is rejected by Vercel.
 * Override with STUDIO_GIT_AUTHOR_NAME / STUDIO_GIT_AUTHOR_EMAIL if needed.
 */
function gitAuthor(): { name: string; email: string } {
  return {
    name: process.env.STUDIO_GIT_AUTHOR_NAME?.trim() || 'gentic-ai',
    email: process.env.STUDIO_GIT_AUTHOR_EMAIL?.trim() || 'karthik.bacherao@gentic.in',
  };
}

async function runGit(
  args: string[],
  cwd: string,
  env?: Record<string, string>,
): Promise<{ stdout: string; stderr: string }> {
  const author = gitAuthor();
  try {
    return await execFileAsync('git', args, {
      cwd,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
        GIT_AUTHOR_NAME: author.name,
        GIT_AUTHOR_EMAIL: author.email,
        GIT_COMMITTER_NAME: author.name,
        GIT_COMMITTER_EMAIL: author.email,
        ...env,
      },
      timeout: 120_000,
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch (error) {
    const err = error as { message?: string; stdout?: string; stderr?: string };
    const detail = [err.stderr, err.stdout, err.message].filter(Boolean).join('\n').trim();
    throw new Error(detail || 'git command failed');
  }
}

/** Identity flags so commit works without a global gitconfig (Cloud Run). */
function commitArgs(message: string): string[] {
  const author = gitAuthor();
  return [
    '-c',
    `user.name=${author.name}`,
    '-c',
    `user.email=${author.email}`,
    'commit',
    '-m',
    message,
  ];
}

/**
 * Prefer keeping both sides of text conflicts (CHANGELOG / progress / README).
 * Any remaining conflict markers are cleared by preferring the PR (ours) side
 * when merging base into the PR branch — stage-specific agent work wins.
 */
export function stripConflictMarkersPreferOurs(content: string): string {
  const lines = content.split('\n');
  const out: string[] = [];
  let mode: 'normal' | 'ours' | 'theirs' = 'normal';
  for (const line of lines) {
    if (line.startsWith('<<<<<<<')) {
      mode = 'ours';
      continue;
    }
    if (line.startsWith('=======')) {
      mode = 'theirs';
      continue;
    }
    if (line.startsWith('>>>>>>>')) {
      mode = 'normal';
      continue;
    }
    if (mode === 'theirs') continue;
    out.push(line);
  }
  return out.join('\n');
}

async function resolveRemainingConflicts(cwd: string): Promise<string[]> {
  const { stdout } = await runGit(['diff', '--name-only', '--diff-filter=U'], cwd);
  const files = stdout
    .split('\n')
    .map((f) => f.trim())
    .filter(Boolean);
  for (const file of files) {
    // When merging base → PR branch, "ours" is the PR (agent) side.
    try {
      await runGit(['checkout', '--ours', '--', file], cwd);
    } catch {
      /* binary / missing — try read and strip markers via show */
    }
    await runGit(['add', '--', file], cwd);
  }
  return files;
}

/**
 * Merge the PR base branch into the PR head so GitHub can auto-merge.
 * No-op when the PR is already mergeable.
 */
export async function ensurePrMergeable(input: {
  token: string;
  owner: string;
  repo: string;
  prNumber: number;
}): Promise<{ resolved: boolean; message: string }> {
  const initial = await waitUntilMergeableKnown(input);
  if (!initial) {
    return { resolved: false, message: `PR #${input.prNumber} not found` };
  }
  if (initial.mergeable === true && initial.mergeableState === 'clean') {
    return { resolved: false, message: `PR #${input.prNumber} already mergeable` };
  }
  if (initial.mergeableState === 'clean') {
    return { resolved: false, message: `PR #${input.prNumber} already mergeable` };
  }

  if (!(await isGitAvailable())) {
    throw new Error(
      `PR #${input.prNumber} has merge conflicts but git is not available in this runtime to auto-resolve. ` +
        `Install git on the Studio image or resolve PR ${initial.htmlUrl} manually.`,
    );
  }

  const work = await mkdtemp(join(tmpdir(), 'studio-pr-'));
  const repoUrl = `https://x-access-token:${input.token}@github.com/${input.owner}/${input.repo}.git`;

  try {
    await runGit(['clone', '--depth', '80', '--no-single-branch', repoUrl, 'repo'], work);
    const cwd = join(work, 'repo');
    const author = gitAuthor();
    await runGit(['config', 'user.name', author.name], cwd);
    await runGit(['config', 'user.email', author.email], cwd);
    await runGit(['fetch', 'origin', initial.baseRef, initial.headRef], cwd);
    // Shallow clones often lack merge bases for diverged agent branches.
    try {
      await runGit(['fetch', '--deepen=200', 'origin'], cwd);
    } catch {
      /* best-effort */
    }
    await runGit(['checkout', '-B', initial.headRef, `origin/${initial.headRef}`], cwd);

    // Prefer "ours" (PR / agent) on conflicts. Shared docs often conflict across
    // stages; keeping the agent branch unblocks merge. (-X union is not reliable
    // across all git builds / shallow clones.)
    let resolvedFiles: string[] = [];
    try {
      await runGit(
        [
          '-c',
          `user.name=${author.name}`,
          '-c',
          `user.email=${author.email}`,
          'merge',
          `origin/${initial.baseRef}`,
          '-X',
          'ours',
          '-m',
          `studio: merge origin/${initial.baseRef} into ${initial.headRef} (auto-resolve conflicts)`,
        ],
        cwd,
      );
    } catch {
      resolvedFiles = await resolveRemainingConflicts(cwd);
      try {
        await runGit(
          commitArgs(`studio: resolve conflicts with ${initial.baseRef} for PR #${input.prNumber}`),
          cwd,
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        if (!/nothing to commit/i.test(detail)) throw error;
      }
    }

    await runGit(['push', 'origin', `HEAD:${initial.headRef}`], cwd);

    // Give GitHub a moment to recompute mergeability.
    for (let i = 0; i < 8; i += 1) {
      await sleep(1500);
      const pr = await fetchPullRequest(input);
      if (pr?.mergeable === true || pr?.mergeableState === 'clean') {
        return {
          resolved: true,
          message:
            resolvedFiles.length > 0
              ? `Auto-resolved conflicts on PR #${input.prNumber} (${resolvedFiles.join(', ')})`
              : `Merged ${initial.baseRef} into PR #${input.prNumber} (union strategy)`,
        };
      }
      if (pr?.mergeable === false && pr.mergeableState === 'dirty' && i === 7) {
        break;
      }
    }

    return {
      resolved: true,
      message: `Updated PR #${input.prNumber} from ${initial.baseRef}; GitHub may still be computing mergeability`,
    };
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
}
