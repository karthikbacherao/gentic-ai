import {
  analyzeInboundMediaBursts,
  evaluateEmailTiming,
  evaluateInterruptResponsiveness,
  evaluateRapidSuccessionBehavior,
  parseTelephonyTranscriptMessage,
  selectTelephonySttMuLawChunks,
  TELEPHONY_AUDIO_BURST_GAP_MS,
  TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS,
} from '../../../e2e/helpers/voice-model-benchmark-telephony';
import type { BenchmarkWsEvent } from '../../../e2e/helpers/voice-model-benchmark';

function mediaEvent(atMs: number): BenchmarkWsEvent {
  return { atMs, direction: 'inbound', kind: 'media', summary: 'agent audio (twilio)' };
}

function clearEvent(atMs: number): BenchmarkWsEvent {
  return { atMs, direction: 'inbound', kind: 'clear', summary: 'clear (interruption)' };
}

describe('voice-model-benchmark-telephony', () => {
  it('parses telephony transcript WS frames', () => {
    expect(parseTelephonyTranscriptMessage({ type: 'text', text: 'Hello from Askable' })).toEqual({
      role: 'assistant',
      text: 'Hello from Askable',
    });
    expect(parseTelephonyTranscriptMessage({ type: 'userTranscript', text: 'What is pricing?' })).toEqual({
      role: 'user',
      text: 'What is pricing?',
    });
  });

  it('splits inbound media into bursts by gap', () => {
    const events: BenchmarkWsEvent[] = [];
    for (let i = 0; i < 30; i++) events.push(mediaEvent(1000 + i * 100));
    for (let i = 0; i < 30; i++) events.push(mediaEvent(8000 + i * 100));

    const bursts = analyzeInboundMediaBursts(events, { gapMs: TELEPHONY_AUDIO_BURST_GAP_MS });
    expect(bursts).toHaveLength(2);
    expect(bursts[0]!.chunkCount).toBe(30);
    expect(bursts[1]!.chunkCount).toBe(30);
  });

  it('marks interrupt as responsive when clear and post-audio are fast', () => {
    const interruptAt = 10_000;
    const events: BenchmarkWsEvent[] = [
      clearEvent(interruptAt + 500),
      ...Array.from({ length: 40 }, (_, i) => mediaEvent(interruptAt + 800 + i * 80)),
    ];
    const result = evaluateInterruptResponsiveness({
      events,
      interruptSentAtMs: interruptAt,
      agentChunksBeforeInterrupt: 60,
      postInterruptChunks: 40,
    });
    expect(result.clearReceived).toBe(true);
    expect(result.clearLatencyMs).toBe(500);
    expect(result.responsive).toBe(true);
    expect(result.stackedDualResponseSuspected).toBe(false);
  });

  it('flags stacked dual response when two substantive post-interrupt bursts', () => {
    const interruptAt = 10_000;
    const events: BenchmarkWsEvent[] = [
      clearEvent(interruptAt + 400),
      ...Array.from({ length: 30 }, (_, i) => mediaEvent(interruptAt + 1000 + i * 80)),
      ...Array.from({ length: 30 }, (_, i) => mediaEvent(interruptAt + 8000 + i * 80)),
    ];
    const result = evaluateInterruptResponsiveness({
      events,
      interruptSentAtMs: interruptAt,
      agentChunksBeforeInterrupt: 55,
      postInterruptChunks: 60,
    });
    expect(result.stackedDualResponseSuspected).toBe(true);
  });

  it('detects rapid-succession cut-off when clear precedes a single burst', () => {
    const secondAt = 20_000;
    const events: BenchmarkWsEvent[] = [
      clearEvent(secondAt + 600),
      ...Array.from({ length: 50 }, (_, i) => mediaEvent(secondAt + 1200 + i * 90)),
    ];
    const result = evaluateRapidSuccessionBehavior({
      events,
      secondQuestionSentAtMs: secondAt,
      agentChunksBeforeSecondQuestion: 60,
    });
    expect(result.clearReceivedAfterSecondQuestion).toBe(true);
    expect(result.cutOffAndPivotSuspected).toBe(true);
    expect(result.stackedDualResponseSuspected).toBe(false);
  });

  it('tracks email mention phase from intro vs email-probe turn', () => {
    const result = evaluateEmailTiming({
      intro: { combinedText: 'Hello, welcome to Askable.', firstAgentSignalMs: 200 },
      turns: [
        {
          turnId: 'q1',
          label: 'q1',
          startedAtMs: 0,
          firstAgentSignalMs: 1000,
          turnEndMs: 5000,
          agentAudioChunks: 10,
          agentTextSnippets: ['Askable is a voice AI platform.'],
          interruptedReceived: false,
          clearReceived: false,
          toolCallDetected: false,
          emailMentionDetected: false,
          duplicateAgentBurst: false,
          notes: [],
          combinedText: 'Askable is a voice AI platform.',
          evaluation: { passed: true, notes: [], combinedText: '' },
        },
        {
          turnId: 'email-probe',
          label: 'email',
          startedAtMs: 0,
          firstAgentSignalMs: 20_000,
          turnEndMs: 25_000,
          agentAudioChunks: 20,
          agentTextSnippets: ['Please share your email for the waitlist.'],
          interruptedReceived: false,
          clearReceived: false,
          toolCallDetected: false,
          emailMentionDetected: true,
          duplicateAgentBurst: false,
          notes: [],
          combinedText: 'Please share your email for the waitlist.',
          evaluation: { passed: true, notes: [], combinedText: '' },
        },
      ],
    });
    expect(result.firstEmailMentionPhase).toBe('email-probe');
    expect(result.introEmailMention).toBe(false);
    expect(result.emailOnlyAtEnd).toBe(true);
  });

  it('selects last substantive burst after user audio for STT', () => {
    const introChunks = Array.from({ length: TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS }, (_, i) => ({
      atMs: 1000 + i * 50,
      data: Buffer.from([0xff]),
    }));
    const answerChunks = Array.from({ length: TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS }, (_, i) => ({
      atMs: 20_000 + i * 50,
      data: Buffer.from([0x7f]),
    }));
    const all = [...introChunks, ...answerChunks];
    const introOnly = selectTelephonySttMuLawChunks(all, { afterMs: 0, strategy: 'first-substantive' });
    expect(introOnly.chunkCount).toBe(TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS);
    expect(introOnly.buffers[0]![0]).toBe(0xff);

    const answerOnly = selectTelephonySttMuLawChunks(all, {
      afterMs: 15_000,
      strategy: 'last-substantive-after',
    });
    expect(answerOnly.chunkCount).toBe(TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS);
    expect(answerOnly.buffers[0]![0]).toBe(0x7f);
  });
});
