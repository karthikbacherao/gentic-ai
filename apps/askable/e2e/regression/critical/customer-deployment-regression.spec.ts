/**
 * E2E Customer Deployment Regression Test
 * 
 * Test ID: REG-CUST-001
 * 
 * This test validates Askable widget functionality across multiple customer deployments:
 * 1. Loads customer deployment configurations
 * 2. For each customer, opens their website
 * 3. Validates the Askable widget loads correctly
 * 4. Connects to the widget
 * 5. Uses AI to generate 3 relevant questions based on website description
 * 6. Sends questions via TTS audio and verifies agent responses
 * 7. Uses AI to validate response relevance
 * 8. Summarizes the conversation
 * 
 * This test ensures the widget works correctly across different customer deployments.
 */

import { test, expect, type Page } from '@playwright/test';
import {
  clickFloatingWidgetMic,
  resolveAskableTestWebSocketUrl,
  startVoiceInteraction,
  waitForFloatingWidgetVoiceReady,
} from '../../helpers/askable-homepage-voice';
import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  CustomerDeployment,
  getCustomerDeployments,
} from './customer-deployments.config';

// Load environment variables from .env files
const envPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(process.cwd(), '../../../.env'),
  path.resolve(process.cwd(), '../../../../.env'),
];

let loadedAny = false;
for (const basePath of envPaths) {
  // Try .env.development first (higher priority)
  const devEnvPath = path.resolve(basePath, '.env.development');
  try {
    const result = dotenv.config({ path: devEnvPath });
    if (!result.error && result.parsed && Object.keys(result.parsed).length > 0) {
      console.log(`[Test] ✅ Loaded .env.development from: ${devEnvPath}`);
      loadedAny = true;
    }
  } catch {
    // Continue
  }
  
  // Then try .env (will override .env.development if both exist)
  const envPath = path.resolve(basePath, '.env');
  try {
    const result = dotenv.config({ path: envPath });
    if (!result.error && result.parsed && Object.keys(result.parsed).length > 0) {
      console.log(`[Test] ✅ Loaded .env from: ${envPath}`);
      loadedAny = true;
    }
  } catch {
    // Continue
  }
}

// Also load from process.cwd() as fallback if nothing was loaded
if (!loadedAny) {
  // Try .env.development first
  try {
    const result = dotenv.config({ path: '.env.development' });
    if (result.parsed && Object.keys(result.parsed).length > 0) {
      console.log('[Test] ✅ Loaded .env.development from current directory');
      loadedAny = true;
    }
  } catch {
    // Continue
  }
  
  // Then try .env
  const result = dotenv.config();
  if (result.parsed && Object.keys(result.parsed).length > 0) {
    console.log('[Test] ✅ Loaded .env from current directory');
    loadedAny = true;
  }
  
  if (!loadedAny) {
    console.log('[Test] ⚠️  No .env or .env.development file found, using system environment variables');
  }
}

// Environment-aware timeouts
const IS_DEV_ENV =
  (typeof process !== 'undefined' &&
    typeof process.env !== 'undefined' &&
    process.env.NODE_ENV === 'development') ||
  process.env.ASKABLE_ENV === 'development';

const INTRO_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 60000;
const AGENT_START_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 45000;
const AGENT_FINISH_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 60000;

function isClickToSpeakStatus(status: string | null | undefined): boolean {
  if (!status) return false;
  const lower = status.toLowerCase();
  return (
    lower.includes('click to speak') ||
    lower.includes('click to start') ||
    lower.includes('tap to talk')
  );
}

function markRecordingUnsupportedSkip(deployment: CustomerDeployment): boolean {
  return deployment.skipIfRecordingUnsupported === true;
}

function isListeningStatus(statusText: string | null | undefined): boolean {
  if (!statusText) return false;
  const lower = statusText.toLowerCase();
  return lower.includes('listening');
}

function isAgentSpeakingStatus(statusText: string | null | undefined): boolean {
  if (!statusText) return false;
  const lower = statusText.toLowerCase();
  return lower.includes('agent speaking') || (lower.includes('speaking') && !lower.includes('thinking'));
}

/** Gemini thinking/reasoning leaked via modelTurn.parts — not a spoken answer. */
function isLikelyThinkingMonologue(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  const markdownHeaders = (t.match(/\*\*[^*]+\*\*/g) ?? []).length;
  if (markdownHeaders >= 2) return true;
  if (/^\*\*[^*]+\*\*/m.test(t) && t.length > 200) return true;
  if (
    /\bI've been instructed\b|\bI'm finalizing\b|\bI'm crafting\b|\bMy priorities\b|\bInitiating Introductions\b/i.test(
      t,
    )
  ) {
    return true;
  }
  return false;
}

