/**
 * Production / staging voice model comparison benchmark (website + telephony).
 *
 * Run against production:
 *   PLAYWRIGHT_TEST_BASE_URL=https://askable.gentic.in \\
 *   npm run test:e2e:prod-benchmark -w askable
 *
 * Run telephony WS benchmark (Exotel simulator):
 *   ASKABLE_BENCHMARK_BASE_URL=https://askable.gentic.in \\
 *   npm run benchmark:voice:telephony -w askable
 *
 * Compare 2.5 vs 3.1: set ASKABLE_LIVE_API_VOICE_MODEL_ID on the **server** (or staging),
 * run twice, diff JSON under test-results/model-benchmark/.
 *
 * @tag @model-comparison @prod-benchmark
 */

import { test, expect } from '@playwright/test';
import {
  BENCHMARK_CONVERSATION_TURNS,
  BENCHMARK_INTERRUPT_PROMPT,
  createEmptyReport,
  benchmarkOutputInstructions,
  detectEmailMention,
  DEFAULT_BENCHMARK_SITE_ID,
  evaluateIntroResponse,
  evaluateTurnResponse,
  finalizeBenchmarkReport,
  formatAgentResponseLog,
  createEmptyBenchmarkTurn,
  type BenchmarkTurnResult,
  type VoiceModelBenchmarkReport,
} from '../../helpers/voice-model-benchmark';
import { writeBenchmarkReport } from '../../helpers/voice-model-benchmark-report';
import {
  loadInterruptAudioBase64,
  loadTurnAudioBase64,
  readWebsiteBenchmarkSnapshot,
  readWebsiteTurnAgentAudioPcm16,
  applyWebsiteTurnStt,
  sendWebsiteWsAudioBase64,
  waitForAgentSpeakingOrListening,
  waitForTurnAgentActivity,
  waitForTurnQuiet,
} from '../../helpers/voice-model-benchmark-website';
import {
  resolveAskableTestWebSocketUrl,
  startHomepageEmbeddedVoice,
} from '../../helpers/askable-homepage-voice';

const INTRO_TIMEOUT_MS = Number(process.env.ASKABLE_BENCHMARK_INTRO_TIMEOUT_MS ?? 90_000);
const TURN_FIRST_RESPONSE_MS = Number(process.env.ASKABLE_BENCHMARK_TURN_FIRST_RESPONSE_MS ?? 45_000);
const TURN_QUIET_MS = Number(process.env.ASKABLE_BENCHMARK_TURN_QUIET_MS ?? 2_000);
const TURN_END_TIMEOUT_MS = Number(process.env.ASKABLE_BENCHMARK_TURN_END_TIMEOUT_MS ?? 90_000);

/** Headroom for intro + 4 scripted turns on slow production voice (override via env). */
const BENCHMARK_TEST_TIMEOUT_MS = Number(
  process.env.ASKABLE_BENCHMARK_TEST_TIMEOUT_MS ??
    INTRO_TIMEOUT_MS * 3 +
      BENCHMARK_CONVERSATION_TURNS.length * (TURN_FIRST_RESPONSE_MS + TURN_END_TIMEOUT_MS) +
      120_000,
);

