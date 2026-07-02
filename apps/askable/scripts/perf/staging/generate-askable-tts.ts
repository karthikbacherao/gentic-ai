import fs from 'fs/promises';
import path from 'path';
import { config as dotenvConfig } from 'dotenv';

const QUESTIONS = [
  'What is Askable and what does it do?',
  'How does Askable help me add voice AI to my website?',
  'What industries is Askable best suited for?',
  'Can you explain how Askable handles customer data and privacy?',
  'How quickly can I get an Askable voice agent live on my site?',
];

/** Short barge-in clip for telephony/website interrupt benchmarks. */
export const INTERRUPT_QUESTION =
  'Actually, stop — can you just tell me about pricing instead?';

function getApiKey(): string | null {
  return (
    process.env.GOOGLE_CLOUD_TTS_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    null
  );
}

function loadAskableEnv(): void {
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenvConfig({ path: '.env', quiet: true });
  dotenvConfig({ path: '.env.local', quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}`, quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}.local`, quiet: true });
}

function buildWavFromPcm16(pcmBytes: Buffer, sampleRate = 16000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmBytes.length;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  pcmBytes.copy(buffer, 44);

  return buffer;
}

async function synthesizeLinear16(text: string, apiKey: string): Promise<string> {
  const response = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: {
          languageCode: 'en-US',
          name: 'en-US-Neural2-D',
          ssmlGender: 'MALE',
        },
        audioConfig: {
          audioEncoding: 'LINEAR16',
          sampleRateHertz: 16000,
          speakingRate: 1.0,
          pitch: 0,
          volumeGainDb: 0,
        },
      }),
    }
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`TTS API ${response.status}: ${body.slice(0, 300)}`);
  }
  const data = (await response.json()) as { audioContent?: string };
  if (!data.audioContent) {
    throw new Error('TTS API did not return audioContent.');
  }
  return data.audioContent;
}

async function main(): Promise<void> {
  loadAskableEnv();
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      'Missing GOOGLE_CLOUD_TTS_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY).'
    );
  }

  const outDir = path.resolve(process.cwd(), 'scripts/perf/audio/askable-questions');
  await fs.mkdir(outDir, { recursive: true });

  const manifest: Array<{
    turn: number;
    question: string;
    linear16File: string;
    wavFile: string;
    bytes: number;
  }> = [];

  for (let i = 0; i < QUESTIONS.length; i++) {
    const turn = i + 1;
    const question = QUESTIONS[i];
    process.stdout.write(`[perf-tts] generating turn ${turn}/${QUESTIONS.length}\n`);
    const audioBase64 = await synthesizeLinear16(question, apiKey);
    const pcmBytes = Buffer.from(audioBase64, 'base64');
    const wavBytes = buildWavFromPcm16(pcmBytes, 16000);

    const linear16File = `askable-turn-${turn}.linear16.b64`;
    const wavFile = `askable-turn-${turn}.wav`;

    await fs.writeFile(path.join(outDir, linear16File), audioBase64, 'utf8');
    await fs.writeFile(path.join(outDir, wavFile), wavBytes);

    manifest.push({
      turn,
      question,
      linear16File,
      wavFile,
      bytes: pcmBytes.length,
    });
  }

  process.stdout.write('[perf-tts] generating interrupt pivot clip\n');
  const interruptBase64 = await synthesizeLinear16(INTERRUPT_QUESTION, apiKey);
  const interruptPcm = Buffer.from(interruptBase64, 'base64');
  await fs.writeFile(path.join(outDir, 'askable-interrupt.linear16.b64'), interruptBase64, 'utf8');
  await fs.writeFile(
    path.join(outDir, 'askable-interrupt.wav'),
    buildWavFromPcm16(interruptPcm, 16000),
  );

  await fs.writeFile(
    path.join(outDir, 'manifest.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sampleRateHertz: 16000,
        encoding: 'LINEAR16',
        turns: manifest,
      },
      null,
      2
    )
  );

  process.stdout.write(`[perf-tts] wrote files to ${outDir}\n`);
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

