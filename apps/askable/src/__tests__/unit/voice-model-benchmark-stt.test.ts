import {
  concatAudioChunks,
  decodeMuLawBuffer,
  enrichAgentTextWithStt,
  parseGoogleSpeechRecognizeResponse,
} from '../../../e2e/helpers/voice-model-benchmark-stt';

describe('voice-model-benchmark-stt', () => {
  it('parses Google Speech recognize JSON', () => {
    const result = parseGoogleSpeechRecognizeResponse({
      results: [
        {
          alternatives: [{ transcript: 'Hello from Askable.', confidence: 0.91 }],
        },
      ],
    });
    expect(result?.transcript).toBe('Hello from Askable.');
    expect(result?.confidence).toBe(0.91);
  });

  it('decodes mulaw to pcm16', () => {
    const muLaw = Buffer.from([0xff, 0x7f]);
    const pcm = decodeMuLawBuffer(muLaw);
    expect(pcm.length).toBe(4);
  });

  it('concatenates audio chunks', () => {
    expect(concatAudioChunks([Buffer.from([1, 2]), Buffer.from([3])]).toString('hex')).toBe('010203');
  });

  it('skips STT when snippets already exist', async () => {
    const result = await enrichAgentTextWithStt({
      phase: 'q1',
      agentTextSnippets: ['Already transcribed'],
      agentAudioChunkCount: 10,
      telephonyMuLawChunks: [Buffer.alloc(1000)],
    });
    expect(result.snippets).toEqual(['Already transcribed']);
    expect(result.sttNote).toBeNull();
  });
});
