import { createHash } from 'node:crypto';

export type CloudAgentLaunchInput = {
  repoUrl: string;
  prompt: string;
  env: Record<string, string>;
  stage: string;
};

export type CloudAgentLaunchResult = {
  dryRun: boolean;
  agentId: string;
  runId: string;
  status: 'finished' | 'error' | 'running';
  error?: string;
  resultText?: string;
  prUrl?: string | null;
};

export type CloudAgentLaunchOptions = {
  dryRun: boolean;
  /** Fired as soon as Cursor returns agent/run ids — before wait(). Persist these immediately. */
  onStarted?: (info: { agentId: string; runId: string }) => void | Promise<void>;
  /**
   * Max ms to block on run.wait(). Under Cloud Run request timeouts (Studio=600s),
   * return status `running` so the HTTP handler can finish and the UI can poll.
   * Default: STUDIO_AGENT_WAIT_MS or 8 minutes.
   */
  waitTimeoutMs?: number;
};

type CursorRun = {
  id: string;
  status: string;
  result?: string;
  error?: { message?: string };
  git?: { branches?: Array<{ prUrl?: string }> };
  wait: () => Promise<{
    status: string;
    result?: string;
    error?: { message?: string };
    git?: { branches?: Array<{ prUrl?: string }> };
  }>;
};

type CursorAgentHandle = {
  agentId: string;
  send: (prompt: string) => Promise<CursorRun>;
  [Symbol.asyncDispose]?: () => Promise<void>;
};

type CursorAgentApi = {
  create: (opts: Record<string, unknown>) => Promise<CursorAgentHandle>;
  get?: (
    agentId: string,
    options?: { apiKey?: string },
  ) => Promise<{ agentId: string; status?: string }>;
  listRuns?: (
    agentId: string,
    options?: { runtime?: string; apiKey?: string; limit?: number },
  ) => Promise<{ items: CursorRun[] }>;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function hashPrompt(prompt: string): string {
  return createHash('sha256').update(prompt).digest('hex').slice(0, 16);
}

export function extractPrUrl(text?: string | null): string | null {
  if (!text) return null;
  const match = text.match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/i);
  return match?.[0] ?? null;
}

/** True for real Cursor cloud agent ids (not Studio placeholders). */
export function isPersistedCursorAgentId(agentId: string | null | undefined): boolean {
  if (!agentId) return false;
  if (!agentId.startsWith('bc-')) return false;
  if (agentId === 'bc-error' || agentId === 'bc-missing-key') return false;
  if (agentId.startsWith('bc-nosdk-') || agentId.startsWith('bc-dryrun-')) return false;
  return true;
}

/** Default wait budget under Cloud Run's 600s request timeout. */
export function resolveAgentWaitTimeoutMs(override?: number): number {
  if (typeof override === 'number' && Number.isFinite(override) && override > 0) {
    return override;
  }
  const raw = readEnv('STUDIO_AGENT_WAIT_MS');
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 8 * 60 * 1000;
}

