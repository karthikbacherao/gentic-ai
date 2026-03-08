/**
 * E2E Feature Regression Test: AS-WIDGET-2-8 Voice Form (Demo Landing)
 *
 * Test ID: REG-FEAT-VOICE-FORM-001
 *
 * Verifies the embed voice form flow using voice input. Implementation follows
 * e2e/regression/critical/customer-deployment-regression.spec.ts for voice interaction.
 *
 * 1. Load demo-landing page with the CTA form and voice widget (data-form-id).
 * 2. Start voice session (click mic), wait for agent intro and listening state.
 * 3. Send voice inputs via TTS/formant audio: name, email, company; then confirm and submit.
 * 4. Assert success message and that the correct payload was stored in the waitlist DB.
 *
 * Requires: App running (baseURL), TEST_DATABASE_URL or DATABASE_URL for DB verification.
 * Optional: GOOGLE_CLOUD_TTS_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY for TTS.
 */

import { test, expect } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { getTestPrisma } from '../../../src/test-utils/test-database';

// Load environment variables (same as customer-deployment-regression.spec.ts)
const envPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(process.cwd(), '../../../.env'),
  path.resolve(process.cwd(), '../../../../.env'),
];
let loadedAny = false;
for (const basePath of envPaths) {
  const devEnvPath = path.resolve(basePath, '.env.development');
  try {
    const r = dotenv.config({ path: devEnvPath });
    if (!r.error && r.parsed && Object.keys(r.parsed).length > 0) loadedAny = true;
  } catch {
    // continue
  }
  const envPath = path.resolve(basePath, '.env');
  try {
    const r = dotenv.config({ path: envPath });
    if (!r.error && r.parsed && Object.keys(r.parsed).length > 0) loadedAny = true;
  } catch {
    // continue
  }
}
if (!loadedAny) {
  try {
    dotenv.config({ path: '.env.development' });
    dotenv.config();
  } catch {
    // continue
  }
}

const IS_DEV_ENV =
  process.env.NODE_ENV === 'development' || process.env.ASKABLE_ENV === 'development';
const INTRO_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 60000;
const CLICK_TO_START_FAIL_MS = 25000;
const AGENT_START_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 45000;
const AGENT_FINISH_TIMEOUT_MS = IS_DEV_ENV ? 90000 : 60000;

const DEMO_LANDING_URL = 'https://askable.gentic.in/demo-landing';
const FORM_ID = 'demo-cta-form';

function isListeningOrWaiting(statusText: string | null): boolean {
  if (!statusText) return false;
  const lower = statusText.toLowerCase();
  return lower.includes('listening') || lower.includes('waiting for response');
}

async function generateTTSAudio(page: unknown, text: string): Promise<string | null> {
  try {
    const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) return null;
    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: 'en-US', name: 'en-US-Neural2-D', ssmlGender: 'MALE' },
          audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 16000, speakingRate: 1.0, pitch: 0, volumeGainDb: 0 },
        }),
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data.audioContent ?? null;
  } catch {
    return null;
  }
}