/** Strip thinking blocks; return spoken prose suitable for Q/A validation. */
function extractSpokenResponseText(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!isLikelyThinkingMonologue(trimmed)) return trimmed;

  const withoutHeaders = trimmed
    .replace(/\*\*[^*]+\*\*\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (withoutHeaders.length >= 20 && !isLikelyThinkingMonologue(withoutHeaders)) {
    return withoutHeaders;
  }

  const paragraphs = trimmed
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  for (let i = paragraphs.length - 1; i >= 0; i--) {
    const p = paragraphs[i]!.replace(/\*\*[^*]+\*\*\s*/g, '').trim();
    if (p.length >= 15 && !/^\*\*/.test(paragraphs[i]!)) return p;
  }
  return null;
}

function assignQuestionResponse(
  responses: QuestionResponse[],
  questions: string[],
  index: number,
  rawText: string,
  responseAudio: boolean,
): boolean {
  const spoken = extractSpokenResponseText(rawText);
  if (!spoken) {
    console.log(`[Test] Skipped non-speech/thinking text for Q${index + 1}`);
    return false;
  }
  const existing = responses[index];
  if (existing?.responseText) {
    const keepExisting = extractSpokenResponseText(existing.responseText);
    if (keepExisting && !isLikelyThinkingMonologue(existing.responseText)) return false;
  }
  responses[index] = {
    question: questions[index] ?? `Question ${index + 1}`,
    responseText: spoken,
    responseAudio,
    timestamp: Date.now(),
    relevant: false,
  };
  console.log(`[Test] 📝 Captured response for Q${index + 1}: ${spoken}`);
  return true;
}

async function readFloatingWidgetStatus(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const host = document.querySelector('#askable-ws-widget-host');
    if (!host?.shadowRoot) return null;
    return host.shadowRoot.querySelector('.askable-status')?.textContent?.trim() ?? null;
  });
}

interface QuestionResponse {
  question: string;
  responseText: string | null;
  responseAudio: boolean;
  timestamp: number;
  relevant: boolean;
  relevanceScore?: number;
  relevanceReason?: string;
}

interface ConversationSummary {
  customerName: string;
  url: string;
  questionsAsked: number;
  responsesReceived: number;
  averageRelevanceScore: number;
  summary: string;
  passed: boolean;
}

// Intro complete when mic is open for user speech — Thinking alone is not enough (v0.3.0).
function isListeningOrWaiting(statusText: string | null): boolean {
  return isListeningStatus(statusText);
}

/**
 * Generate TTS audio using Google Cloud Text-to-Speech API
 * Returns base64-encoded PCM16 audio data (16kHz, 16-bit, mono)
 * Falls back to formant synthesis if API is unavailable
 */
async function generateTTSAudio(page: any, text: string): Promise<string | null> {
  try {
    const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    
    if (!apiKey) {
      return null;
    }
    
    console.log('   🎙️  Generating TTS audio using Google Cloud TTS API...');
    
    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: { text: text },
          voice: {
            languageCode: 'en-US',
            name: 'en-US-Neural2-D',
            ssmlGender: 'MALE', // Use 'MALE' for Neural2-D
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
      const errorText = await response.text();
      console.log(`   ⚠️  TTS API error: ${response.status} - ${errorText.substring(0, 200)}`);
      return null;
    }
    
    const data = await response.json();
    
    if (!data.audioContent) {
      console.log('   ⚠️  TTS API response missing audioContent');
      return null;
    }
    
    const audioBase64 = data.audioContent;
    console.log(`   ✅ TTS audio generated (${Math.round(audioBase64.length * 3 / 4)} bytes)`);
    return audioBase64;
  } catch (error: any) {
    console.log(`   ⚠️  TTS API call failed: ${error.message}`);
    return null;
  }
}

/**
 * Generate speech-like audio using formant synthesis (fallback)
 */
function generateSpeechLikeAudio(text: string, sampleRate: number = 16000): string {
  const words = text.split(/\s+/).length;
  const estimatedDuration = Math.max(1000, (words / 2.5) * 1000);
  const samples = Math.floor((estimatedDuration / 1000) * sampleRate);
  
  const pcm16 = new Int16Array(samples);
  
  const formants = [
    { f1: 730, f2: 1090, f3: 2440, name: 'a' },
    { f1: 270, f2: 2290, f3: 3010, name: 'i' },
    { f1: 300, f2: 870, f3: 2240, name: 'e' },
    { f1: 640, f2: 1190, f3: 2390, name: 'o' },
    { f1: 370, f2: 950, f3: 2670, name: 'u' },
    { f1: 500, f2: 1500, f3: 2500, name: 'schwa' },
  ];
  
  let lastFormantIndex = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const progress = i / samples;
    
    const charIndex = Math.floor(progress * text.length);
    const char = text[charIndex]?.toLowerCase() || ' ';
    
    let formantIndex = lastFormantIndex;
    if (/[aeiou]/.test(char)) {
      formantIndex = Math.abs(char.charCodeAt(0)) % formants.length;
    } else if (/[a-z]/.test(char)) {
      formantIndex = (lastFormantIndex + 1) % formants.length;
    }
    lastFormantIndex = formantIndex;
    
    const formant = formants[formantIndex];
    
    const f1Freq = formant.f1 + Math.sin(t * 2) * 20;
    const f2Freq = formant.f2 + Math.sin(t * 3) * 30;
    const f3Freq = formant.f3 + Math.sin(t * 1.5) * 40;
    
    const f1Wave = Math.sin(2 * Math.PI * f1Freq * t);
    const f2Wave = Math.sin(2 * Math.PI * f2Freq * t);
    const f3Wave = Math.sin(2 * Math.PI * f3Freq * t);
    
    const value = (f1Wave * 0.5 + f2Wave * 0.3 + f3Wave * 0.15);
    
    const pitch = 120 + Math.sin(t * 0.5) * 20;
    const pitchWave = Math.sin(2 * Math.PI * pitch * t) * 0.1;
    
    const wordIndex = Math.floor(progress * words);
    const wordProgress = (progress * words) % 1;
    let envelope = 1.0;
    
    if (wordProgress < 0.1) {
      envelope = wordProgress / 0.1;
    } else if (wordProgress > 0.8) {
      envelope = (1 - wordProgress) / 0.2;
    }
    
    const overallAmplitude = 0.5 * envelope;
    const noise = (Math.random() - 0.5) * 0.05;
    
    const finalValue = (value + pitchWave) * overallAmplitude + noise;
    
    pcm16[i] = Math.max(-32768, Math.min(32767, Math.floor(finalValue * 16000)));
  }
  
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Send audio question via the widget's WebSocket connection
 */
