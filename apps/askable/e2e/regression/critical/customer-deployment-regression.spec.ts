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

import { test, expect } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { CUSTOMER_DEPLOYMENTS, CustomerDeployment } from './customer-deployments.config';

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
/** If status stays "Click to start" this long, treat connection as failed (e.g. backend/site not configured). */
const CLICK_TO_START_FAIL_MS = 25000;
const AGENT_START_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 45000;
const AGENT_FINISH_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 60000;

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

// Helper function to check if status indicates agent is listening/waiting for user
function isListeningOrWaiting(statusText: string | null): boolean {
  if (!statusText) return false;
  const lower = statusText.toLowerCase();
  return lower.includes('listening') || lower.includes('waiting for response');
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
  // Run test for each customer deployment (serially to avoid parallel timeouts and interleaved logs)
  for (const deployment of CUSTOMER_DEPLOYMENTS) {
    test(`should validate widget for ${deployment.name || deployment.url}`, async ({ page, context, browserName }) => {
      test.setTimeout(300000); // 5 minutes per customer
      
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
              if (questionResponses.length >= questionsRef.current.length) return;
              const nextIndex = questionResponses.length;
              const question = questionsRef.current[nextIndex];
              questionResponses.push({
                question,
                responseText: data.text,
                responseAudio: false,
                timestamp: Date.now(),
                relevant: false,
              });
              console.log(`[Test] 📝 Captured text response from WebSocket (Q${nextIndex + 1}): ${data.text}`);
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
                  try {
                    const jsonData = typeof data === 'string' ? JSON.parse(data) : null;
                    if (jsonData && jsonData.type === 'audio') {
                      console.log('[Test] ✅ Audio message sent via intercepted WebSocket');
                    }
                  } catch {
                    // Not JSON, ignore
                  }
                  return originalSend(data);
                };
              }
            }
          };
        }
      });
      
      // Grant microphone permissions
      try {
        if (browserName === 'chromium') {
          await context.grantPermissions(['microphone']);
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
      
      // Wait for widget to load
      console.log('⏳ Waiting for widget to load...');
      await page.waitForFunction(() => {
        return typeof (window as any).initAskableWSWidget === 'function' ||
               typeof (window as any).askableWSWidget !== 'undefined';
      }, { timeout: 15000 }).catch(() => {
        console.log('Widget init function not found, checking for widget instance...');
      });
      
      await page.waitForSelector('#askable-ws-widget-host', { timeout: 20000 }).catch(async () => {
        const widgetExists = await page.evaluate(() => {
          return typeof (window as any).askableWSWidget !== 'undefined';
        });
        if (widgetExists) {
          await page.waitForTimeout(3000);
        }
      });
      
      const widgetHost = page.locator('#askable-ws-widget-host').first();
      await expect(widgetHost).toBeVisible({ timeout: 10000 });
      console.log('✅ Widget loaded successfully');
      
      // Click mic button to connect
      console.log('🎤 Clicking microphone button to connect...');
      const micButtonResult = await page.evaluate(() => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return { clicked: false, error: 'host not found' };
        
        const shadowRoot = host.shadowRoot;
        if (!shadowRoot) return { clicked: false, error: 'shadowRoot not found' };
        
        const micButton = shadowRoot.querySelector('button[aria-label="Start voice conversation"]') as HTMLButtonElement;
        if (!micButton) {
          const altButton = shadowRoot.querySelector('button.askable-mic-button') as HTMLButtonElement;
          if (!altButton) {
            return { clicked: false, error: 'mic button not found' };
          }
          altButton.click();
          return { clicked: true, error: null };
        }
        
        micButton.click();
        return { clicked: true, error: null };
      });
      
      expect(micButtonResult.clicked).toBe(true);
      if (!micButtonResult.clicked) {
        throw new Error(`Failed to click mic button: ${micButtonResult.error}`);
      }
      
      // Wait for connection
      console.log('⏳ Waiting for WebSocket connection...');
      await page.waitForFunction(() => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const shadowRoot = host.shadowRoot;
        if (!shadowRoot) return false;
        const status = shadowRoot.querySelector('.askable-status');
        const statusText = status?.textContent?.toLowerCase() || '';
        return statusText.includes('connecting') ||
               statusText.includes('listening') ||
               statusText.includes('waiting for response') ||
               statusText.includes('agent speaking');
      }, { timeout: 30000 });
      
      // Wait for agent introduction
      console.log('⏳ Waiting for agent introduction...');
      const introStart = Date.now();
      let introFinished = false;
      let lastLoggedBucket = -1;
      let clickToStartSince: number | null = null;

      while (Date.now() - introStart < INTRO_TIMEOUT_MS) {
        const { statusText, rawStatus } = await page.evaluate(() => {
          const host = document.querySelector('#askable-ws-widget-host');
          if (!host) return { statusText: '', rawStatus: 'no-host' };
          const shadowRoot = host.shadowRoot;
          if (!shadowRoot) return { statusText: '', rawStatus: 'no-shadow-root' };
          const status = shadowRoot.querySelector('.askable-status');
          const text = status?.textContent || '';
          return { statusText: text.toLowerCase(), rawStatus: text || 'empty' };
        });

        const elapsed = Date.now() - introStart;
        const bucket = Math.floor(elapsed / 5000); // log roughly every 5s
        if (bucket !== lastLoggedBucket) {
          console.log(
            `⌛ Intro poll @ ${Math.round(elapsed / 1000)}s — status: "${rawStatus}"`
          );
          lastLoggedBucket = bucket;
        }

        const isClickToStart = rawStatus && (statusText.includes('click to speak') || statusText.includes('click to start'));
        if (isClickToStart) {
          if (clickToStartSince === null) clickToStartSince = Date.now();
          else if (Date.now() - clickToStartSince >= CLICK_TO_START_FAIL_MS) {
            console.log(
              `⚠️  Status stuck at "Click to start" for ${CLICK_TO_START_FAIL_MS / 1000}s — connection likely failed (check backend/site config for this deployment).`
            );
            break;
          }
        } else {
          clickToStartSince = null;
        }

        // Check for listening/waiting state
        if (isListeningOrWaiting(rawStatus)) {
          console.log(
            `✅ Agent introduction completed (detected listening/waiting state "${rawStatus}" after ${Math.round(
              elapsed / 1000
            )}s).`
          );
          introFinished = true;
          break;
        }

        // In case your widget uses a slightly different phrasing for "ready",
        // treat some common alternates as "good enough" to proceed.
        if (
          statusText.includes('ready') ||
          statusText.includes('waiting') ||
          statusText.includes('idle')
        ) {
          console.log(
            `✅ Agent intro likely complete (ready-ish state "${rawStatus}" after ${Math.round(
              elapsed / 1000
            )}s).`
          );
          introFinished = true;
          break;
        }

        await page.waitForTimeout(1000);
      }
      
      let connectionActive = true;
      let deploymentSkippedDueToRecordingUnsupported = false;
      if (!introFinished) {
        const introStatus = await page.evaluate(() => {
          const host = document.querySelector('#askable-ws-widget-host');
          if (!host) return null;
          const shadowRoot = host.shadowRoot;
          if (!shadowRoot) return null;
          const status = shadowRoot.querySelector('.askable-status');
          return status?.textContent || null;
        });
        console.log(
          `⚠️  Introduction wait hit timeout of ${Math.round(
            INTRO_TIMEOUT_MS / 1000
          )}s. Final intro status: "${introStatus || 'unknown'}"`
        );
        const isClickToStart = introStatus && (introStatus.toLowerCase().includes('click to speak') || introStatus.toLowerCase().includes('click to start'));
        if (isClickToStart) {
          connectionActive = false;
          if (browserErrors.length > 0) {
            console.log('   Client-side errors during connection:');
            browserErrors.forEach((err) => console.log(`   - ${err}`));
            const recordingUnsupported = browserErrors.some((e) =>
              /not supported|NotSupportedError|error starting recording/i.test(e)
            );
            if (recordingUnsupported) {
              console.log('   Likely cause: recording not supported (e.g. NotSupportedError in this page context).');
              if (deployment.skipIfRecordingUnsupported) {
                deploymentSkippedDueToRecordingUnsupported = true;
                console.log('   Skipping assertion for this deployment (skipIfRecordingUnsupported).');
              }
            }
          }
          console.log('⚠️  Widget not connected (Click to start). Skipping question loop.');
        }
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
        captureResponsesRef.current = true; // Start pairing: only text received from now counts as Q/A
        console.log('\n🎤 Asking questions and capturing responses...');
        for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`📌 Question ${i + 1}/${questions.length}: "${question}"`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        
        // Wait for listening state
        await page.waitForFunction(() => {
          const host = document.querySelector('#askable-ws-widget-host');
          if (!host) return false;
          const shadowRoot = host.shadowRoot;
          if (!shadowRoot) return false;
          const status = shadowRoot.querySelector('.askable-status');
          const statusText = status?.textContent || '';
          const lower = statusText.toLowerCase();
          return lower.includes('listening') || lower.includes('waiting for response');
        }, { timeout: 10000 }).catch(() => {
          console.log('⚠️  Widget may not be in listening state, continuing...');
        });
        
        // Send audio question
        if (widgetWebSocketUrl) {
          await sendAudioQuestion(page, widgetWebSocketUrl, question);
          console.log(`   ✅ Audio question sent`);
        }
        
        // Wait for agent response (poll and log status so we can see why it might get stuck)
        console.log(`   ⏳ Waiting for agent response...`);
        const agentResponseStart = Date.now();
        let lastLogBucket = -1;
        let agentStarted: boolean | null = null;

        const agentStartedPromise = page
          .waitForFunction(
            () => {
              const host = document.querySelector('#askable-ws-widget-host');
              if (!host) return false;
              const shadowRoot = host.shadowRoot;
              if (!shadowRoot) return false;
              const status = shadowRoot.querySelector('.askable-status');
              const statusText = (status?.textContent ?? '').toLowerCase();
              return statusText.includes('agent speaking') || statusText.includes('speaking');
            },
            { timeout: AGENT_START_TIMEOUT_MS }
          )
          .then(() => true)
          .catch((err: unknown) => {
            console.log(`   ⚠️  Timeout/error waiting for agent to start: ${err instanceof Error ? err.message : String(err)}`);
            return null;
          });

        // Poll and log status every 3s while waiting for agent to start
        while (agentStarted === null) {
          const statusResult = await page.evaluate(() => {
            const host = document.querySelector('#askable-ws-widget-host');
            if (!host) return { status: null, hasHost: false, hasShadow: false };
            const shadowRoot = host.shadowRoot;
            if (!shadowRoot) return { status: null, hasHost: true, hasShadow: false };
            const statusEl = shadowRoot.querySelector('.askable-status');
            const status = statusEl?.textContent?.trim() ?? null;
            return { status, hasHost: true, hasShadow: true };
          });
          const elapsed = Math.round((Date.now() - agentResponseStart) / 1000);
          const bucket = Math.floor(elapsed / 3);
          if (bucket !== lastLogBucket) {
            lastLogBucket = bucket;
            console.log(
              `   [wait agent @ ${elapsed}s] status: "${statusResult.status ?? 'null'}" (host: ${statusResult.hasHost}, shadow: ${statusResult.hasShadow})`
            );
          }
          const done = await Promise.race([
            agentStartedPromise.then((v) => ({ done: true, value: v })),
            page.waitForTimeout(2000).then(() => ({ done: false, value: null })),
          ]);
          if (done.done) {
            agentStarted = done.value ?? null;
            break;
          }
        }

        if (agentStarted) {
          console.log(`   ✅ Agent started speaking`);
          // Wait for agent to finish (with periodic logging)
          const finishStart = Date.now();
          let finishLogBucket = -1;
          const agentFinishPromise = page
            .waitForFunction(
              () => {
                const host = document.querySelector('#askable-ws-widget-host');
                if (!host) return false;
                const shadowRoot = host.shadowRoot;
                if (!shadowRoot) return false;
                const status = shadowRoot.querySelector('.askable-status');
                const statusText = (status?.textContent ?? '').toLowerCase();
                return statusText.includes('listening') || statusText.includes('waiting for response');
              },
              { timeout: AGENT_FINISH_TIMEOUT_MS }
            )
            .then(() => true)
            .catch(() => false);

          while (true) {
            const statusResult = await page.evaluate(() => {
              const host = document.querySelector('#askable-ws-widget-host');
              if (!host) return { status: null };
              const shadowRoot = host.shadowRoot;
              if (!shadowRoot) return { status: null };
              const statusEl = shadowRoot.querySelector('.askable-status');
              return { status: statusEl?.textContent?.trim() ?? null };
            });
            const elapsed = Math.round((Date.now() - finishStart) / 1000);
            const bucket = Math.floor(elapsed / 5);
            if (bucket !== finishLogBucket) {
              finishLogBucket = bucket;
              console.log(`   [wait agent finish @ ${elapsed}s] status: "${statusResult.status ?? 'null'}"`);
            }
            const finished = await Promise.race([
              agentFinishPromise.then((v) => v),
              page.waitForTimeout(2000).then(() => null),
            ]);
            if (finished !== null) break;
          }
          if (await agentFinishPromise) {
            console.log(`   ✅ Agent finished speaking`);
          } else {
            console.log(`   ⚠️  Timeout waiting for agent to finish`);
          }

          // Allow time for the backend to send the text frame (same message flow as audio)
          await page.waitForTimeout(2500);
          
          // Try to extract response text from widget UI
          try {
            const responseText = await page.evaluate(() => {
              const host = document.querySelector('#askable-ws-widget-host');
              if (!host) return null;
              const shadowRoot = host.shadowRoot;
              if (!shadowRoot) return null;
              
              // Try to find response text in various possible locations
              const transcript = shadowRoot.querySelector('.askable-transcript, .transcript, [class*="transcript"]');
              if (transcript) {
                const messages = transcript.querySelectorAll('.message, [class*="message"]');
                if (messages.length > 0) {
                  const lastMessage = messages[messages.length - 1];
                  const text = lastMessage.textContent || '';
                  // Filter out introduction messages
                  if (!text.toLowerCase().includes('introducing') && 
                      !text.toLowerCase().includes('i\'m askable') &&
                      !text.toLowerCase().includes('i am askable')) {
                    return text.trim();
                  }
                }
              }
              
              // Fallback: check status or other text elements
              const status = shadowRoot.querySelector('.askable-status');
              const statusText = status?.textContent || '';
              if (statusText && statusText.length > 50 && 
                  !statusText.toLowerCase().includes('listening') &&
                  !statusText.toLowerCase().includes('waiting')) {
                return statusText.trim();
              }
              
              return null;
            });
            
            if (responseText && responseText.length > 20) {
              // Check if we already have this response
              const existingResponse = questionResponses.find(r => 
                r.responseText && r.responseText.includes(responseText.substring(0, 50))
              );
              
              if (!existingResponse) {
                questionResponses.push({
                  question: question,
                  responseText: responseText,
                  responseAudio: true,
                  timestamp: Date.now(),
                  relevant: false,
                });
                console.log(`   📝 Captured response text from UI: ${responseText}`);
              }
            }
          } catch (error) {
            // Ignore errors when extracting text
          }
        }
        
        await page.waitForTimeout(3000);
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
        
        // Add any new responses we haven't captured yet (match by order to questions)
        allResponses.forEach((text) => {
          const exists = questionResponses.some(r => 
            r.responseText && r.responseText.includes(text.substring(0, 50))
          );
          if (!exists && questionsRef.current.length > questionResponses.length) {
            const idx = questionResponses.length;
            questionResponses.push({
              question: questionsRef.current[idx],
              responseText: text,
              responseAudio: false,
              timestamp: Date.now(),
              relevant: false,
            });
          } else if (!exists) {
            questionResponses.push({
              question: `Question ${questionResponses.length + 1}`,
              responseText: text,
              responseAudio: false,
              timestamp: Date.now(),
              relevant: false,
            });
          }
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
          if (questionResponses.length > 0) {
            console.log(`   💡 Captured responses: ${questionResponses.length} (none at index ${i})`);
          }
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
      const actualQuestionResponses = questionResponses.filter((qr) => qr.responseText);

      const conversationSummary: ConversationSummary = {
        customerName,
        url: deployment.url,
        questionsAsked: questions.length,
        responsesReceived: actualQuestionResponses.length,
        averageRelevanceScore: safeAvgRelevance,
        summary,
        // Pass only when every question received a response; relevance scores are reported but not used for pass/fail
        passed: questions.length > 0 && actualQuestionResponses.length >= questions.length,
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
        expect(questionResponses.length).toBeGreaterThanOrEqual(questions.length);
      }
    });
  }
});
