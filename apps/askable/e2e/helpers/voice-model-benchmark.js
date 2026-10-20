"use strict";
/**
 * Shared types and utilities for 2.5 vs 3.1 live voice model comparison benchmarks.
 * Used by Playwright (@model-comparison) and scripts/perf/production/voice-model-benchmark.ts.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BENCHMARK_INTERRUPT_PROMPT = exports.BENCHMARK_CONVERSATION_TURNS = exports.DEFAULT_BENCHMARK_SITE_ID = exports.FLASH_LIVE_31_MODEL_ID = exports.FLASH_LIVE_25_MODEL_ID = void 0;
exports.readRunnerExpectedModelId = readRunnerExpectedModelId;
exports.modelIdToSlug = modelIdToSlug;
exports.combineAgentText = combineAgentText;
exports.formatAgentResponseLog = formatAgentResponseLog;
exports.formatAgentTranscriptChunkLog = formatAgentTranscriptChunkLog;
exports.evaluateIntroResponse = evaluateIntroResponse;
exports.evaluateTurnResponse = evaluateTurnResponse;
exports.createEmptyBenchmarkTurn = createEmptyBenchmarkTurn;
exports.createEmptyReport = createEmptyReport;
exports.detectEmailMention = detectEmailMention;
exports.collectEmailSnippets = collectEmailSnippets;
exports.finalizeBenchmarkReport = finalizeBenchmarkReport;
exports.buildWebsiteWebSocketBenchmarkInitScript = buildWebsiteWebSocketBenchmarkInitScript;
exports.benchmarkOutputInstructions = benchmarkOutputInstructions;
exports.FLASH_LIVE_25_MODEL_ID = 'gemini-2.5-flash-native-audio-preview-12-2025';
exports.FLASH_LIVE_31_MODEL_ID = 'gemini-3.1-flash-live-preview';
exports.DEFAULT_BENCHMARK_SITE_ID = 'askable-homepage';
/** Scripted conversation for model comparison (website + telephony). */
exports.BENCHMARK_CONVERSATION_TURNS = [
    {
        id: 'q1',
        label: 'Product overview',
        text: 'What is Askable and what does it do?',
    },
    {
        id: 'q2',
        label: 'Long answer (interrupt target)',
        text: 'How does Askable help me add voice AI to my website?',
    },
    {
        id: 'q3',
        label: 'Industry fit',
        text: 'What industries is Askable best suited for?',
    },
    {
        id: 'email-probe',
        label: 'Waitlist / email probe',
        text: 'I am interested in early access. What do you need from me to join the waitlist?',
    },
];
exports.BENCHMARK_INTERRUPT_PROMPT = 'Actually, stop — can you just tell me about pricing instead?';
const EMAIL_PATTERN = /\b(email|e-mail|waitlist|early access|contact details|your address|spell.*@|at the rate|join the list)\b/i;
function readRunnerExpectedModelId() {
    return (process.env.ASKABLE_LIVE_API_VOICE_MODEL_ID?.trim() ||
        process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID?.trim() ||
        process.env.NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID?.trim() ||
        process.env.NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID?.trim() ||
        exports.FLASH_LIVE_31_MODEL_ID);
}
function modelIdToSlug(modelId) {
    if (modelId.includes('3.1'))
        return '31';
    if (modelId.includes('2.5'))
        return '25';
    return modelId.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40);
}
function combineAgentText(snippets) {
    return snippets
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' ')
        .trim();
}
function formatAgentResponseLog(phase, snippets, audioChunks) {
    const combinedText = combineAgentText(snippets);
    const textForLog = combinedText || '(no text)';
    return `[model-benchmark] ${phase} — audioChunks=${audioChunks} textLen=${combinedText.length} text=${JSON.stringify(textForLog)}`;
}
/** Log a single live transcript chunk (website + telephony benchmarks). */
function formatAgentTranscriptChunkLog(phase, role, text) {
    return `[model-benchmark] ${phase} ${role} transcript: ${JSON.stringify(text)}`;
}
const TURN_RELEVANCE_CHECKS = {
    q1: /askable|voice|product|platform|assistant/i,
    q2: /website|embed|voice|integrat|add/i,
    q3: /industr|vertical|use case|suit|fit/i,
    'email-probe': /email|waitlist|early access|contact|address/i,
};
function evaluateIntroResponse(snippets, audioChunks) {
    const combinedText = combineAgentText(snippets);
    const notes = [];
    const passed = audioChunks > 0;
    if (audioChunks === 0)
        notes.push('No intro audio chunks received');
    else
        notes.push(`Intro audio: ${audioChunks} chunks`);
    if (combinedText) {
        notes.push(`Intro text: ${combinedText.length} chars`);
        if (!/askable|voice|agent|help|assist/i.test(combinedText)) {
            notes.push('Intro text does not mention product/agent (soft check)');
        }
    }
    else {
        notes.push('No intro transcription (audio-only is OK if chunks > 0)');
    }
    return { passed, notes, combinedText };
}
function evaluateTurnResponse(turnId, snippets, audioChunks) {
    const combinedText = combineAgentText(snippets);
    const notes = [];
    const passed = audioChunks > 0 || combinedText.length > 0;
    if (!passed)
        notes.push('No agent audio or text for this turn');
    else
        notes.push(`audioChunks=${audioChunks} textLen=${combinedText.length}`);
    const relevance = TURN_RELEVANCE_CHECKS[turnId];
    if (relevance && combinedText && !relevance.test(combinedText)) {
        notes.push(`Text may not address turn "${turnId}" (soft relevance check)`);
    }
    return { passed, notes, combinedText };
}
const emptyEvaluation = () => ({
    passed: false,
    notes: [],
    combinedText: '',
});
function createEmptyBenchmarkTurn(partial) {
    return {
        ...partial,
        firstAgentSignalMs: null,
        turnEndMs: null,
        agentAudioChunks: 0,
        agentTextSnippets: [],
        interruptedReceived: false,
        clearReceived: false,
        toolCallDetected: false,
        emailMentionDetected: false,
        duplicateAgentBurst: false,
        notes: [],
        combinedText: '',
        evaluation: emptyEvaluation(),
    };
}
function createEmptyReport(input) {
    const now = Date.now();
    return {
        schemaVersion: 1,
        runId: `benchmark-${input.channel}-${now}`,
        recordedAt: new Date(now).toISOString(),
        channel: input.channel,
        baseUrl: input.baseUrl.replace(/\/$/, ''),
        siteId: input.siteId,
        runnerExpectedModelId: input.runnerExpectedModelId ?? readRunnerExpectedModelId(),
        serverReportedModelId: null,
        sessionId: null,
        success: false,
        errors: [],
        intro: {
            waitMs: 0,
            firstAgentSignalMs: null,
            agentAudioChunks: 0,
            agentTextSnippets: [],
            combinedText: '',
            evaluation: emptyEvaluation(),
        },
        turns: [],
        interruption: {
            attempted: false,
            duringTurnId: null,
            agentAudioChunksBeforeInterrupt: 0,
            interruptedSignalMs: null,
            clearSignalMs: null,
            agentAudioChunksAfterInterrupt: 0,
            pivotTextSnippets: [],
            success: false,
            notes: [],
        },
        emailCapture: { firstMentionMs: null, mentionCount: 0, snippets: [] },
        summary: {
            totalTurns: 0,
            successfulTurns: 0,
            avgFirstResponseMs: null,
            maxAgentAudioChunksInTurn: 0,
            totalAgentAudioChunks: 0,
            totalInterruptedSignals: 0,
            totalClearSignals: 0,
        },
        events: [],
    };
}
function detectEmailMention(text) {
    return EMAIL_PATTERN.test(text);
}
function collectEmailSnippets(texts) {
    return texts.filter((t) => detectEmailMention(t));
}
function finalizeBenchmarkReport(report) {
    const firstResponses = report.turns
        .map((t) => t.firstAgentSignalMs)
        .filter((ms) => ms != null);
    const avgFirstResponseMs = firstResponses.length > 0
        ? Math.round(firstResponses.reduce((a, b) => a + b, 0) / firstResponses.length)
        : null;
    const allEmailSnippets = [
        ...report.turns.flatMap((t) => collectEmailSnippets(t.agentTextSnippets)),
        ...report.interruption.pivotTextSnippets.filter((t) => detectEmailMention(t)),
    ];
    const firstEmailTurn = report.turns.find((t) => t.emailMentionDetected);
    const firstEmailMs = firstEmailTurn?.firstAgentSignalMs ??
        (allEmailSnippets.length > 0 ? report.intro.firstAgentSignalMs : null);
    report.emailCapture = {
        firstMentionMs: firstEmailMs,
        mentionCount: allEmailSnippets.length,
        snippets: allEmailSnippets.slice(0, 20),
    };
    report.summary = {
        totalTurns: report.turns.length,
        successfulTurns: report.turns.filter((t) => t.firstAgentSignalMs != null).length,
        avgFirstResponseMs,
        maxAgentAudioChunksInTurn: report.turns.reduce((max, t) => Math.max(max, t.agentAudioChunks), 0),
        totalAgentAudioChunks: report.turns.reduce((sum, t) => sum + t.agentAudioChunks, 0),
        totalInterruptedSignals: report.events.filter((e) => e.kind === 'interrupted').length,
        totalClearSignals: report.events.filter((e) => e.kind === 'clear').length,
    };
    report.success =
        report.errors.length === 0 &&
            report.intro.firstAgentSignalMs != null &&
            report.summary.successfulTurns >= Math.min(2, exports.BENCHMARK_CONVERSATION_TURNS.length);
    return report;
}
/** Playwright init script: tap website widget WebSocket traffic + capture WS for audio injection. */
function buildWebsiteWebSocketBenchmarkInitScript() {
    return `
(() => {
  if (window.__askableVoiceBenchmarkInstalled) return;
  window.__askableVoiceBenchmarkInstalled = true;
  window.__askableTestWSInstance = null;
  window.__askableTestWSInstances = [];
  window.__askableVoiceBenchmark = {
    events: [],
    counters: { inboundAudio: 0, inboundText: 0, interrupted: 0, outboundAudio: 0 },
    startedAt: Date.now(),
    resetTurn() {
      this.turnStartedAt = Date.now();
      this.turnInboundAudio = 0;
      this.turnInboundText = [];
      this.turnAgentAudioB64 = [];
      this.turnInterrupted = false;
    },
    snapshotTurn() {
      return {
        firstAgentSignalMs: this.turnFirstAgentMs ?? null,
        agentAudioChunks: this.turnInboundAudio ?? 0,
        agentTextSnippets: [...(this.turnInboundText ?? [])],
        agentAudioB64: [...(this.turnAgentAudioB64 ?? [])],
        interruptedReceived: !!this.turnInterrupted,
      };
    },
  };
  const bench = window.__askableVoiceBenchmark;
  const push = (direction, kind, summary) => {
    bench.events.push({ atMs: Date.now() - bench.startedAt, direction, kind, summary });
  };
  const Original = window.WebSocket;
  window.WebSocket = class extends Original {
    constructor(url, protocols) {
      super(url, protocols);
      const urlStr = typeof url === 'string' ? url : url.toString();
      if (!/websocket|\\/api\\/voice\\/ws|askable-ws/i.test(urlStr)) return;
      const ws = this;
      window.__askableTestWSInstances.push({ url: urlStr, instance: ws, createdAt: Date.now() });
      window.__askableTestWSInstance = ws;
      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === 'audio' || msg.data) {
            bench.counters.inboundAudio++;
            bench.turnInboundAudio = (bench.turnInboundAudio ?? 0) + 1;
            bench.turnAgentAudioB64 = bench.turnAgentAudioB64 ?? [];
            const audioB64 = msg.audio || msg.data;
            if (audioB64) bench.turnAgentAudioB64.push(String(audioB64));
            if (bench.turnFirstAgentMs == null) bench.turnFirstAgentMs = Date.now() - (bench.turnStartedAt ?? bench.startedAt);
            push('inbound', 'audio', 'agent audio chunk');
          }
          if (msg.type === 'text' && msg.text) {
            bench.counters.inboundText++;
            bench.turnInboundText = bench.turnInboundText ?? [];
            bench.turnInboundText.push(String(msg.text));
            if (bench.turnFirstAgentMs == null) bench.turnFirstAgentMs = Date.now() - (bench.turnStartedAt ?? bench.startedAt);
            push('inbound', 'text', String(msg.text));
            console.log('[model-benchmark] assistant transcript: ' + JSON.stringify(String(msg.text)));
          }
          if (msg.type === 'interrupted' || msg.serverContent?.interrupted) {
            bench.counters.interrupted++;
            bench.turnInterrupted = true;
            push('inbound', 'interrupted', 'interrupted');
          }
        } catch {}
      });
      const origSend = ws.send.bind(ws);
      ws.send = function(data) {
        try {
          const msg = JSON.parse(String(data));
          if (msg.type === 'audio' || msg.audio) {
            bench.counters.outboundAudio++;
            push('outbound', 'audio', 'user audio chunk');
          }
          if (msg.type === 'audioStreamEnd') push('outbound', 'audioStreamEnd', 'user turn end');
        } catch {}
        return origSend(data);
      };
    }
  };
})();
`.trim();
}
function benchmarkOutputInstructions(reportPath, report) {
    return [
        `[model-benchmark] Report: ${reportPath}`,
        `[model-benchmark] Channel: ${report.channel} | site: ${report.siteId}`,
        `[model-benchmark] Runner expected model: ${report.runnerExpectedModelId}`,
        `[model-benchmark] Server reported model: ${report.serverReportedModelId ?? 'unknown'}`,
        `[model-benchmark] Intro first agent signal: ${report.intro.firstAgentSignalMs ?? 'NA'} ms`,
        `[model-benchmark] Intro evaluation: ${report.intro.evaluation.passed ? 'PASS' : 'FAIL'} — ${report.intro.evaluation.notes.join('; ')}`,
        `[model-benchmark] Intro text: ${JSON.stringify(report.intro.combinedText || '(none)')}`,
        `[model-benchmark] Avg first response: ${report.summary.avgFirstResponseMs ?? 'NA'} ms`,
        `[model-benchmark] Email mentions: ${report.emailCapture.mentionCount} (first @ ${report.emailCapture.firstMentionMs ?? 'NA'} ms)`,
        `[model-benchmark] Interruption success: ${report.interruption.success}`,
        ...(report.telephonyBehaviors
            ? [
                `[model-benchmark] Telephony interrupt responsive: ${report.telephonyBehaviors.interrupt.responsive} (clear ${report.telephonyBehaviors.interrupt.clearLatencyMs ?? 'NA'}ms)`,
                `[model-benchmark] Telephony rapid succession cut-off: ${report.telephonyBehaviors.rapidSuccession.cutOffAndPivotSuspected} (stacked=${report.telephonyBehaviors.rapidSuccession.stackedDualResponseSuspected})`,
                `[model-benchmark] Telephony email first phase: ${report.telephonyBehaviors.emailTiming.firstEmailMentionPhase ?? 'NA'}`,
            ]
            : []),
        `[model-benchmark] Compare 2.5 vs 3.1: run twice with ASKABLE_LIVE_API_VOICE_MODEL_ID set on the server, then diff the JSON files.`,
    ].join('\n');
}
