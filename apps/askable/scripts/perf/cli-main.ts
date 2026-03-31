/**
 * AS-PERF-3-8 perf framework CLI implementation.
 * Entry: `scripts/perf/cli.ts` (bootstraps first so stderr appears before heavy imports).
 * Run from apps/askable: npx tsx scripts/perf/cli.ts <command> [options]
 */

import path from 'path';
import fs from 'fs/promises';

import { buildBaselineFile } from './core/baseline';
import { compareScenarioToBaseline, mergeComparisons } from './core/comparator';
import { writeJson } from './core/reporters/json';
import { comparisonSummaryMd } from './core/reporters/markdown';
import { baselinesDir, comparisonsDir, getAskableRoot, runsDir } from './config/default';
import type { PerfRunManifest, ScenarioResult } from './types';
import { perfErrLine } from './utils/perf-log';

type PerfEnvName = 'development' | 'staging' | 'production';

/**
 * Load Askable env only for `run` (dynamic import so CLI prints before parsing huge .env files).
 * Baseline/compare intentionally skip env loading for speed.
 */
async function loadAskableEnvAsync(environment?: string): Promise<PerfEnvName> {
  const envName: PerfEnvName =
    environment === 'staging' || environment === 'production'
      ? environment
      : 'development';
  if (process.env.ASKABLE_PERF_SKIP_DOTENV === '1') {
    perfErrLine(
      '[perf] ASKABLE_PERF_SKIP_DOTENV=1 — not loading .env.* (use shell env only)'
    );
    return envName;
  }
  const envPath = path.join(getAskableRoot(), `.env.${envName}`);
  perfErrLine(`[perf] dotenv: loading ${envPath} …`);
  const { config } = await import('dotenv');
  const result = config({ path: envPath, quiet: true });
  if (result.error) {
    perfErrLine(
      `[perf] dotenv: ${result.error.message} (continuing with existing process.env)`
    );
  }
  return envName;
}

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        out[key] = next;
        i++;
      } else {
        out[key] = true;
      }
    }
  }
  return out;
}

async function cmdRun(args: Record<string, string | boolean>) {
  perfErrLine(
    `[perf] run: starting pid=${process.pid} node=${process.version} (loading runner + suites next…)`
  );
  const suite = String(args.suite ?? args.s ?? 'website');
  const version = String(args.version ?? args.v ?? 'v0.3.0');
  const env = args.environment ? String(args.environment) : undefined;
  const loadedEnv = await loadAskableEnvAsync(env);
  perfErrLine(
    `[perf] suite=${suite} releaseVersion=${version} dotenvTarget=.env.${loadedEnv}`
  );
  const { runPerf } = await import('./core/runner.js');
  const { runId, runDir, manifest } = await runPerf({
    suite,
    releaseVersion: version,
    environment: loadedEnv,
  });
  console.log(`Perf run complete: ${runId}`);
  console.log(`Output directory: ${runDir}`);
  console.log(
    `Scenarios: ${manifest.scenarios.map((s: ScenarioResult) => s.scenarioId).join(', ')}`
  );
}

async function readManifest(
  versionId: string,
  runId: string
): Promise<PerfRunManifest> {
  const p = path.join(runsDir(versionId), runId, 'manifest.json');
  const raw = await fs.readFile(p, 'utf8');
  return JSON.parse(raw) as PerfRunManifest;
}

async function cmdBaselineCreate(args: Record<string, string | boolean>) {
  const runId = String(args.run ?? args.r ?? '');
  const version = String(args.version ?? args.v ?? 'v0.3.0');
  const baselineVersion = String(args.baseline ?? args.b ?? 'v0.2.0');
  if (!runId) {
    console.error('Missing --run <runId>');
    process.exit(1);
  }
  const manifest = await readManifest(version, runId);
  for (const scenario of manifest.scenarios) {
    const file = buildBaselineFile(baselineVersion, scenario, runId);
    const outPath = path.join(
      baselinesDir(version),
      baselineVersion,
      scenario.agentVariant,
      `${scenario.scenarioId}.json`
    );
    await writeJson(outPath, file);
    console.log(`Wrote baseline: ${outPath}`);
  }
}

async function cmdCompare(args: Record<string, string | boolean>) {
  const runId = String(args.run ?? args.r ?? '');
  const version = String(args.version ?? args.v ?? 'v0.3.0');
  const baselineVersion = String(args.baseline ?? args.b ?? 'v0.2.0');
  if (!runId) {
    console.error('Missing --run <runId>');
    process.exit(1);
  }
  const manifest = await readManifest(version, runId);
  const comparisons: Awaited<ReturnType<typeof compareScenarioToBaseline>>[] =
    [];
  for (const scenario of manifest.scenarios) {
    const c = await compareScenarioToBaseline(
      version,
      runId,
      scenario,
      baselineVersion
    );
    comparisons.push(c);
  }
  const merged = mergeComparisons(comparisons);
  const outDir = comparisonsDir(version);
  const baseName = `${runId}-vs-${baselineVersion}`;
  await writeJson(path.join(outDir, `${baseName}.json`), merged);
  let md = '';
  for (const c of comparisons) {
    md += comparisonSummaryMd(c) + '\n---\n\n';
  }
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, `${baseName}.md`), md, 'utf8');
  console.log(merged.passed ? 'COMPARE: PASS' : 'COMPARE: FAIL');
  console.log(`Wrote: ${path.join(outDir, `${baseName}.md`)}`);
  if (!merged.passed) {
    process.exit(1);
  }
}

export async function main(): Promise<void> {
  const [, , command, ...rest] = process.argv;
  const args = parseArgs(rest);

  switch (command) {
    case 'run':
      await cmdRun(args);
      break;
    case 'baseline:create':
      await cmdBaselineCreate(args);
      break;
    case 'compare':
      await cmdCompare(args);
      break;
    case 'report':
      console.log(
        'report: use summary.md under runs/<runId>/; compare writes to comparisons/'
      );
      break;
    default:
      console.log(`Usage:
  npx tsx scripts/perf/cli.ts run --suite <name> --version <vX.Y.Z>
  npx tsx scripts/perf/cli.ts baseline:create --run <runId> --version <vX.Y.Z> --baseline <baselineVersion>
  npx tsx scripts/perf/cli.ts compare --run <runId> --version <vX.Y.Z> --baseline <baselineVersion>

Suites:
  website | telephony (single stub scenario)
  website-regression-suite | telephony-regression-suite (AS-PERF-3-9: HTTP probes + stub conversation)
  all-stub (two stub scenarios)
`);
      process.exit(command ? 1 : 0);
  }
}
