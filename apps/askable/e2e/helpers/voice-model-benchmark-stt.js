"use strict";
/**
 * Optional post-turn STT for voice benchmarks when Gemini transcripts are unavailable
 * (e.g. telephony WS media-only). Uses Google Cloud Speech-to-Text REST API with the
 * same API key env vars as benchmark TTS.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBenchmarkSttApiKey = getBenchmarkSttApiKey;
exports.isBenchmarkSttEnabled = isBenchmarkSttEnabled;
exports.decodeMuLawByte = decodeMuLawByte;
exports.decodeMuLawBuffer = decodeMuLawBuffer;
exports.concatAudioChunks = concatAudioChunks;
exports.parseGoogleSpeechRecognizeResponse = parseGoogleSpeechRecognizeResponse;
exports.transcribeAudioBuffer = transcribeAudioBuffer;
exports.transcribeTelephonyMuLawChunks = transcribeTelephonyMuLawChunks;
exports.transcribeWebsitePcm16Chunks = transcribeWebsitePcm16Chunks;
exports.formatSttLog = formatSttLog;
exports.enrichAgentTextWithStt = enrichAgentTextWithStt;
const dotenv_1 = require("dotenv");
function loadBenchmarkEnv() {
    const nodeEnv = process.env.NODE_ENV || 'development';
    (0, dotenv_1.config)({ path: '.env', quiet: true });
    (0, dotenv_1.config)({ path: '.env.local', quiet: true });
    (0, dotenv_1.config)({ path: `.env.${nodeEnv}`, quiet: true });
    (0, dotenv_1.config)({ path: `.env.${nodeEnv}.local`, quiet: true });
}
function getBenchmarkSttApiKey() {
    loadBenchmarkEnv();
    return (process.env.GOOGLE_CLOUD_SPEECH_API_KEY?.trim() ||
        process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim() ||
        process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
        null);
}
function isBenchmarkSttEnabled() {
    if (process.env.ASKABLE_BENCHMARK_STT === '0')
        return false;
    return getBenchmarkSttApiKey() != null;
}
function decodeMuLawByte(uByte) {
    const inverted = (~uByte) & 0xff;
    const sign = inverted & 0x80 ? -1 : 1;
    const exponent = (inverted >> 4) & 0x07;
    const mantissa = inverted & 0x0f;
    let sample = ((mantissa << 3) + 0x84) << exponent;
    sample -= 0x84;
    return sign * sample;
}
function decodeMuLawBuffer(muLaw) {
    const pcm = Buffer.allocUnsafe(muLaw.length * 2);
    for (let i = 0; i < muLaw.length; i++) {
        pcm.writeInt16LE(decodeMuLawByte(muLaw[i]), i * 2);
    }
    return pcm;
}
function concatAudioChunks(chunks) {
    if (chunks.length === 0)
        return Buffer.alloc(0);
    return Buffer.concat(chunks);
}
function parseGoogleSpeechRecognizeResponse(body) {
    const results = body
        ?.results;
    if (!results?.length)
        return null;
    const parts = [];
    const confidences = [];
    for (const result of results) {
        const alt = result.alternatives?.[0];
        const transcript = alt?.transcript?.trim();
        if (transcript) {
            parts.push(transcript);
            if (typeof alt?.confidence === 'number')
                confidences.push(alt.confidence);
        }
    }
    if (parts.length === 0)
        return null;
    return {
        transcript: parts.join(' ').trim(),
        confidence: confidences.length > 0
            ? Math.round((confidences.reduce((a, b) => a + b, 0) / confidences.length) * 1000) / 1000
            : null,
        provider: 'google-cloud-speech',
    };
}
async function transcribeAudioBuffer(input) {
    const apiKey = getBenchmarkSttApiKey();
    if (!apiKey)
        return null;
    if (input.audio.length === 0)
        return null;
    const minBytes = input.encoding === 'MULAW' ? 800 : 1600; // ~100ms @ 8k
    if (input.audio.length < minBytes)
        return null;
    const config = {
        encoding: input.encoding,
        sampleRateHertz: input.sampleRateHertz,
        languageCode: input.languageCode ?? 'en-US',
        enableAutomaticPunctuation: true,
    };
    if (input.encoding === 'MULAW' && input.sampleRateHertz === 8000) {
        config.model = 'phone_call';
    }
    const response = await fetch(`https://speech.googleapis.com/v1/speech:recognize?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            config,
            audio: { content: input.audio.toString('base64') },
        }),
    });
    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Speech API ${response.status}: ${body.slice(0, 300)}`);
    }
    return parseGoogleSpeechRecognizeResponse(await response.json());
}
async function transcribeTelephonyMuLawChunks(chunks) {
    const mulaw = concatAudioChunks(chunks);
    return transcribeAudioBuffer({
        audio: mulaw,
        encoding: 'MULAW',
        sampleRateHertz: 8000,
    });
}
async function transcribeWebsitePcm16Chunks(chunks, sampleRateHertz = 16_000) {
    const pcm = concatAudioChunks(chunks);
    return transcribeAudioBuffer({
        audio: pcm,
        encoding: 'LINEAR16',
        sampleRateHertz,
    });
}
function formatSttLog(phase, result, windowNote) {
    const conf = result.confidence != null ? ` confidence=${result.confidence}` : '';
    const window = windowNote ? ` (${windowNote})` : '';
    return `[model-benchmark] ${phase} STT transcript${conf}${window}: ${JSON.stringify(result.transcript)}`;
}
/** Fill agent text from STT when the WS path had audio-only agent responses. */
async function enrichAgentTextWithStt(input) {
    const existing = input.agentTextSnippets.map((s) => s.trim()).filter(Boolean);
    if (existing.length > 0) {
        return { snippets: existing, sttNote: null, logLine: null };
    }
    if (!isBenchmarkSttEnabled()) {
        return {
            snippets: [],
            sttNote: input.agentAudioChunkCount > 0 ? 'STT skipped (no API key or ASKABLE_BENCHMARK_STT=0)' : null,
            logLine: null,
        };
    }
    if (input.agentAudioChunkCount === 0) {
        return { snippets: [], sttNote: null, logLine: null };
    }
    try {
        let result = null;
        if (input.telephonyMuLawChunks && input.telephonyMuLawChunks.length > 0) {
            result = await transcribeTelephonyMuLawChunks(input.telephonyMuLawChunks);
        }
        else if (input.websitePcm16Chunks && input.websitePcm16Chunks.length > 0) {
            result = await transcribeWebsitePcm16Chunks(input.websitePcm16Chunks, input.websiteSampleRateHertz ?? 16_000);
        }
        if (!result?.transcript) {
            return {
                snippets: [],
                sttNote: 'STT returned no transcript',
                logLine: null,
            };
        }
        return {
            snippets: [result.transcript],
            sttNote: `STT (${result.provider})${input.sttWindowNote ? ` — ${input.sttWindowNote}` : ''}`,
            logLine: formatSttLog(input.phase, result, input.sttWindowNote ?? undefined),
        };
    }
    catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return { snippets: [], sttNote: `STT error: ${msg}`, logLine: null };
    }
}