async function sendAudioQuestion(page: any, wsUrl: string, question: string): Promise<void> {
  console.log(`   🎤 Generating TTS audio for question: "${question}"`);
  
  if (!wsUrl) {
    console.warn('[Test] WebSocket URL not available, cannot send audio');
    return;
  }
  
  // Try to generate TTS audio first
  let ttsAudio: string | null = null;
  try {
    ttsAudio = await generateTTSAudio(page, question);
    if (ttsAudio) {
      console.log(`   ✅ TTS audio generated`);
    }
  } catch (error) {
    console.log(`   ⚠️  TTS generation failed, using formant synthesis: ${error}`);
  }
  
  // If TTS failed, use formant synthesis
  if (!ttsAudio) {
    ttsAudio = generateSpeechLikeAudio(question);
    console.log(`   📢 Using formant synthesis audio`);
  }
  
  // Send audio via page.evaluate
  await page.evaluate(async ({ url, audioData }: { url: string; audioData: string }) => {
    let ws: WebSocket | null = (window as any).__askableTestWSInstance;
    let wsSource = '__askableTestWSInstance';
    
    const allInstances = (window as any).__askableTestWSInstances || [];
    
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      for (const inst of allInstances) {
        if (inst.url.includes(url.split('?')[0]) && inst.instance?.readyState === WebSocket.OPEN) {
          ws = inst.instance;
          wsSource = `matching instance`;
          break;
        }
      }
    }
    
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.warn('[Test] WebSocket not available or not open');
      return;
    }
    
    const sampleRate = 16000;
    const chunkSize = 4096;
    
    const binaryString = atob(audioData);
    const audioBytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      audioBytes[i] = binaryString.charCodeAt(i);
    }
    
    const pcm16 = new Int16Array(audioBytes.buffer);
    const totalSamples = pcm16.length;
    const numChunks = Math.ceil(totalSamples / chunkSize);
    
    for (let chunkIdx = 0; chunkIdx < numChunks; chunkIdx++) {
      const startSample = chunkIdx * chunkSize;
      const endSample = Math.min(startSample + chunkSize, totalSamples);
      const chunkSamples = endSample - startSample;
      
      const chunk = pcm16.slice(startSample, endSample);
      
      const bytes = new Uint8Array(chunk.buffer);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      
      try {
        ws.send(JSON.stringify({
          type: 'audio',
          audio: base64,
        }));
      } catch (error) {
        console.error('[Test] Error sending audio chunk:', error);
        return;
      }
      
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    try {
      ws.send(JSON.stringify({
        type: 'audioStreamEnd',
      }));
    } catch (error) {
      console.error('[Test] Error sending audioStreamEnd:', error);
    }
  }, { url: wsUrl, audioData: ttsAudio });
}

const DEFAULT_QUESTIONS = [
  'What services do you offer?',
  'How can I get started?',
  'Tell me more about your company',
];

/**
 * Build the prompt sent to Gemini for generating questions.
 * Kept in a separate function so the prompt can be tuned in one place.
 */
function buildQuestionGenerationPrompt(websiteDescription: string, numQuestions: number): string {
  return `You are a test question generator. Generate exactly ${numQuestions} short, relevant questions that a customer would ask about this website.

Website description:
${websiteDescription}

Rules:
- Output exactly ${numQuestions} questions.
- Keep each question under 12 words so the full response is brief.
- Return only a valid JSON array of strings. No markdown, no code fences, no explanation.
- Example: ["What do you offer?", "How do I get started?", "Who is this for?"]`;
}

/**
 * Parse Gemini's text response into a string array. Uses response as-is; no truncation or partial extraction.
 */