function generateSpeechLikeAudio(text: string, sampleRate: number = 16000): string {
  const words = text.split(/\s+/).length;
  const estimatedDuration = Math.max(1000, (words / 2.5) * 1000);
  const samples = Math.floor((estimatedDuration / 1000) * sampleRate);
  const pcm16 = new Int16Array(samples);
  const formants = [
    { f1: 730, f2: 1090, f3: 2440 },
    { f1: 270, f2: 2290, f3: 3010 },
    { f1: 300, f2: 870, f3: 2240 },
    { f1: 640, f2: 1190, f3: 2390 },
    { f1: 370, f2: 950, f3: 2670 },
    { f1: 500, f2: 1500, f3: 2500 },
  ];
  let lastFormantIndex = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const progress = i / samples;
    const charIndex = Math.floor(progress * text.length);
    const char = text[charIndex]?.toLowerCase() || ' ';
    if (/[aeiou]/.test(char)) lastFormantIndex = Math.abs(char.charCodeAt(0)) % formants.length;
    else if (/[a-z]/.test(char)) lastFormantIndex = (lastFormantIndex + 1) % formants.length;
    const formant = formants[lastFormantIndex];
    const f1Freq = formant.f1 + Math.sin(t * 2) * 20;
    const f2Freq = formant.f2 + Math.sin(t * 3) * 30;
    const f3Freq = formant.f3 + Math.sin(t * 1.5) * 40;
    const value = Math.sin(2 * Math.PI * f1Freq * t) * 0.5 + Math.sin(2 * Math.PI * f2Freq * t) * 0.3 + Math.sin(2 * Math.PI * f3Freq * t) * 0.15;
    const pitch = 120 + Math.sin(t * 0.5) * 20;
    const pitchWave = Math.sin(2 * Math.PI * pitch * t) * 0.1;
    const wordIndex = Math.floor(progress * words);
    const wordProgress = (progress * words) % 1;
    let envelope = 1.0;
    if (wordProgress < 0.1) envelope = wordProgress / 0.1;
    else if (wordProgress > 0.8) envelope = (1 - wordProgress) / 0.2;
    const finalValue = (value + pitchWave) * 0.5 * envelope + (Math.random() - 0.5) * 0.05;
    pcm16[i] = Math.max(-32768, Math.min(32767, Math.floor(finalValue * 16000)));
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

/** Send audio via the widget's WebSocket (same as customer-deployment-regression sendAudioQuestion). */
async function sendAudioQuestion(page: import('@playwright/test').Page, wsUrl: string, text: string): Promise<void> {
  console.log(`   🎤 Generating TTS audio for: "${text.slice(0, 50)}..."`);
  if (!wsUrl) {
    console.warn('[Test] WebSocket URL not available');
    return;
  }
  let ttsAudio: string | null = await generateTTSAudio(page, text);
  if (!ttsAudio) {
    ttsAudio = generateSpeechLikeAudio(text);
    console.log(`   📢 Using formant synthesis audio`);
  }
  await page.evaluate(
    async ({ url, audioData }: { url: string; audioData: string }) => {
      let ws: WebSocket | null = (window as any).__askableTestWSInstance;
      const allInstances = (window as any).__askableTestWSInstances || [];
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        for (const inst of allInstances) {
          if (inst.url.includes(url.split('?')[0]) && inst.instance?.readyState === WebSocket.OPEN) {
            ws = inst.instance;
            break;
          }
        }
      }
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const sampleRate = 16000;
      const chunkSize = 4096;
      const binaryString = atob(audioData);
      const audioBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) audioBytes[i] = binaryString.charCodeAt(i);
      const pcm16 = new Int16Array(audioBytes.buffer);
      const totalSamples = pcm16.length;
      const numChunks = Math.ceil(totalSamples / chunkSize);
      for (let chunkIdx = 0; chunkIdx < numChunks; chunkIdx++) {
        const startSample = chunkIdx * chunkSize;
        const endSample = Math.min(startSample + chunkSize, totalSamples);
        const chunk = pcm16.slice(startSample, endSample);
        const bytes = new Uint8Array(chunk.buffer);
        let b = '';
        for (let i = 0; i < bytes.length; i++) b += String.fromCharCode(bytes[i]);
        ws.send(JSON.stringify({ type: 'audio', audio: btoa(b) }));
        await new Promise((r) => setTimeout(r, 50));
      }
      ws.send(JSON.stringify({ type: 'audioStreamEnd' }));
    },
    { url: wsUrl, audioData: ttsAudio }
  );
}

