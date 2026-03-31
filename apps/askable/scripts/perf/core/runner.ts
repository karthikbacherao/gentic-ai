import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

import { getAskableRoot, runsDir } from '../config/default';
import { manifestToCsv } from './reporters/csv';
import { writeJson } from './reporters/json';
import { manifestSummaryMd } from './reporters/markdown';
import { runStubScenario, STUB_SCENARIOS } from '../scenarios/stub';
import { perfErrLine } from '../utils/perf-log';
import { toolOverheadDeltaMs } from './segments';
import type { PerfEnvironment, PerfRunManifest, ScenarioResult } from '../types';

function newRunId(): string {
  const t = Date.now();
  const r = crypto.randomBytes(4).toString('hex');
  return `perf-${t}-${r}`;
}

async function resolveSuite(suite: string): Promise<ScenarioResult[]> {
  if (suite === 'website-regression-suite') {
    perfErrLine(
      '[perf] loading suite module: website-regression (first load can take several seconds with tsx)'
    );
    const { runWebsiteRegressionSuite } = await import(
      '../scenarios/website-regression.js'
    );
    perfErrLine('[perf] running website-regression-suite…');
    return runWebsiteRegressionSuite();
  }
  if (suite === 'telephony-regression-suite') {
    perfErrLine(
      '[perf] loading suite module: telephony-regression (first load can take several seconds with tsx)'
    );
    const { runTelephonyRegressionSuite } = await import(
      '../scenarios/telephony-regression.js'
    );
    perfErrLine('[perf] running telephony-regression-suite…');
    return runTelephonyRegressionSuite();
  }

  const key = suite as keyof typeof STUB_SCENARIOS;
  if (STUB_SCENARIOS[key]) {
    const { agentVariant, scenarioId } = STUB_SCENARIOS[key];
    return [runStubScenario({ scenarioId, agentVariant })];
  }
  if (suite === 'all-stub') {
    return [
      runStubScenario({
        scenarioId: 'stub-website-multi-turn',
        agentVariant: 'website',
      }),
      runStubScenario({
        scenarioId: 'stub-telephony-multi-turn',
        agentVariant: 'telephony',
        seed: 43,
      }),
    ];
  }
  throw new Error(
    `Unknown suite "${suite}". Try: website | telephony | website-regression-suite | telephony-regression-suite | all-stub`
  );
}

export interface RunPerfOptions {
  suite: string;
  releaseVersion: string;
  environment?: string;
  warmMode?: 'warm' | 'cold';
  commitSha?: string;
}

export interface RunPerfResult {
  runId: string;
  runDir: string;
  manifest: PerfRunManifest;
}

export async function runPerf(opts: RunPerfOptions): Promise<RunPerfResult> {
  perfErrLine(
    `[perf] runPerf: suite=${opts.suite} releaseVersion=${opts.releaseVersion}`
  );
  const runId = newRunId();
  const versionId = opts.releaseVersion;
  const base = runsDir(versionId);
  const runDir = path.join(base, runId);

  const scenarios = await resolveSuite(opts.suite);
  perfErrLine(
    `[perf] runPerf: ${scenarios.length} scenario(s) resolved, writing artifacts…`
  );

  /** Last scenario with both normal and tool turns wins (connection probes have no tool mix). */
  let toolDelta: number | null = null;
  for (let i = scenarios.length - 1; i >= 0; i--) {
    const d = toolOverheadDeltaMs(scenarios[i].turns);
    if (d != null) {
      toolDelta = d;
      break;
    }
  }

  const manifest: PerfRunManifest = {
    runId,
    suite: opts.suite,
    releaseVersion: versionId,
    createdAt: new Date().toISOString(),
    scenarios,
    toolOverheadDeltaMs: toolDelta,
  };

  const env: PerfEnvironment = {
    releaseVersion: versionId,
    agentVariant: scenarios[0]?.agentVariant ?? 'website',
    scenarioId: scenarios.map((s) => s.scenarioId).join(','),
    environment: opts.environment ?? process.env.NODE_ENV ?? 'development',
    warmMode: opts.warmMode ?? 'warm',
    commitSha: opts.commitSha ?? process.env.GIT_SHA ?? process.env.COMMIT_SHA,
    modelProvider: process.env.ASKABLE_PERF_MODEL_PROVIDER,
    modelName: process.env.ASKABLE_PERF_MODEL_NAME,
    timestamp: manifest.createdAt,
  };

  await fs.mkdir(runDir, { recursive: true });
  await writeJson(path.join(runDir, 'manifest.json'), manifest);
  await writeJson(path.join(runDir, 'metrics.json'), {
    manifest,
    environment: env,
  });
  await fs.writeFile(
    path.join(runDir, 'metrics.csv'),
    manifestToCsv(manifest),
    'utf8'
  );
  await fs.writeFile(
    path.join(runDir, 'summary.md'),
    manifestSummaryMd(manifest),
    'utf8'
  );
  await writeJson(path.join(runDir, 'env.json'), env);

  const eventLines: string[] = [];
  for (const s of scenarios) {
    for (const t of s.turns) {
      eventLines.push(
        JSON.stringify({
          scenarioId: s.scenarioId,
          turnIndex: t.turnIndex,
          turnType: t.turnType,
          responseFirstByteMs: t.responseFirstByteMs,
          turnEndToEndMs: t.turnEndToEndMs,
        })
      );
    }
  }
  await fs.writeFile(
    path.join(runDir, 'events.jsonl'),
    eventLines.join('\n') + (eventLines.length ? '\n' : ''),
    'utf8'
  );

  const rootReadme = path.join(
    getAskableRoot(),
    'test-results',
    versionId,
    'perf',
    'README.txt'
  );
  await fs.mkdir(path.dirname(rootReadme), { recursive: true });
  await fs.writeFile(
    rootReadme,
    `Perf output root for ${versionId}. Latest run: ${runId}\n`,
    'utf8'
  );

  return { runId, runDir, manifest };
}