function parseQuestionsFromGeminiResponse(responseText: string, numQuestions: number): string[] {
  const trimmed = responseText.trim();
  if (!trimmed) return [];

  // If wrapped in markdown code block, unwrap once
  let jsonText = trimmed;
  const codeBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlock) jsonText = codeBlock[1].trim();

  try {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((q) => typeof q === 'string' && q.trim().length > 0).map((q) => String(q).trim());
  } catch {
    return [];
  }
}

/**
 * Generate relevant questions using Gemini. Uses the model output as-is; prompts for short questions to avoid truncation.
 */
async function generateRelevantQuestions(websiteDescription: string, numQuestions: number = 3): Promise<string[]> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('   ⚠️  No Gemini API key found, using default questions');
    console.log('   💡 Set GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY environment variable');
    return DEFAULT_QUESTIONS.slice(0, numQuestions);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  console.log(`   🤖 Generating ${numQuestions} relevant questions using Gemini/${model}...`);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildQuestionGenerationPrompt(websiteDescription, numQuestions) }] }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 1024,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`   ⚠️  Gemini API error: ${response.status} - ${errorText.substring(0, 200)}`);
      return DEFAULT_QUESTIONS.slice(0, numQuestions);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    if (!text) {
      console.log('   ⚠️  Gemini response missing text');
      return DEFAULT_QUESTIONS.slice(0, numQuestions);
    }

    const questions = parseQuestionsFromGeminiResponse(text, numQuestions);

    if (questions.length === 0) {
      console.log('   ⚠️  Could not parse questions from response, using defaults');
      return DEFAULT_QUESTIONS.slice(0, numQuestions);
    }

    console.log(`   ✅ Generated ${questions.length} questions`);
    return questions.slice(0, numQuestions);
  } catch (error: any) {
    console.log(`   ⚠️  Gemini question generation failed: ${error.message}`);
    return DEFAULT_QUESTIONS.slice(0, numQuestions);
  }
}

/**
 * Validate response relevance using Gemini AI
 */
async function validateResponseRelevance(
  question: string,
  response: string,
  websiteDescription: string
): Promise<{ relevant: boolean; score: number; reason: string }> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  
  if (!apiKey || !response || response.trim().length === 0) {
    return {
      relevant: false,
      score: 0,
      reason: 'No response or API key available',
    };
  }
  
  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    
    const prompt = `Evaluate if this agent response is relevant to the question asked.

Website Context: "${websiteDescription}"

Question: "${question}"

Agent Response: "${response.substring(0, 500)}"

Reply in plain text. Say whether the response is relevant (yes or no), give a relevance score from 0 to 100, and a brief reason.`;

    const response_api = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 256,
          },
        }),
      }
    );

    if (!response_api.ok) {
      return {
        relevant: response.trim().length > 20,
        score: 50,
        reason: 'Gemini validation failed, using basic heuristic',
      };
    }

    const data = await response_api.json();
    const resultText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();

    if (!resultText) {
      return {
        relevant: response.trim().length > 20,
        score: 50,
        reason: 'Gemini response missing text, using basic heuristic',
      };
    }

    // Use raw text; grep for relevance score and pass (no JSON parsing)
    const lower = resultText.toLowerCase();
    // Extract score: look for "score: 85", "85/100", "relevance: 80", or any number 0-100
    let score = 50;
    const scoreMatch = resultText.match(/\b(?:score|relevance)[\s:]*(\d{1,3})\s*(?:\/100)?/i) ||
      resultText.match(/\b(\d{1,3})\s*\/\s*100\b/) ||
      resultText.match(/\b(\d{1,3})\s*(?:out of|\/)\s*100\b/i) ||
      resultText.match(/\b(\d{1,3})\b/);
    if (scoreMatch) {
      const n = parseInt(scoreMatch[1], 10);
      if (!Number.isNaN(n)) score = Math.min(100, Math.max(0, n));
    }
    // Pass/relevant: look for yes, relevant, appropriate; fail on no, not relevant, irrelevant
    const suggestsRelevant = /\b(yes|relevant|appropriate|pass|addresses the question)\b/.test(lower);
    const suggestsNotRelevant = /\b(no|not relevant|irrelevant|does not address)\b/.test(lower);
    const relevant = suggestsNotRelevant ? false : (suggestsRelevant || score >= 50);
    const reason = resultText.length > 200 ? resultText.slice(0, 200) + '...' : resultText;

    return {
      relevant,
      score,
      reason,
    };
  } catch (error: any) {
    return {
      relevant: response.trim().length > 20,
      score: 50,
      reason: `Validation error: ${error.message}`,
    };
  }
}

/**
 * Generate conversation summary using Gemini AI
 */