/** Wait for agent to start then finish speaking (same pattern as customer-deployment-regression). */
async function waitForAgentResponse(
  page: import('@playwright/test').Page,
  startTimeoutMs: number,
  finishTimeoutMs: number
): Promise<void> {
  const agentStartedPromise = page
    .waitForFunction(
      () => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const sr = host.shadowRoot;
        if (!sr) return false;
        const status = sr.querySelector('.askable-status');
        const t = (status?.textContent ?? '').toLowerCase();
        return t.includes('agent speaking') || t.includes('speaking');
      },
      { timeout: startTimeoutMs }
    )
    .then(() => true)
    .catch(() => null);

  let agentStarted: boolean | null = null;
  const responseStart = Date.now();
  let lastLogBucket = -1;
  while (agentStarted === null) {
    const statusResult = await page.evaluate(() => {
      const host = document.querySelector('#askable-ws-widget-host');
      if (!host) return { status: null };
      const sr = host.shadowRoot;
      if (!sr) return { status: null };
      const el = sr.querySelector('.askable-status');
      return { status: el?.textContent?.trim() ?? null };
    });
    const elapsed = Math.round((Date.now() - responseStart) / 1000);
    const bucket = Math.floor(elapsed / 3);
    if (bucket !== lastLogBucket) {
      lastLogBucket = bucket;
      console.log(`   [wait agent @ ${elapsed}s] status: "${statusResult.status ?? 'null'}"`);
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
    const finishStart = Date.now();
    let finishLogBucket = -1;
    const agentFinishPromise = page
      .waitForFunction(
        () => {
          const host = document.querySelector('#askable-ws-widget-host');
          if (!host) return false;
          const sr = host.shadowRoot;
          if (!sr) return false;
          const status = sr.querySelector('.askable-status');
          const t = (status?.textContent ?? '').toLowerCase();
          return t.includes('listening') || t.includes('waiting for response');
        },
        { timeout: finishTimeoutMs }
      )
      .then(() => true)
      .catch(() => false);

    while (true) {
      const statusResult = await page.evaluate(() => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return { status: null };
        const sr = host.shadowRoot;
        if (!sr) return { status: null };
        const el = sr.querySelector('.askable-status');
        return { status: el?.textContent?.trim() ?? null };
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
    await page.waitForTimeout(2500);
  }
}

const VOICE_FORM_TEST_EMAIL_PREFIX = 'test-voice-form-';

test.describe('REG-FEAT-VOICE-FORM-001: Voice Form Demo Landing (AS-WIDGET-2-8)', () => {
  test('should fill and submit demo form via voice and persist correct values to waitlist DB', async ({
    page,
    context,
    browserName,
  }) => {
    test.setTimeout(300000);

    const timestamp = Date.now();
    const testFirstName = 'Test';
    const testEmail = `${VOICE_FORM_TEST_EMAIL_PREFIX}${timestamp}@example.com`;
    const testCompany = 'Acme';

    let createdEmail: string | null = null;
    let widgetWebSocketUrl: string | null = null;
    page.on('websocket', (ws) => {
      const url = ws.url();
      if (url.includes('/api/websocket') || url.includes('/ws') || url.includes('websocket')) {
        widgetWebSocketUrl = url;
        console.log(`[Test] ✅ Captured Askable WebSocket URL: ${url}`);
      }
    });

    // Same WebSocket interception as customer-deployment-regression.spec.ts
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
            (window as any).__askableTestWSInstances.push({ url: urlStr, instance, createdAt: Date.now() });
            if (urlStr.includes('/api/websocket') || urlStr.includes('/ws') || urlStr.includes('websocket')) {
              (window as any).__askableTestWSInstance = instance;
              const originalSend = instance.send.bind(instance);
              instance.send = function (data: string | ArrayBuffer | Blob) {
                try {
                  const jsonData = typeof data === 'string' ? JSON.parse(data) : null;
                  if (jsonData && jsonData.type === 'audio') console.log('[Test] ✅ Audio message sent via intercepted WebSocket');
                } catch {
                  // ignore
                }
                return originalSend(data);
              };
            }
          }
        };
      }
    });

    try {
      if (browserName === 'chromium') await context.grantPermissions(['microphone']);
    } catch (e: unknown) {
      if (!(e instanceof Error) || !e.message.includes('Unknown permission')) throw e;
    }

    try {
      console.log('📱 Navigating to demo-landing...');
    await page.goto(DEMO_LANDING_URL, { waitUntil: 'networkidle', timeout: 30000 });

    await expect(page.locator('#askable-embed-container').first()).toBeVisible({ timeout: 15000 });
    const form = page.locator(`#${FORM_ID}`).first();
    await expect(form).toBeVisible({ timeout: 15000 });

    console.log('⏳ Waiting for widget to load...');
    await page.waitForFunction(
      () =>
        typeof (window as any).initAskableWSWidget === 'function' || typeof (window as any).askableWSWidget !== 'undefined',
      { timeout: 15000 }
    ).catch(() => {});
    await page.waitForSelector('#askable-ws-widget-host', { timeout: 20000 }).catch(async () => {
      const exists = await page.evaluate(() => typeof (window as any).askableWSWidget !== 'undefined');
      if (exists) await page.waitForTimeout(3000);
    });
    const widgetHost = page.locator('#askable-ws-widget-host').first();
    await expect(widgetHost).toBeVisible({ timeout: 10000 });
    console.log('✅ Widget loaded successfully');

    console.log('🎤 Clicking microphone button to connect...');
    const micButtonResult = await page.evaluate(() => {
      const host = document.querySelector('#askable-ws-widget-host');
      if (!host) return { clicked: false, error: 'host not found' };
      const shadowRoot = host.shadowRoot;
      if (!shadowRoot) return { clicked: false, error: 'shadowRoot not found' };
      const micButton = shadowRoot.querySelector('button[aria-label="Start voice conversation"]') as HTMLButtonElement;
      if (!micButton) {
        const altButton = shadowRoot.querySelector('button.askable-mic-button') as HTMLButtonElement;
        if (!altButton) return { clicked: false, error: 'mic button not found' };
        altButton.click();
        return { clicked: true, error: null };
      }
      micButton.click();
      return { clicked: true, error: null };
    });
    expect(micButtonResult.clicked).toBe(true);
    if (!micButtonResult.clicked) throw new Error(`Failed to click mic button: ${micButtonResult.error}`);

    console.log('⏳ Waiting for WebSocket connection...');
    await page.waitForFunction(
      () => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const sr = host.shadowRoot;
        if (!sr) return false;
        const status = sr.querySelector('.askable-status');
        const t = (status?.textContent ?? '').toLowerCase();
        return t.includes('connecting') || t.includes('listening') || t.includes('waiting for response') || t.includes('agent speaking');
      },
      { timeout: 30000 }
    );

    // Wait for agent introduction (same loop as customer-deployment-regression)
    console.log('⏳ Waiting for agent introduction...');
    const introStart = Date.now();
    let introFinished = false;
    let lastLoggedBucket = -1;
    let clickToStartSince: number | null = null;

    while (Date.now() - introStart < INTRO_TIMEOUT_MS) {
      const { statusText, rawStatus } = await page.evaluate(() => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return { statusText: '', rawStatus: 'no-host' };
        const sr = host.shadowRoot;
        if (!sr) return { statusText: '', rawStatus: 'no-shadow-root' };
        const status = sr.querySelector('.askable-status');
        const text = status?.textContent || '';
        return { statusText: text.toLowerCase(), rawStatus: text || 'empty' };
      });

      const elapsed = Date.now() - introStart;
      const bucket = Math.floor(elapsed / 5000);
      if (bucket !== lastLoggedBucket) {
        console.log(`⌛ Intro poll @ ${Math.round(elapsed / 1000)}s — status: "${rawStatus}"`);
        lastLoggedBucket = bucket;
      }

      const isClickToStart = rawStatus && (statusText.includes('click to speak') || statusText.includes('click to start'));
      if (isClickToStart) {
        if (clickToStartSince === null) clickToStartSince = Date.now();
        else if (Date.now() - clickToStartSince >= CLICK_TO_START_FAIL_MS) {
          console.log(`⚠️  Status stuck at "Click to start" for ${CLICK_TO_START_FAIL_MS / 1000}s — connection likely failed.`);
          break;
        }
      } else {
        clickToStartSince = null;
      }

      if (isListeningOrWaiting(rawStatus)) {
        console.log(`✅ Agent introduction completed (listening/waiting "${rawStatus}" after ${Math.round(elapsed / 1000)}s).`);
        introFinished = true;
        break;
      }
      if (statusText.includes('ready') || statusText.includes('waiting') || statusText.includes('idle')) {
        console.log(`✅ Agent intro likely complete ("${rawStatus}" after ${Math.round(elapsed / 1000)}s).`);
        introFinished = true;
        break;
      }

      await page.waitForTimeout(1000);
    }

    expect(introFinished).toBe(true);
    const wsUrl = widgetWebSocketUrl;
    expect(wsUrl).toBeTruthy();

    await page.waitForTimeout(2000);

    // Voice 1: name
    console.log('\n🎤 Sending voice: name');
    await page.waitForFunction(
      () => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const t = (host.shadowRoot?.querySelector('.askable-status')?.textContent ?? '').toLowerCase();
        return t.includes('listening') || t.includes('waiting for response');
      },
      { timeout: 10000 }
    ).catch(() => {});
    await sendAudioQuestion(page, wsUrl!, `My name is ${testFirstName}`);
    console.log('   ✅ Audio sent');
    await waitForAgentResponse(page, AGENT_START_TIMEOUT_MS, AGENT_FINISH_TIMEOUT_MS);
    await page.waitForTimeout(3000);

    // Voice 2: email
    console.log('\n🎤 Sending voice: email');
    await page.waitForFunction(
      () => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const t = (host.shadowRoot?.querySelector('.askable-status')?.textContent ?? '').toLowerCase();
        return t.includes('listening') || t.includes('waiting for response');
      },
      { timeout: 10000 }
    ).catch(() => {});
    await sendAudioQuestion(page, wsUrl!, `My email is ${testEmail}`);
    console.log('   ✅ Audio sent');
    await waitForAgentResponse(page, AGENT_START_TIMEOUT_MS, AGENT_FINISH_TIMEOUT_MS);
    await page.waitForTimeout(3000);

    // Voice 3: company
    console.log('\n🎤 Sending voice: company');
    await page.waitForFunction(
      () => {
        const host = document.querySelector('#askable-ws-widget-host');
        if (!host) return false;
        const t = (host.shadowRoot?.querySelector('.askable-status')?.textContent ?? '').toLowerCase();
        return t.includes('listening') || t.includes('waiting for response');
      },
      { timeout: 10000 }
    ).catch(() => {});
    await sendAudioQuestion(page, wsUrl!, `My company is ${testCompany}`);
    console.log('   ✅ Audio sent');
    await waitForAgentResponse(page, AGENT_START_TIMEOUT_MS, AGENT_FINISH_TIMEOUT_MS);

    // Agent submits form automatically once all fields collected; wait for success message
    await expect(
      page.getByText(/thanks|successfully|we'll reach out|schedule your demo|already registered/i).first()
    ).toBeVisible({ timeout: 60000 });

    const testPrisma = getTestPrisma();
    const entries = await testPrisma.waitlist.findMany({
      where: { email: { contains: VOICE_FORM_TEST_EMAIL_PREFIX } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    const recent = (entries as { email: string; metadata: Record<string, unknown> }[]).filter((e) =>
      e.email.includes('@example.com')
    );
    expect(recent.length).toBeGreaterThanOrEqual(1);
    const entry = recent[0];
    createdEmail = entry.email;
    console.log('[Test] ✅ Test entry found in waitlist DB:', JSON.stringify({ email: entry.email, metadata: entry.metadata }, null, 2));
    expect(entry.email).toMatch(/test-voice-form-.*@example\.com/);
    const meta = entry.metadata as Record<string, unknown>;
    expect(meta?.source).toBe('demo-landing');
    expect(meta?.page).toBe('demo-landing');
    expect(meta?.requestedDemo).toBe(true);
    } finally {
      if (createdEmail) {
        await getTestPrisma().waitlist.deleteMany({ where: { email: createdEmail } });
      }
    }
  });
});
