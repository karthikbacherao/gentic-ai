import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { config as dotenvConfig } from 'dotenv';

interface Args {
  baseUrl: string;
  wsBaseUrl?: string;
  baseline: string;
  releaseVersion?: string;
  environment: 'staging' | 'production';
  siteId?: string;
  sessions?: number;
  turns?: number;
  concurrency?: number;
  audioDir?: string;
  turnTimeoutMs?: number;
  firstResponseTimeoutMs?: number;
  interChunkDelayMs?: number;
  wsSampleRate?: number;
  introWarmupMs?: number;
  postIntroGraceMs?: number;
  preTurnQuietMs?: number;
  adminToken?: string;
}

function loadAskableEnv(): void {
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenvConfig({ path: '.env', quiet: true });
  dotenvConfig({ path: '.env.local', quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}`, quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}.local`, quiet: true });
}

function parseArgs(argv: string[]): Args {
  const map = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith('--')) {
      map.set(key, val);
      i++;
    } else {
      map.set(key, 'true');
    }
  }
  const baseUrl = map.get('base-url') ?? '';
  const wsBaseUrl = map.get('ws-base-url');
  const baseline = map.get('baseline') ?? '';
  const releaseVersion = map.get('release-version');
  const envRaw = (map.get('environment') ?? 'staging').toLowerCase();
  const environment = envRaw === 'prod' || envRaw === 'production' ? 'production' : 'staging';
  if (!baseUrl) throw new Error('Missing --base-url');
  if (!baseline) throw new Error('Missing --baseline');
  return {
    baseUrl,
    wsBaseUrl,
    baseline,
    releaseVersion,
    environment,
    siteId: map.get('site-id'),
    sessions: map.get('sessions') ? Number(map.get('sessions')) : undefined,
    turns: map.get('turns') ? Number(map.get('turns')) : undefined,
    concurrency: map.get('concurrency') ? Number(map.get('concurrency')) : undefined,
    audioDir: map.get('audio-dir'),
    turnTimeoutMs: map.get('turn-timeout-ms')
      ? Number(map.get('turn-timeout-ms'))
      : undefined,
    firstResponseTimeoutMs: map.get('first-response-timeout-ms')
      ? Number(map.get('first-response-timeout-ms'))
      : undefined,
    interChunkDelayMs: map.get('inter-chunk-delay-ms')
      ? Number(map.get('inter-chunk-delay-ms'))
      : undefined,
    wsSampleRate: map.get('ws-sample-rate')
      ? Number(map.get('ws-sample-rate'))
      : undefined,
    introWarmupMs: map.get('intro-warmup-ms')
      ? Number(map.get('intro-warmup-ms'))
      : undefined,
    postIntroGraceMs: map.get('post-intro-grace-ms')
      ? Number(map.get('post-intro-grace-ms'))
      : undefined,
    preTurnQuietMs: map.get('pre-turn-quiet-ms')
      ? Number(map.get('pre-turn-quiet-ms'))
      : undefined,
    adminToken: map.get('admin-token') ?? process.env.PERF_ADMIN_TOKEN,
  };
}

function resolveBaselineDir(args: Args): string {
  if (!args.releaseVersion) {
    return path.resolve(process.cwd(), 'test-results/staging-perf/baselines');
  }
  return path.resolve(
    process.cwd(),
    `../../rlse/${args.releaseVersion}/perf/${args.environment}-baselines`
  );
}