async function generateConversationSummary(
  customerName: string,
  websiteDescription: string,
  questions: string[],
  responses: QuestionResponse[]
): Promise<string> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    return `Conversation with ${customerName}: ${responses.length} responses received for ${questions.length} questions.`;
  }
  
  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    
    const conversationText = questions.map((q, i) => {
      const resp = responses[i];
      if (!resp) {
        return `Q: ${q}\nA: (no response captured)`;
      }
      return `Q: ${q}\nA: ${resp.responseText || '(audio only)'}`;
    }).join('\n\n');
    
    const prompt = `Summarize this customer support conversation:

Website: ${customerName}
Context: ${websiteDescription}

Conversation:
${conversationText}

Provide a brief summary (2-3 sentences) of the conversation and whether the agent provided helpful responses.`;

    const response_api = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 200,
          },
        }),
      }
    );
    
    if (!response_api.ok) {
      const validatedResponses = responses.filter(r => r.relevanceScore !== undefined);
      const avgRelevance = validatedResponses.length > 0
        ? validatedResponses.reduce((sum, r) => sum + (r.relevanceScore || 0), 0) / validatedResponses.length
        : 0;
      return `Conversation summary: ${responses.length} responses received. Average relevance: ${avgRelevance.toFixed(1)}`;
    }
    
    const data = await response_api.json();
    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    return summary || `Conversation completed with ${responses.length} responses.`;
  } catch (error: any) {
    return `Conversation summary generation failed: ${error.message}`;
  }
}

