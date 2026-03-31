import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { config as dotenvConfig } from 'dotenv';

interface Args {
  baseUrl: string;
  wsBaseUrl?: string;
  baseline: string;
  maxRegressionPct: number;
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

interface LayerMetric {
  metric: string;
  p50: number;
  p95: number;
  p99: number;
  mean: number;
  count: number;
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
  const maxRegressionPct = Number(
    map.get('max-regression-pct') ?? process.env.ASKABLE_PERF_MAX_REGRESSION_PCT ?? 20
  );
  if (!baseUrl) throw new Error('Missing --base-url');
  if (!baseline) throw new Error('Missing --baseline');
  return {
    baseUrl,
    wsBaseUrl,
    baseline,
    maxRegressionPct,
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

function resolveBaselinePath(args: Args): string {
  if (!args.releaseVersion) {
    return path.resolve(
      process.cwd(),
      `test-results/staging-perf/baselines/${args.baseline}.json`
    );
  }
  return path.resolve(
    process.cwd(),
    `../../rlse/${args.releaseVersion}/perf/${args.environment}-baselines/${args.baseline}.json`
  );
}

function resolveReleaseRegressionDir(args: Args): string | null {
  if (!args.releaseVersion) return null;
  return path.resolve(
    process.cwd(),
    `../../rlse/${args.releaseVersion}/perf/${args.environment}-regressions`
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

function toMetricMap(metrics: LayerMetric[]): Map<string, LayerMetric> {
  const m = new Map<string, LayerMetric>();
  for (const row of metrics) m.set(row.metric, row);
  return m;
}

async function main(): Promise<void> {
  loadAskableEnv();
  const args = parseArgs(process.argv.slice(2));
  const distDir = path.resolve(process.cwd(), 'scripts/perf/dist/staging');
  const rotateScript = path.join(distDir, 'rotate-staging-events.js');
  const loadScript = path.join(distDir, 'staging-load-run.js');
  const collectScript = path.join(distDir, 'collect-staging-events.js');

  const baselinePath = resolveBaselinePath(args);
  const baselineRaw = await fs.readFile(baselinePath, 'utf8');
  const baselineParsed = JSON.parse(baselineRaw) as {
    layerMetrics?: { metrics?: LayerMetric[] };
  };
  const baselineMetrics = baselineParsed.layerMetrics?.metrics ?? [];
  if (baselineMetrics.length === 0) {
    throw new Error(`Baseline has no metrics: ${baselinePath}`);
  }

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

  const currentPath = path.resolve(runDir, 'layer-metrics.json');
  const currentRaw = await fs.readFile(currentPath, 'utf8');
  const currentParsed = JSON.parse(currentRaw) as { metrics?: LayerMetric[] };
  const currentMetrics = currentParsed.metrics ?? [];

  const baseMap = toMetricMap(baselineMetrics);
  const currMap = toMetricMap(currentMetrics);

  const regressions: Array<{
    metric: string;
    baselineP95: number;
    currentP95: number;
    deltaPct: number;
    thresholdPct: number;
  }> = [];
  const notes: string[] = [];

  for (const [metric, base] of baseMap.entries()) {
    const curr = currMap.get(metric);
    if (!curr) {
      notes.push(`missing metric in current run: ${metric}`);
      continue;
    }
    if (base.count > 0 && curr.count === 0) {
      regressions.push({
        metric,
        baselineP95: base.p95,
        currentP95: curr.p95,
        deltaPct: 100,
        thresholdPct: args.maxRegressionPct,
      });
      continue;
    }
    if (base.count === 0 || curr.count === 0) continue;
    const deltaPct = base.p95 === 0 ? (curr.p95 > 0 ? 100 : 0) : ((curr.p95 - base.p95) / base.p95) * 100;
    if (deltaPct > args.maxRegressionPct) {
      regressions.push({
        metric,
        baselineP95: base.p95,
        currentP95: curr.p95,
        deltaPct,
        thresholdPct: args.maxRegressionPct,
      });
    }
  }

  const report = {
    baseline: args.baseline,
    baselinePath,
    runDir,
    generatedAt: new Date().toISOString(),
    maxRegressionPct: args.maxRegressionPct,
    releaseVersion: args.releaseVersion ?? null,
    environment: args.environment,
    regressions,
    notes,
  };
  const outJson = path.resolve(runDir, `regression-vs-${args.baseline}.json`);
  await fs.writeFile(outJson, JSON.stringify(report, null, 2), 'utf8');

  const lines = [
    `# Staging regression vs ${args.baseline}`,
    '',
    `- Baseline: \`${baselinePath}\``,
    `- Current run: \`${runDir}\``,
    `- Threshold: p95 regression > ${args.maxRegressionPct}%`,
    '',
  ];
  if (regressions.length === 0) {
    lines.push('## Result', '', '- PASS: no p95 regressions above threshold');
  } else {
    lines.push('## Result', '', `- FAIL: ${regressions.length} metric(s) regressed`);
    lines.push('', '## Regressions', '', '| Metric | baseline p95 | current p95 | delta % |', '|---|---:|---:|---:|');
    for (const r of regressions) {
      lines.push(`| ${r.metric} | ${r.baselineP95.toFixed(1)} | ${r.currentP95.toFixed(1)} | ${r.deltaPct.toFixed(1)}% |`);
    }
  }
  if (notes.length > 0) {
    lines.push('', '## Notes', ...notes.map((n) => `- ${n}`));
  }
  const outMd = path.resolve(runDir, `regression-vs-${args.baseline}.md`);
  await fs.writeFile(outMd, `${lines.join('\n')}\n`, 'utf8');
  process.stdout.write(`[staging-regression] wrote ${outJson}\n`);
  process.stdout.write(`[staging-regression] wrote ${outMd}\n`);

  const releaseRegressionDir = resolveReleaseRegressionDir(args);
  if (releaseRegressionDir) {
    await fs.mkdir(releaseRegressionDir, { recursive: true });
    const releaseJsonPath = path.resolve(
      releaseRegressionDir,
      `${path.basename(runDir)}-vs-${args.baseline}.json`
    );
    const releaseMdPath = path.resolve(
      releaseRegressionDir,
      `${path.basename(runDir)}-vs-${args.baseline}.md`
    );
    await fs.writeFile(releaseJsonPath, JSON.stringify(report, null, 2), 'utf8');
    await fs.writeFile(releaseMdPath, `${lines.join('\n')}\n`, 'utf8');
    process.stdout.write(`[staging-regression] wrote ${releaseJsonPath}\n`);
    process.stdout.write(`[staging-regression] wrote ${releaseMdPath}\n`);
  }

  if (regressions.length > 0) {
    process.exit(2);
  }
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