test.describe('Voice model comparison benchmark @model-comparison @prod-benchmark', () => {
  test.beforeEach(async ({ context, browserName }, testInfo) => {
    testInfo.skip(browserName !== 'chromium', 'Voice benchmark requires Chromium');
    await context.grantPermissions(['microphone']);
  });

  test('website: conversation, interruption, email probe — collect timing report', async ({
    page,
  }) => {
    test.setTimeout(BENCHMARK_TEST_TIMEOUT_MS);

    const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL ?? 'http://localhost:3000';
    const log = (msg: string) => console.log(`[model-benchmark] ${msg}`);
    log(
      `timeouts — test=${BENCHMARK_TEST_TIMEOUT_MS}ms intro=${INTRO_TIMEOUT_MS}ms turnFirst=${TURN_FIRST_RESPONSE_MS}ms turnEnd=${TURN_END_TIMEOUT_MS}ms`,
    );
    const report: VoiceModelBenchmarkReport = createEmptyReport({
      channel: 'website',
      baseUrl,
      siteId: process.env.ASKABLE_BENCHMARK_SITE_ID ?? DEFAULT_BENCHMARK_SITE_ID,
    });

    let wsUrl: string | null = null;
    let wsSessionModel: string | null = null;

    log('Navigating to homepage…');
    await page.goto('/', { timeout: 60_000 });
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });

    const introStart = Date.now();
    log('Starting homepage voice session…');
    const wsSession = await startHomepageEmbeddedVoice(page, {
      sessionTimeoutMs: INTRO_TIMEOUT_MS,
      logPrefix: '[model-benchmark:homepage-voice]',
      injectWebSocketHooks: true,
    });
    report.intro.waitMs = Date.now() - introStart;
    log(`Session ready in ${report.intro.waitMs}ms (model=${wsSession.model ?? 'unknown'})`);

    wsUrl = wsSession.wsUrl || null;
    wsSessionModel = wsSession.model;
    report.serverReportedModelId = wsSessionModel;
    report.sessionId = wsSession.sessionId || null;
    if (!wsUrl) {
      report.errors.push('ws-session response missing wsUrl');
    }

    wsUrl = await resolveAskableTestWebSocketUrl(page, wsUrl);
    expect(wsUrl, 'WebSocket URL required for benchmark audio turns').toBeTruthy();
    log(`WebSocket URL resolved: ${wsUrl?.split('?')[0]}`);

    log('Waiting for agent intro audio…');
    await waitForTurnAgentActivity(page, {
      timeoutMs: INTRO_TIMEOUT_MS,
      minAudioChunks: 1,
      logLabel: 'intro agent audio',
    });
    const introSnap = await readWebsiteBenchmarkSnapshot(page);
    report.intro.firstAgentSignalMs = introSnap.turnSnapshot.firstAgentSignalMs;
    report.intro.agentAudioChunks = introSnap.turnSnapshot.agentAudioChunks ?? 0;
    report.intro.agentTextSnippets = introSnap.turnSnapshot.agentTextSnippets ?? [];
    report.intro.combinedText = report.intro.agentTextSnippets.join(' ').trim();
    report.intro.evaluation = evaluateIntroResponse(
      report.intro.agentTextSnippets,
      report.intro.agentAudioChunks,
    );
    log(formatAgentResponseLog('intro', report.intro.agentTextSnippets, report.intro.agentAudioChunks));
    log(
      `intro evaluation: ${report.intro.evaluation.passed ? 'PASS' : 'FAIL'} — ${report.intro.evaluation.notes.join('; ')}`,
    );
    report.events.push(...introSnap.events.map((e) => ({ ...e, direction: e.direction as 'inbound' | 'outbound' })));

    const introQuiet = await waitForTurnQuiet(page, {
      quietMs: TURN_QUIET_MS,
      timeoutMs: TURN_END_TIMEOUT_MS,
      logLabel: 'intro quiet',
    });
    if (introQuiet === 'timeout') {
      report.errors.push('Intro did not reach quiet within timeout (proceeding anyway)');
      log('intro quiet timed out — proceeding to scripted turns');
    }
    await applyWebsiteTurnStt(
      'intro',
      {
        agentTextSnippets: report.intro.agentTextSnippets,
        combinedText: report.intro.combinedText,
        agentAudioChunks: report.intro.agentAudioChunks,
        notes: [],
      },
      await readWebsiteTurnAgentAudioPcm16(page),
    );
    report.intro.combinedText = report.intro.agentTextSnippets.join(' ').trim();
    report.intro.evaluation = evaluateIntroResponse(
      report.intro.agentTextSnippets,
      report.intro.agentAudioChunks,
    );
    log(formatAgentResponseLog('intro', report.intro.agentTextSnippets, report.intro.agentAudioChunks));

    for (let i = 0; i < BENCHMARK_CONVERSATION_TURNS.length; i++) {
      const spec = BENCHMARK_CONVERSATION_TURNS[i];
      log(`Turn ${i + 1}/${BENCHMARK_CONVERSATION_TURNS.length}: ${spec.id}`);
      const audioFileIndex = Math.min(i + 1, 5);
      const turnStart = Date.now();
      const turn = createEmptyBenchmarkTurn({
        turnId: spec.id,
        label: spec.label,
        userPromptText: spec.text,
        startedAtMs: turnStart,
      });

      try {
        const audioB64 = await loadTurnAudioBase64(audioFileIndex);
        await sendWebsiteWsAudioBase64(page, wsUrl!, audioB64);

        const gotResponse = await waitForTurnAgentActivity(page, {
          timeoutMs: TURN_FIRST_RESPONSE_MS,
          logLabel: `${spec.id} first response`,
        });
        if (!gotResponse) {
          turn.notes.push('No agent audio/text within first-response timeout');
        }

        // Interrupt during q2 while agent is speaking
        if (spec.id === 'q2') {
          report.interruption.attempted = true;
          report.interruption.duringTurnId = spec.id;
          const speaking = await waitForAgentSpeakingOrListening(page, 15_000);
          if (speaking === 'speaking') {
            await page.waitForTimeout(800);
            const beforeSnap = await readWebsiteBenchmarkSnapshot(page);
            report.interruption.agentAudioChunksBeforeInterrupt =
              beforeSnap.turnSnapshot.agentAudioChunks ?? 0;

            const interruptAudio = await loadInterruptAudioBase64();
            await sendWebsiteWsAudioBase64(page, wsUrl!, interruptAudio);
            turn.notes.push(`Sent interrupt prompt: ${BENCHMARK_INTERRUPT_PROMPT}`);

            await page.waitForTimeout(3_000);
            const afterSnap = await readWebsiteBenchmarkSnapshot(page);
            report.interruption.agentAudioChunksAfterInterrupt =
              (afterSnap.turnSnapshot.agentAudioChunks ?? 0) -
              report.interruption.agentAudioChunksBeforeInterrupt;
            report.interruption.interruptedSignalMs = afterSnap.events.find((e) => e.kind === 'interrupted')?.atMs ?? null;
            report.interruption.pivotTextSnippets = afterSnap.turnSnapshot.agentTextSnippets ?? [];
            report.interruption.success =
              afterSnap.turnSnapshot.interruptedReceived ||
              report.interruption.pivotTextSnippets.some((t) => /pric/i.test(t));
            if (!report.interruption.success) {
              report.interruption.notes.push('No interrupted signal or pricing pivot detected');
            }
          } else {
            report.interruption.notes.push(`Agent not speaking at interrupt window (status=${speaking})`);
          }
        }

        await waitForTurnQuiet(page, {
          quietMs: TURN_QUIET_MS,
          timeoutMs: TURN_END_TIMEOUT_MS,
          logLabel: `${spec.id} quiet`,
        });
        const turnAudioPcm = await readWebsiteTurnAgentAudioPcm16(page);
        const snap = await readWebsiteBenchmarkSnapshot(page);
        turn.firstAgentSignalMs = snap.turnSnapshot.firstAgentSignalMs;
        turn.agentAudioChunks = snap.turnSnapshot.agentAudioChunks ?? 0;
        turn.agentTextSnippets = snap.turnSnapshot.agentTextSnippets ?? [];
        await applyWebsiteTurnStt(spec.id, turn, turnAudioPcm);
        turn.combinedText = turn.agentTextSnippets.join(' ').trim();
        turn.evaluation = evaluateTurnResponse(spec.id, turn.agentTextSnippets, turn.agentAudioChunks);
        log(formatAgentResponseLog(spec.id, turn.agentTextSnippets, turn.agentAudioChunks));
        log(
          `${spec.id} evaluation: ${turn.evaluation.passed ? 'PASS' : 'FAIL'} — ${turn.evaluation.notes.join('; ')}`,
        );
        if (!turn.evaluation.passed) {
          turn.notes.push('Response evaluation failed');
        }
        turn.interruptedReceived = snap.turnSnapshot.interruptedReceived ?? false;
        turn.emailMentionDetected = turn.agentTextSnippets.some((t) => detectEmailMention(t));
        turn.duplicateAgentBurst = turn.agentAudioChunks > 80;
        if (turn.duplicateAgentBurst) {
          turn.notes.push('High agent audio chunk count — possible stacked responses');
        }
        turn.turnEndMs = Date.now() - turnStart;
        report.events.push(
          ...snap.events.map((e) => ({ ...e, direction: e.direction as 'inbound' | 'outbound' })),
        );
      } catch (err) {
        turn.notes.push(err instanceof Error ? err.message : String(err));
        report.errors.push(`Turn ${spec.id}: ${turn.notes[turn.notes.length - 1]}`);
      }

      report.turns.push(turn);
      await page.waitForTimeout(500);
    }

    finalizeBenchmarkReport(report);
    const reportPath = await writeBenchmarkReport(report);
    console.log(benchmarkOutputInstructions(reportPath, report));

    expect(report.intro.firstAgentSignalMs, 'Agent should speak after connect').not.toBeNull();
    expect(report.intro.evaluation.passed, 'Intro should have agent audio').toBe(true);
    expect(report.summary.successfulTurns).toBeGreaterThanOrEqual(2);
  });
});