test.describe.serial('REG-CUST-001: Customer Deployment Regression Test', () => {
  // Load after dotenv so customer URLs come from env, not source.
  const deployments = getCustomerDeployments();

  if (deployments.length === 0) {
    test(
      'skips when customer deployment env is unset',
      () => {
        test.skip(
          true,
          'Set ASKABLE_CUSTOMER_DEPLOYMENTS or ' +
            'ASKABLE_CUSTOMER_E2E_URLS',
        );
      },
    );
  }

  // Run test for each customer deployment (serially to avoid
  // parallel timeouts and interleaved logs)
  for (const deployment of deployments) {
    test(`should validate widget for ${deployment.name || deployment.url}`, async ({ page, context, browserName }, testInfo) => {
      test.setTimeout(420_000); // 7 minutes per customer (voice + AI validation)
      
      const customerName = deployment.name || new URL(deployment.url).hostname;
      console.log(`\n\n${'='.repeat(80)}`);
      console.log(`🏢 Testing Customer: ${customerName}`);
      console.log(`🌐 URL: ${deployment.url}`);
      console.log(`📝 Description: ${deployment.description}`);
      console.log(`${'='.repeat(80)}\n`);
      
      // Track WebSocket messages
      const wsMessages: Array<{
        type: string;
        direction: 'sent' | 'received';
        data?: any;
        timestamp: number;
      }> = [];
      
      const questionResponses: QuestionResponse[] = [];
      let widgetWebSocketUrl: string | null = null;
      const questionsRef: { current: string[] } = { current: [] };
      const currentQuestionIndexRef: { current: number } = { current: 0 };
      /** Only capture text responses after we have drafted questions and started the Q&A loop. */
      const captureResponsesRef: { current: boolean } = { current: false };

      // Attach WebSocket listener before navigation (same order as widget-voice-interaction.spec.ts)
      page.on('websocket', (ws) => {
        const wsUrl = ws.url();
        if (wsUrl.includes('/api/websocket') || wsUrl.includes('/ws') || wsUrl.includes('websocket')) {
          widgetWebSocketUrl = wsUrl;
          console.log(`[Test] ✅ Captured Askable WebSocket URL: ${wsUrl}`);
        }
        ws.on('framereceived', (event) => {
          try {
            const data = JSON.parse(event.payload as string);
            wsMessages.push({
              type: data.type || 'unknown',
              direction: 'received',
              data: data,
              timestamp: Date.now(),
            });
            if (data.type === 'text' && data.text) {
              if (!captureResponsesRef.current || questionsRef.current.length === 0) return;
              const preferred = currentQuestionIndexRef.current;
              const indices = [
                preferred,
                ...Array.from({ length: questionsRef.current.length }, (_, n) => n).filter(
                  (n) => n !== preferred,
                ),
              ];
              for (const idx of indices) {
                if (idx >= questionsRef.current.length) continue;
                const existing = questionResponses[idx];
                if (
                  existing?.responseText &&
                  !isLikelyThinkingMonologue(existing.responseText)
                ) {
                  continue;
                }
                if (assignQuestionResponse(questionResponses, questionsRef.current, idx, data.text, false)) {
                  break;
                }
              }
            }
          } catch {
            // Ignore non-JSON
          }
        });
      });
      
      // Set up WebSocket interception (same as widget-voice-interaction.spec.ts)
      await page.addInitScript(() => {
        if (!(window as any).__originalWebSocket) {
          (window as any).__originalWebSocket = WebSocket;
          (window as any).__askableTestWSInstance = null;
          (window as any).__askableTestWSInstances = [];
          
          (window as any).WebSocket = class extends (window as any).__originalWebSocket {
            constructor(url: string | URL, protocols?: string | string[]) {
              super(url, protocols);
              const urlStr = typeof url === 'string' ? url : url.toString();
              const instance = this;
              
              (window as any).__askableTestWSInstances.push({
                url: urlStr,
                instance: instance,
                createdAt: Date.now(),
              });
              
              if (urlStr.includes('/api/websocket') || urlStr.includes('/ws') || urlStr.includes('websocket')) {
                (window as any).__askableTestWSInstance = instance;
                
                const originalSend = instance.send.bind(instance);
                instance.send = function(data: string | ArrayBuffer | Blob) {
                  return originalSend(data);
                };
              }
            }
          };
        }
      });
      
      // Grant microphone permissions (include deployment origin for embedded widgets)
      try {
        if (browserName === 'chromium') {
          await context.grantPermissions(['microphone'], { origin: deployment.url });
        }
      } catch (error: any) {
        if (!error.message.includes('Unknown permission')) {
          throw error;
        }
      }
      
      // Capture client-side console logs and collect errors (for connection failure diagnosis)
      const browserErrors: string[] = [];
      page.on('console', (msg) => {
        const type = msg.type();
        const text = msg.text();
        const location = msg.location();
        const loc = location?.url ? ` ${location.url}:${location.lineNumber || 0}` : '';
        console.log(`[Browser:${type}]${loc} ${text}`);
        if (type === 'error') browserErrors.push(text);
      });

      // Navigate to customer website.
      // Use 'load' instead of 'networkidle' so sites with ongoing traffic (analytics, chat, ads)
      // don't cause timeouts; we then wait for the widget explicitly below.
      console.log('📱 Navigating to customer website...');
      await page.goto(deployment.url, { waitUntil: 'load', timeout: 60000 });
      
      console.log('⏳ Starting voice interaction…');
      const voiceMode = await startVoiceInteraction(page, deployment.url);
      if (voiceMode === 'homepage-embedded') {
        console.log('✅ Homepage embedded demo voice session started');
      } else {
        console.log('✅ Floating widget loaded and mic clicked');
      }
      
      // Legacy status check + intro for floating embed (homepage demo is ready after startVoiceInteraction)
      let connectionActive = true;
      let deploymentSkippedDueToRecordingUnsupported = false;
      let introFinished = voiceMode === 'homepage-embedded';

      if (voiceMode === 'floating-widget') {
        console.log('⏳ Waiting for WebSocket connection...');
        await page
          .waitForFunction(
            () => {
              const host = document.querySelector('#askable-ws-widget-host');
              if (!host) return false;
              const shadowRoot = host.shadowRoot;
              if (!shadowRoot) return false;
              const status = shadowRoot.querySelector('.askable-status');
              const statusText = status?.textContent?.toLowerCase() || '';
              return (
                statusText.includes('connecting') ||
                statusText.includes('listening') ||
                statusText.includes('thinking') ||
                statusText.includes('agent speaking') ||
                isClickToSpeakStatus(statusText)
              );
            },
            { timeout: 30_000 },
          )
          .catch(() => {});

        console.log('⏳ Waiting for agent introduction...');
        try {
          await waitForFloatingWidgetVoiceReady(page, { timeoutMs: INTRO_TIMEOUT_MS });
          introFinished = true;
        } catch (err) {
          console.log(`⚠️  Floating widget voice not ready: ${err instanceof Error ? err.message : String(err)}`);
          if (markRecordingUnsupportedSkip(deployment)) {
            deploymentSkippedDueToRecordingUnsupported = true;
            connectionActive = false;
          }
        }
      }

      if (!introFinished && !deploymentSkippedDueToRecordingUnsupported) {
        console.log('⏳ Waiting for agent introduction (fallback poll)...');
        const introStart = Date.now();
        while (Date.now() - introStart < INTRO_TIMEOUT_MS) {
          const rawStatus =
            voiceMode === 'homepage-embedded'
              ? await page.evaluate(() => {
                  const body = document.body?.innerText ?? '';
                  const match = body.match(/(?:Listening:|Thinking:|Agent speaking:)[^\n]*/);
                  return match?.[0]?.trim() || '';
                })
              : await page.evaluate(() => {
                  const host = document.querySelector('#askable-ws-widget-host');
                  if (!host?.shadowRoot) return '';
                  return host.shadowRoot.querySelector('.askable-status')?.textContent?.trim() || '';
                });

          if (isListeningOrWaiting(rawStatus) || /agent speaking/i.test(rawStatus)) {
            introFinished = true;
            break;
          }
          if (isClickToSpeakStatus(rawStatus) && markRecordingUnsupportedSkip(deployment)) {
            deploymentSkippedDueToRecordingUnsupported = true;
            connectionActive = false;
            break;
          }
          await page.waitForTimeout(1000);
        }
      }

      if (!introFinished && !deploymentSkippedDueToRecordingUnsupported) {
        const introStatus =
          voiceMode === 'floating-widget'
            ? await page.evaluate(() => {
                const host = document.querySelector('#askable-ws-widget-host');
                return host?.shadowRoot?.querySelector('.askable-status')?.textContent?.trim() ?? null;
              })
            : null;
        if (isClickToSpeakStatus(introStatus)) {
          connectionActive = false;
          if (markRecordingUnsupportedSkip(deployment)) {
            deploymentSkippedDueToRecordingUnsupported = true;
            console.log('   Skipping deployment (skipIfRecordingUnsupported).');
          }
        }
      }

      widgetWebSocketUrl = await resolveAskableTestWebSocketUrl(page, widgetWebSocketUrl);

      if (deploymentSkippedDueToRecordingUnsupported) {
        testInfo.skip(true, `Recording not supported for ${customerName}`);
      }

      await page.waitForTimeout(2000);
      
      let questions: string[] = [];
      if (connectionActive) {
        // Generate relevant questions using AI
        console.log('\n🤖 Generating relevant questions using AI...');
        questions = await generateRelevantQuestions(deployment.description, 3);
        console.log(`✅ Generated ${questions.length} questions:`);
        questions.forEach((q, i) => console.log(`   ${i + 1}. ${q}`));
      }
      
      // Ask questions and capture responses (only if connection is active)
      if (connectionActive && questions.length > 0) {
        questionsRef.current = questions;
        // Drain late intro turnComplete text before pairing WS frames to questions
        await page.waitForTimeout(4000);
        captureResponsesRef.current = true;
        console.log('\n🎤 Asking questions and capturing responses...');
        for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`📌 Question ${i + 1}/${questions.length}: "${question}"`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        
        currentQuestionIndexRef.current = i;

        // Wait for Listening (not Thinking) before sending — user turn must be open
        await page
          .waitForFunction(() => {
            const host = document.querySelector('#askable-ws-widget-host');
            if (!host?.shadowRoot) return false;
            const status =
              host.shadowRoot.querySelector('.askable-status')?.textContent?.toLowerCase() || '';
            return status.includes('listening');
          }, { timeout: 15_000 })
          .catch(() => {
            console.log('⚠️  Widget may not be in listening state, continuing...');
          });

        // Send audio question
        if (widgetWebSocketUrl) {
          await sendAudioQuestion(page, widgetWebSocketUrl, question);
          console.log(`   ✅ Audio question sent`);
        }

        console.log(`   ⏳ Waiting for agent response (WebSocket or UI)...`);
        const responseWaitStart = Date.now();
        const responseWaitMs = AGENT_START_TIMEOUT_MS + AGENT_FINISH_TIMEOUT_MS;
        let lastLogBucket = -1;
        let sawSpeaking = false;
        let qaAborted = false;

        while (Date.now() - responseWaitStart < responseWaitMs) {
          const status = await readFloatingWidgetStatus(page);
          if (isAgentSpeakingStatus(status)) sawSpeaking = true;

          if (questionResponses[i]?.responseText) {
            console.log(`   ✅ Response received for Q${i + 1}`);
            break;
          }

          if (isClickToSpeakStatus(status)) {
            if (deployment.skipIfRecordingUnsupported) {
              console.log('   ⏭️  Widget idle (Click to speak) — skipping deployment (recording unsupported).');
              deploymentSkippedDueToRecordingUnsupported = true;
              connectionActive = false;
              qaAborted = true;
              break;
            }
            await clickFloatingWidgetMic(page).catch(() => {});
          }

          if (sawSpeaking && isListeningStatus(status)) {
            await page.waitForTimeout(4000);
            if (questionResponses[i]?.responseText) break;
          }

          const elapsed = Math.round((Date.now() - responseWaitStart) / 1000);
          const bucket = Math.floor(elapsed / 3);
          if (bucket !== lastLogBucket) {
            lastLogBucket = bucket;
            console.log(
              `   [wait agent @ ${elapsed}s] status: "${status ?? 'null'}" (ws: ${questionResponses[i]?.responseText ? 'yes' : 'no'})`,
            );
          }

          await page.waitForTimeout(500);
        }

        if (qaAborted) {
          testInfo.skip(true, `Recording not supported for ${customerName}`);
        }

        if (!questionResponses[i]?.responseText) {
          try {
            const responseText = await page.evaluate(() => {
              const host = document.querySelector('#askable-ws-widget-host');
              if (!host?.shadowRoot) return null;
              const shadowRoot = host.shadowRoot;
              const transcript = shadowRoot.querySelector(
                '.askable-transcript, .transcript, [class*="transcript"]',
              );
              if (transcript) {
                const messages = transcript.querySelectorAll('.message, [class*="message"]');
                if (messages.length > 0) {
                  const lastMessage = messages[messages.length - 1];
                  return (lastMessage.textContent || '').trim() || null;
                }
              }
              return null;
            });
            if (responseText) {
              assignQuestionResponse(questionResponses, questions, i, responseText, true);
            }
          } catch {
            // Ignore UI extraction errors
          }
        }

        if (!questionResponses[i]?.responseText) {
          console.log(`   ⚠️  No response captured for Q${i + 1}`);
        }

        await page.waitForTimeout(2000);
        }
      }
      
      // Wait for final responses to arrive via WebSocket (skip if we didn't ask questions)
      if (connectionActive && questions.length > 0) {
        console.log('   ⏳ Waiting for final responses...');
        await page.waitForTimeout(8000);
      }
      
      // Extract any remaining responses from widget UI
      try {
        const allResponses = await page.evaluate(() => {
          const host = document.querySelector('#askable-ws-widget-host');
          if (!host) return [];
          const shadowRoot = host.shadowRoot;
          if (!shadowRoot) return [];
          
          const responses: string[] = [];
          const transcript = shadowRoot.querySelector('.askable-transcript, .transcript, [class*="transcript"]');
          if (transcript) {
            const messages = transcript.querySelectorAll('.message, [class*="message"]');
            messages.forEach((msg) => {
              const text = msg.textContent?.trim() || '';
              if (text.length > 20 && 
                  !text.toLowerCase().includes('introducing') &&
                  !text.toLowerCase().includes('i\'m askable') &&
                  !text.toLowerCase().includes('i am askable')) {
                responses.push(text);
              }
            });
          }
          return responses;
        });
        
        // Fill missing slots from transcript UI (index-aligned)
        allResponses.forEach((text, uiIndex) => {
          const qIndex = uiIndex;
          if (qIndex >= questionsRef.current.length) return;
          if (questionResponses[qIndex]?.responseText) return;
          assignQuestionResponse(questionResponses, questionsRef.current, qIndex, text, false);
        });
      } catch (error) {
        // Ignore errors
      }
      
      // Validate responses using AI
      console.log('\n🔍 Validating response relevance using AI...');
      
      // Match questions to responses by index (responses are captured only after we start the Q/A loop)
      for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        const response = questionResponses[i];

        if (response && response.responseText) {
          const validation = await validateResponseRelevance(
            question,
            response.responseText,
            deployment.description
          );

          response.relevant = validation.relevant;
          response.relevanceScore = validation.score;
          response.relevanceReason = validation.reason;
          response.question = question;

          console.log(`\n   Question ${i + 1}: "${question}"`);
          console.log(`   Response: ${response.responseText}`);
          console.log(`   Relevance: ${validation.relevant ? '✅' : '❌'} (Score: ${validation.score}/100)`);
          console.log(`   Reason: ${validation.reason}`);
        } else {
          console.log(`\n   Question ${i + 1}: "${question}"`);
          console.log(`   ⚠️  No response captured`);
          const capturedCount = questions.filter((_, qi) => questionResponses[qi]?.responseText).length;
          console.log(`   💡 Captured ${capturedCount}/${questions.length} (missing index ${i})`);
        }
      }
      
      // Generate conversation summary
      console.log('\n📝 Generating conversation summary...');
      const summary = await generateConversationSummary(
        customerName,
        deployment.description,
        questions,
        questionResponses
      );
      
      // Calculate average relevance score (only for responses that were validated)
      const validatedResponses = questionResponses.filter(r => r.relevanceScore !== undefined);
      const avgRelevance =
        validatedResponses.length > 0
          ? validatedResponses.reduce((sum, r) => sum + (r.relevanceScore ?? 0), 0) / validatedResponses.length
          : 0;
      const safeAvgRelevance = Number.isFinite(avgRelevance) ? avgRelevance : 0;

      // Responses are only captured during Q/A, so use them directly for pass/fail
      const actualQuestionResponses = questions
        .map((_, i) => questionResponses[i])
        .filter((qr): qr is QuestionResponse => !!qr?.responseText);

      const conversationSummary: ConversationSummary = {
        customerName,
        url: deployment.url,
        questionsAsked: questions.length,
        responsesReceived: actualQuestionResponses.length,
        averageRelevanceScore: safeAvgRelevance,
        summary,
        passed:
          questions.length > 0 &&
          questions.every((_, i) => !!questionResponses[i]?.responseText),
      };

      // Log summary
      console.log('\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📊 TEST SUMMARY');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`Customer: ${conversationSummary.customerName}`);
      console.log(`URL: ${conversationSummary.url}`);
      console.log(`Questions Asked: ${conversationSummary.questionsAsked}`);
      console.log(`Responses Received: ${conversationSummary.responsesReceived}`);
      console.log(`Average Relevance Score: ${conversationSummary.averageRelevanceScore.toFixed(1)}/100`);
      console.log(`Test Status: ${conversationSummary.passed ? '✅ PASSED' : '❌ FAILED'}`);
      console.log(`\nSummary:\n${conversationSummary.summary}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      
      // Assertions
      if (!connectionActive && !deploymentSkippedDueToRecordingUnsupported) {
        expect(connectionActive).toBe(true); // Fail with clear reason when widget never connected
      } else if (deploymentSkippedDueToRecordingUnsupported) {
        console.log('⏭️  Deployment skipped (recording not supported in this environment).');
        expect(true).toBe(true); // Pass so the run continues; other deployments still assert
      } else {
        // Pass only when every question received a response; relevance scores are logged only, not used to fail
        expect(questions.every((_, i) => !!questionResponses[i]?.responseText)).toBe(true);
      }
    });
  }
});