async function runNodeScript(
  scriptPath: string,
  args: string[],
  onStdout?: (line: string) => void
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: process.cwd(),
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      process.stdout.write(chunk);
      if (!onStdout) return;
      for (const line of chunk.split('\n')) {
        const trimmed = line.trim();
        if (trimmed) onStdout(trimmed);
      }
    });
    child.stderr.on('data', (chunk: string) => process.stderr.write(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command failed (${path.basename(scriptPath)}), exit=${code}`));
    });
  });
}

function buildLoadArgs(a: Args): string[] {
  const out: string[] = ['--base-url', a.baseUrl];
  if (a.siteId) out.push('--site-id', a.siteId);
  if (typeof a.sessions === 'number') out.push('--sessions', String(a.sessions));
  if (typeof a.turns === 'number') out.push('--turns', String(a.turns));
  if (typeof a.concurrency === 'number') out.push('--concurrency', String(a.concurrency));
  if (a.audioDir) out.push('--audio-dir', a.audioDir);
  if (typeof a.turnTimeoutMs === 'number') out.push('--turn-timeout-ms', String(a.turnTimeoutMs));
  if (typeof a.firstResponseTimeoutMs === 'number') {
    out.push('--first-response-timeout-ms', String(a.firstResponseTimeoutMs));
  }
  if (typeof a.interChunkDelayMs === 'number') {
    out.push('--inter-chunk-delay-ms', String(a.interChunkDelayMs));
  }
  if (typeof a.wsSampleRate === 'number') out.push('--ws-sample-rate', String(a.wsSampleRate));
  if (typeof a.introWarmupMs === 'number') out.push('--intro-warmup-ms', String(a.introWarmupMs));
  if (typeof a.postIntroGraceMs === 'number') {
    out.push('--post-intro-grace-ms', String(a.postIntroGraceMs));
  }
  if (typeof a.preTurnQuietMs === 'number') out.push('--pre-turn-quiet-ms', String(a.preTurnQuietMs));
  return out;
}

async function main(): Promise<void> {
  loadAskableEnv();
  const args = parseArgs(process.argv.slice(2));
  const distDir = path.resolve(process.cwd(), 'scripts/perf/dist/staging');
  const rotateScript = path.join(distDir, 'rotate-staging-events.js');
  const loadScript = path.join(distDir, 'staging-load-run.js');
  const collectScript = path.join(distDir, 'collect-staging-events.js');

  const rotateArgs = ['--base-url', args.baseUrl];
  if (args.wsBaseUrl) rotateArgs.push('--ws-base-url', args.wsBaseUrl);
  if (args.adminToken) rotateArgs.push('--admin-token', args.adminToken);
  await runNodeScript(rotateScript, rotateArgs);

  let runDir = '';
  await runNodeScript(loadScript, buildLoadArgs(args), (line) => {
    const m = line.match(/^\[staging-load\] complete\. output:\s+(.+)$/);
    if (m && m[1]) runDir = m[1].trim();
  });
  if (!runDir) {
    throw new Error('Could not determine staging run output directory from staging-load logs.');
  }

  const collectArgs = ['--base-url', args.baseUrl, '--run-dir', runDir];
  if (args.wsBaseUrl) collectArgs.push('--ws-base-url', args.wsBaseUrl);
  if (args.adminToken) collectArgs.push('--admin-token', args.adminToken);
  await runNodeScript(collectScript, collectArgs);

  const baselineDir = resolveBaselineDir(args);
  await fs.mkdir(baselineDir, { recursive: true });

  const layerMetricsPath = path.resolve(runDir, 'layer-metrics.json');
  const raw = await fs.readFile(layerMetricsPath, 'utf8');
  const metrics = JSON.parse(raw);
  const baselineOutPath = path.resolve(baselineDir, `${args.baseline}.json`);
  const payload = {
    baseline: args.baseline,
    createdAt: new Date().toISOString(),
    sourceRunDir: runDir,
    baseUrl: args.baseUrl,
    releaseVersion: args.releaseVersion ?? null,
    environment: args.environment,
    config: {
      siteId: args.siteId ?? null,
      sessions: args.sessions ?? null,
      turns: args.turns ?? null,
      concurrency: args.concurrency ?? null,
    },
    layerMetrics: metrics,
  };
  await fs.writeFile(baselineOutPath, JSON.stringify(payload, null, 2), 'utf8');
  process.stdout.write(`[staging-baseline] wrote ${baselineOutPath}\n`);
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