function prUrlFromRun(run: {
  result?: string;
  git?: { branches?: Array<{ prUrl?: string }> };
}): string | null {
  const fromGit = run.git?.branches?.map((b) => b.prUrl).find(Boolean);
  if (fromGit) return fromGit;
  return extractPrUrl(typeof run.result === 'string' ? run.result : undefined);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let lastLoadError: string | null = null;
let cachedAgent: CursorAgentApi | null | undefined;

export function getCursorSdkLoadError(): string | null {
  return lastLoadError;
}

async function loadCursorAgent(): Promise<CursorAgentApi | null> {
  if (cachedAgent !== undefined) return cachedAgent;
  lastLoadError = null;
  try {
    // webpackIgnore: full node_modules image (dashboard-style) provides the package at runtime.
    const sdkModule = '@cursor/sdk';
    const sdk = (await import(/* webpackIgnore: true */ sdkModule)) as {
      Agent?: CursorAgentApi;
    };
    if (typeof sdk.Agent === 'function' || (sdk.Agent && typeof sdk.Agent.create === 'function')) {
      cachedAgent = sdk.Agent!;
      return cachedAgent;
    }
    lastLoadError = '@cursor/sdk loaded but Agent export missing';
    cachedAgent = null;
    return null;
  } catch (error) {
    lastLoadError = error instanceof Error ? error.message : String(error);
    cachedAgent = null;
    return null;
  }
}

export async function isCursorSdkAvailable(): Promise<boolean> {
  return (await loadCursorAgent()) !== null;
}

/**
 * Launch a Cursor Cloud Agent against a gentic-ai repo.
 * Persists agent/run ids via onStarted before waiting so Cloud Run timeouts
 * cannot leave a Studio row stuck as running with a null agent id.
 */
export async function launchCloudAgent(
  input: CloudAgentLaunchInput,
  options: CloudAgentLaunchOptions,
): Promise<CloudAgentLaunchResult> {
  const apiKey = readEnv('CURSOR_API_KEY');
  if (options.dryRun) {
    const id = `bc-dryrun-${hashPrompt(input.prompt + input.stage)}`;
    const runId = `run-${Date.now()}`;
    await options.onStarted?.({ agentId: id, runId });
    return {
      dryRun: true,
      agentId: id,
      runId,
      status: 'finished',
      resultText: `[dry-run] Completed stage ${input.stage} for ${input.repoUrl}`,
      prUrl: null,
    };
  }

  if (!apiKey) {
    return {
      dryRun: false,
      agentId: 'bc-missing-key',
      runId: `run-${Date.now()}`,
      status: 'error',
      error:
        'CURSOR_API_KEY is not set. Cloud Agents cannot run — set the key on Cloud Run and retry.',
      prUrl: null,
    };
  }

  const Agent = await loadCursorAgent();
  if (!Agent) {
    return {
      dryRun: false,
      agentId: `bc-nosdk-${hashPrompt(input.stage)}`,
      runId: `run-${Date.now()}`,
      status: 'error',
      error: `@cursor/sdk is not available in this runtime${
        lastLoadError ? ` (${lastLoadError})` : ''
      }.`,
      prUrl: null,
    };
  }

  let agent: CursorAgentHandle | null = null;
  let started = false;
  let leaveRunning = false;
  try {
    const modelId = readEnv('CURSOR_CLOUD_MODEL') || 'composer-2.5';
    agent = await Agent.create({
      apiKey,
      model: { id: modelId },
      cloud: {
        env: { type: 'cloud' },
        repos: [{ url: input.repoUrl, startingRef: 'main' }],
        autoCreatePR: true,
        skipReviewerRequest: true,
        envVars: input.env,
      },
    });

    const run = await agent.send(input.prompt);
    started = true;
    await options.onStarted?.({ agentId: agent.agentId, runId: run.id });

    const waitTimeoutMs = resolveAgentWaitTimeoutMs(options.waitTimeoutMs);
    const waited = await Promise.race([
      run.wait().then((result) => ({ kind: 'done' as const, result })),
      sleep(waitTimeoutMs).then(() => ({ kind: 'timeout' as const })),
    ]);

    if (waited.kind === 'timeout') {
      // Do not dispose — cloud agent keeps running; Studio will poll via fetchCloudAgentStatus.
      leaveRunning = true;
      return {
        dryRun: false,
        agentId: agent.agentId,
        runId: run.id,
        status: 'running',
        prUrl: prUrlFromRun(run),
      };
    }

    const result = waited.result;
    return {
      dryRun: false,
      agentId: agent.agentId,
      runId: run.id,
      status: result.status === 'error' ? 'error' : 'finished',
      resultText: typeof result.result === 'string' ? result.result : undefined,
      error:
        result.status === 'error'
          ? result.error?.message || 'Cloud agent run failed'
          : undefined,
      prUrl: prUrlFromRun(result),
    };
  } catch (error) {
    return {
      dryRun: false,
      agentId: agent?.agentId && started ? agent.agentId : 'bc-error',
      runId: `run-${Date.now()}`,
      status: 'error',
      error: error instanceof Error ? error.message : 'Cloud agent launch failed',
    };
  } finally {
    if (
      agent &&
      !leaveRunning &&
      typeof agent[Symbol.asyncDispose] === 'function'
    ) {
      await agent[Symbol.asyncDispose]();
    }
  }
}

/**
 * Poll Cursor for an in-flight cloud agent. Used after Studio's wait budget expires
 * or the HTTP request was killed by Cloud Run.
 */
export async function fetchCloudAgentStatus(
  agentId: string,
): Promise<CloudAgentLaunchResult> {
  const apiKey = readEnv('CURSOR_API_KEY');
  if (!apiKey) {
    return {
      dryRun: false,
      agentId,
      runId: 'unknown',
      status: 'error',
      error: 'CURSOR_API_KEY is not set',
    };
  }

  const Agent = await loadCursorAgent();
  if (!Agent?.get || !Agent.listRuns) {
    return {
      dryRun: false,
      agentId,
      runId: 'unknown',
      status: 'error',
      error: `@cursor/sdk Agent.get/listRuns unavailable${
        lastLoadError ? ` (${lastLoadError})` : ''
      }`,
    };
  }

  try {
    const info = await Agent.get(agentId, { apiKey });
    const runs = await Agent.listRuns(agentId, { runtime: 'cloud', apiKey, limit: 5 });
    const latest = runs.items?.[0];
    const runId = latest?.id || 'unknown';
    const runStatus = (latest?.status || info.status || 'running').toLowerCase();

    if (runStatus === 'error' || runStatus === 'cancelled' || runStatus === 'expired') {
      return {
        dryRun: false,
        agentId,
        runId,
        status: 'error',
        error: latest?.error?.message || `Cloud agent ${runStatus}`,
        resultText: typeof latest?.result === 'string' ? latest.result : undefined,
        prUrl: latest ? prUrlFromRun(latest) : null,
      };
    }

    if (runStatus === 'finished' || runStatus === 'completed') {
      return {
        dryRun: false,
        agentId,
        runId,
        status: 'finished',
        resultText: typeof latest?.result === 'string' ? latest.result : undefined,
        prUrl: latest ? prUrlFromRun(latest) : null,
      };
    }

    return {
      dryRun: false,
      agentId,
      runId,
      status: 'running',
      prUrl: latest ? prUrlFromRun(latest) : null,
    };
  } catch (error) {
    return {
      dryRun: false,
      agentId,
      runId: 'unknown',
      status: 'error',
      error: error instanceof Error ? error.message : 'Failed to fetch cloud agent status',
    };
  }
}

/** Runs older than this with no Cursor agent id are treated as orphaned launches. */
export const ORPHAN_AGENT_RUN_MS = 90_000;
