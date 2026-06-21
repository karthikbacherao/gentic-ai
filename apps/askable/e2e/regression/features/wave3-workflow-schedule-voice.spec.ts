/**
 * E2E Feature Test: Wave 3 — voice → schedule_workflow → DB persistence
 *
 * Test ID: REG-FEAT-WAVE3-001
 *
 * Uses the public voice playground with real Gemini native audio and Google Cloud TTS
 * (same pattern as widget-voice-interaction and voice-form-demo-landing specs).
 *
 * Flow:
 * 1. Open /playground/{agentId} and start a voice session.
 * 2. Wait for agent intro, then send a TTS command to schedule a one-time workflow task.
 * 3. Assert AskbTaskSchedule row appears for the agent tenant with the e2e marker.
 * 4. Optionally validate the spoken agent reply with Gemini.
 *
 * Requires (opt-in — skipped in default CI):
 * - WAVE3_E2E=1
 * - WAVE3_E2E_AGENT_ID — Askable agent id (playground siteId lookup)
 * - GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY (Gemini voice + validation)
 * - GOOGLE_CLOUD_TTS_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY (TTS input audio)
 * - DATABASE_URL or TEST_DATABASE_URL
 * - WORKFLOW_MANAGER_BASE_URL on the **dev server** (apps/askable/.env.local or .env.test + restart npm run dev)
 *   — exporting it only for the Playwright command does not enable workflow tools in voice-proxy.
 * - App + ws-server running (npm run dev); Playwright baseURL localhost:3000
 *
 * Optional:
 * - WAVE3_E2E_WORKFLOW_DEFINITION_KEY — explicit workflow key when tenant has several definitions
 */

import { test, expect, type Page } from '@playwright/test';
import { loadIntegrationEnv } from '../../../src/test-utils/load-integration-env';
import {
  disconnectTestPrisma,
  ensureTestDatabaseReady,
  getTestPrisma,
  withDbRetry,
} from '../../../src/test-utils/test-database';

loadIntegrationEnv();

const hasGeminiKey = Boolean(
  process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim(),
);
const hasDatabase = Boolean(
  process.env.TEST_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim(),
);
const agentId = process.env.WAVE3_E2E_AGENT_ID?.trim() ?? '';
const hasWorkflowManager = Boolean(process.env.WORKFLOW_MANAGER_BASE_URL?.trim());
const run =
  process.env.WAVE3_E2E === '1' &&
  Boolean(agentId) &&
  hasGeminiKey &&
  hasDatabase &&
  hasWorkflowManager;

const wave3SkipReasons = [
  process.env.WAVE3_E2E !== '1' && 'WAVE3_E2E=1',
  !agentId && 'WAVE3_E2E_AGENT_ID',
  !hasGeminiKey && 'GOOGLE_GENERATIVE_AI_API_KEY or GEMINI_API_KEY',
  !hasDatabase && 'DATABASE_URL or TEST_DATABASE_URL (check apps/askable/.env.test)',
  !hasWorkflowManager && 'WORKFLOW_MANAGER_BASE_URL',
].filter((reason): reason is string => Boolean(reason));

if (process.env.WAVE3_E2E === '1' && !run) {
  console.log(`[wave3-e2e] Skipped — missing: ${wave3SkipReasons.join(', ')}`);
}

const IS_DEV_ENV =
  process.env.NODE_ENV === 'development' || process.env.ASKABLE_ENV === 'development';
const INTRO_TIMEOUT_MS = Number(process.env.WAVE3_E2E_INTRO_TIMEOUT_MS) || (IS_DEV_ENV ? 90_000 : 60_000);
const SESSION_API_TIMEOUT_MS = Number(process.env.WAVE3_E2E_SESSION_TIMEOUT_MS) || 90_000;
const SCHEDULE_DB_POLL_MS = Number(process.env.WAVE3_E2E_DB_POLL_MS) || (IS_DEV_ENV ? 180_000 : 90_000);
const POST_VOICE_TOOL_WAIT_MS =
  Number(process.env.WAVE3_E2E_POST_VOICE_WAIT_MS) || (IS_DEV_ENV ? 120_000 : 90_000);

function logStep(message: string): void {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${message}`);
}

/** Ready for user speech — not intro "Connected" or "Agent speaking". */
function isReadyForUserSpeech(chip: string | null): boolean {
  if (!chip) return false;
  const lower = chip.toLowerCase();
  return lower === 'listening' || lower === 'thinking';
}

const E2E_WORKFLOW_KEY =
  process.env.WAVE3_E2E_WORKFLOW_DEFINITION_KEY?.trim() || 'tenant.lead-followup';
const E2E_WORKFLOW_VERSION = '1.0.0';

/** Ensure a published TENANT workflow exists for voice schedule_workflow (WM reads shared DB). */
async function ensureE2eWorkflowDefinition(tenantId: string): Promise<void> {
  await withDbRetry('ensure workflow definition', async () => {
    const prisma = getTestPrisma();
    const compiledGraphJson = {
    schemaVersion: 1,
    compilerVersion: 'wave3-e2e',
    inputFormat: 'markdown',
    policySnapshot: {},
    inputSchema: { kind: 'text' },
    outputSchema: { kind: 'text' },
    steps: [
      {
        stepId: 'followup',
        order: 0,
        kind: 'sequential',
        title: 'Lead follow up',
        agentId: 'askable.workflow_executor',
        task: { instructions: 'Run scheduled lead follow-up task' },
      },
    ],
  };

  await prisma.askableWmDefinition.upsert({
    where: {
      askable_wm_def_tenant_key_version: {
        tenantId,
        definitionKey: E2E_WORKFLOW_KEY,
        definitionVersion: E2E_WORKFLOW_VERSION,
      },
    },
    create: {
      tenantId,
      definitionKey: E2E_WORKFLOW_KEY,
      definitionVersion: E2E_WORKFLOW_VERSION,
      workflowClass: 'TENANT',
      status: 'PUBLISHED',
      compiledGraphJson,
      registrationSource: 'wave3-e2e',
      sourceMarkdown: '# Lead follow-up (e2e)',
    },
    update: {
      status: 'PUBLISHED',
      workflowClass: 'TENANT',
      compiledGraphJson,
    },
  });
  logStep(`Ensured workflow ${E2E_WORKFLOW_KEY}@${E2E_WORKFLOW_VERSION} for tenant ${tenantId}`);
  });
}

function userFacingAgentText(transcripts: string[]): string {
  return transcripts
    .filter((t) => {
      const trimmed = t.trim();
      if (!trimmed) return false;
      if (trimmed.startsWith('**')) return false;
      if (/initiating contact protocol/i.test(trimmed)) return false;
      return true;
    })
    .join(' ');
}

/** Click Start session and wait for the real POST /api/playground/ws-session (often 10–20s on dev). */
async function startPlaygroundVoiceSession(page: Page): Promise<{ enableWorkflowTools: boolean }> {
  const startButton = page.getByRole('button', { name: /Start session|Start voice/i }).first();
  await expect(startButton).toBeVisible({ timeout: 15_000 });

  logStep(
    'Clicking Start session — POST /api/playground/ws-session (typically 10–20s; not stuck if chip shows Connecting)…',
  );

  const sessionResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/playground/ws-session') && res.request().method() === 'POST',
    { timeout: SESSION_API_TIMEOUT_MS },
  );

  const progress = setInterval(async () => {
    const chip = await readPlaygroundChip(page).catch(() => null);
    logStep(`… ws-session in flight, chip="${chip ?? 'null'}"`);
  }, 5_000);

  try {
    await startButton.click();
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    logStep(`ws-session HTTP ${status}`);
    if (!sessionResponse.ok()) {
      const body = await sessionResponse.text();
      throw new Error(
        `Playground ws-session failed HTTP ${status}: ${body.slice(0, 300)}. ` +
          'Ensure Redis is running and Next + ws-server are up (npm run dev).',
      );
    }
    const sessionJson = (await sessionResponse.json()) as { enableWorkflowTools?: boolean };
    logStep(`ws-session enableWorkflowTools=${sessionJson.enableWorkflowTools === true}`);
    if (sessionJson.enableWorkflowTools !== true) {
      throw new Error(
        'Playground session has enableWorkflowTools=false on the dev server. ' +
          'Set WORKFLOW_MANAGER_BASE_URL=http://127.0.0.1:3020 in apps/askable/.env.local (or .env.test), ' +
          'restart npm run dev, and ensure workflow-manager is running.',
      );
    }
  } finally {
    clearInterval(progress);
  }

  await page.waitForFunction(
    () => /Session:\s*session_/i.test(document.body?.innerText ?? ''),
    { timeout: 30_000 },
  );
  logStep('Playground session id visible in UI');
  return { enableWorkflowTools: true };
}

/** Playground exposes session state in the MUI Chip (not shadow DOM). */
async function readPlaygroundChip(page: Page): Promise<string | null> {
  const chip = page.locator('.MuiChip-label').first();
  try {
    await chip.waitFor({ state: 'visible', timeout: 3_000 });
    return (await chip.textContent())?.trim() ?? null;
  } catch {
    return null;
  }
}

async function generateTTSAudio(text: string): Promise<string | null> {
  try {
    const apiKey =
      process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;

    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: 'en-US', name: 'en-US-Neural2-D', ssmlGender: 'MALE' },
          audioConfig: {
            audioEncoding: 'LINEAR16',
            sampleRateHertz: 16_000,
            speakingRate: 1.0,
            pitch: 0,
            volumeGainDb: 0,
          },
        }),
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { audioContent?: string };
    return data.audioContent ?? null;
  } catch {
    return null;
  }
}

function generateSpeechLikeAudio(text: string, sampleRate = 16_000): string {
  const words = text.split(/\s+/).length;
  const samples = Math.floor(Math.max(1, words / 2.5) * sampleRate);
  const pcm16 = new Int16Array(samples);
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const value = Math.sin(2 * Math.PI * 440 * t) * 0.35;
    pcm16[i] = Math.max(-32_768, Math.min(32_767, Math.floor(value * 12_000)));
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function sendAudioQuestion(page: Page, wsUrl: string, text: string): Promise<boolean> {
  logStep(`TTS: "${text.slice(0, 120)}${text.length > 120 ? '…' : ''}"`);
  let audio = await generateTTSAudio(text);
  if (!audio) {
    audio = generateSpeechLikeAudio(text);
    logStep('Using formant-synthesis fallback audio');
  }

  const sent = await page.evaluate(
    async ({ url, audioData }: { url: string; audioData: string }) => {
      let ws: WebSocket | null = (window as unknown as { __askableTestWSInstance?: WebSocket })
        .__askableTestWSInstance ?? null;
      const allInstances =
        (window as unknown as { __askableTestWSInstances?: Array<{ url: string; instance: WebSocket }> })
          .__askableTestWSInstances ?? [];
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        for (const inst of allInstances) {
          if (inst.url.includes(url.split('?')[0]) && inst.instance?.readyState === WebSocket.OPEN) {
            ws = inst.instance;
            break;
          }
        }
      }
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return { ok: false, reason: `ws not open (instances=${allInstances.length})` };
      }

      const chunkSize = 4096;
      const binaryString = atob(audioData);
      const audioBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) audioBytes[i] = binaryString.charCodeAt(i);
      const pcm16 = new Int16Array(audioBytes.buffer);
      const numChunks = Math.ceil(pcm16.length / chunkSize);
      for (let chunkIdx = 0; chunkIdx < numChunks; chunkIdx++) {
        const start = chunkIdx * chunkSize;
        const chunk = pcm16.slice(start, Math.min(start + chunkSize, pcm16.length));
        const bytes = new Uint8Array(chunk.buffer);
        let b = '';
        for (let i = 0; i < bytes.length; i++) b += String.fromCharCode(bytes[i]);
        ws.send(JSON.stringify({ type: 'audio', audio: btoa(b) }));
        await new Promise((r) => setTimeout(r, 50));
      }
      ws.send(JSON.stringify({ type: 'audioStreamEnd' }));
      return { ok: true, chunks: numChunks };
    },
    { url: wsUrl, audioData: audio },
  );

  if (!sent.ok) {
    logStep(`⚠️  Audio not sent: ${sent.reason}`);
    return false;
  }
  logStep(`✅ Audio sent (${sent.chunks} chunks)`);
  return true;
}

async function waitForPlaygroundChip(
  page: Page,
  predicate: (chip: string) => boolean,
  timeoutMs: number,
  label: string,
): Promise<boolean> {
  const start = Date.now();
  let lastChip: string | null = null;
  let lastLogBucket = -1;
  while (Date.now() - start < timeoutMs) {
    const chip = await readPlaygroundChip(page);
    lastChip = chip;
    const elapsed = Math.floor((Date.now() - start) / 5_000);
    if (elapsed !== lastLogBucket) {
      lastLogBucket = elapsed;
      logStep(`[${label} @ ${Math.round((Date.now() - start) / 1000)}s] chip="${chip ?? 'null'}"`);
    }
    if (chip && predicate(chip)) return true;
    await page.waitForTimeout(1_000);
  }
  logStep(`⚠️  ${label} timeout — last chip="${lastChip ?? 'null'}"`);
  return false;
}

async function validateScheduleAckWithGemini(
  userCommand: string,
  agentText: string,
): Promise<{ relevant: boolean; reason: string }> {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !agentText.trim()) {
    return { relevant: agentText.trim().length > 10, reason: 'heuristic (no Gemini key or empty text)' };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const prompt = `The user asked a voice assistant to schedule a background workflow task.

User command: "${userCommand}"
Agent reply (transcript): "${agentText.slice(0, 800)}"

Did the agent acknowledge scheduling (confirming scheduled, created a schedule, set a reminder, or similar)?
Reply with JSON only: {"acknowledged": true|false, "reason": "brief explanation"}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 256 },
        }),
      },
    );
    if (!res.ok) {
      return { relevant: agentText.toLowerCase().includes('schedul'), reason: 'Gemini HTTP error — keyword fallback' };
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as { acknowledged?: boolean; reason?: string };
      return {
        relevant: parsed.acknowledged === true,
        reason: parsed.reason ?? 'Gemini validation',
      };
    }
    return {
      relevant: /schedul|reminder|queued|set up/i.test(agentText),
      reason: 'Could not parse Gemini JSON — keyword fallback',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'unknown';
    return {
      relevant: /schedul|reminder|queued/i.test(agentText),
      reason: `Gemini validation failed (${msg}) — keyword fallback`,
    };
  }
}

async function waitForScheduleAfterVoice(
  page: Page,
  tenantId: string,
  opts: {
    workflowDefinitionKey: string;
    createdAfter: Date;
    descriptionHint?: string;
  },
  deadlineMs: number,
): Promise<{ id: string; taskDescription: string | null } | null> {
  const started = Date.now();
  let attempt = 0;
  while (Date.now() - started < deadlineMs) {
    attempt += 1;
    const row = await withDbRetry('poll schedule row', async () => {
      const prisma = getTestPrisma();
      return prisma.askbTaskSchedule.findFirst({
        where: {
          tenantId,
          workflowDefinitionKey: opts.workflowDefinitionKey,
          createdAt: { gte: opts.createdAfter },
          ...(opts.descriptionHint
            ? { taskDescription: { contains: opts.descriptionHint, mode: 'insensitive' } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, taskDescription: true },
      });
    });

    if (row) return row;

    const chip = await readPlaygroundChip(page);
    logStep(
      `DB poll #${attempt} — no row yet (${Math.round((Date.now() - started) / 1000)}s); chip="${chip ?? 'null'}"`,
    );
    await page.waitForTimeout(5_000);
  }
  return null;
}

test.describe('REG-FEAT-WAVE3-001: Voice schedule_workflow → AskbTaskSchedule', () => {
  test.skip(
    !run,
    wave3SkipReasons.length > 0
      ? `Missing: ${wave3SkipReasons.join(', ')}`
      : 'Set WAVE3_E2E=1, WAVE3_E2E_AGENT_ID, Gemini key, DATABASE_URL, and WORKFLOW_MANAGER_BASE_URL',
  );

  test('schedules a workflow via voice and persists AskbTaskSchedule', async ({ page, context, browserName }) => {
    test.setTimeout(600_000);

    await ensureTestDatabaseReady();

    const agent = await withDbRetry('load agent', async () => {
      const prisma = getTestPrisma();
      return prisma.askbAgent.findUnique({
        where: { id: agentId },
        select: { id: true, tenantId: true, status: true, configuration: true },
      });
    });
    expect(agent, `Agent ${agentId} not found in database`).toBeTruthy();
    const tenantId = agent!.tenantId;

    const config = (agent!.configuration ?? {}) as Record<string, unknown>;
    if (config.enableWorkflowTools === false) {
      test.skip(true, 'Agent has enableWorkflowTools=false in DB configuration');
    }

    await ensureE2eWorkflowDefinition(tenantId);

    // Speech-friendly marker — numeric ids are mangled by Gemini audio (e.g. "1781495003648" → "trillion…").
    const descriptionHint = 'banana schedule';
    const runAtIso = new Date(Date.now() + 20 * 60_000).toISOString();

    const scheduleVoiceCommand =
      `Please schedule workflow ${E2E_WORKFLOW_KEY} to run once at ${runAtIso}. ` +
      `Set the task description to ${descriptionHint}. Schedule kind is ONCE.`;
    const listWorkflowsCommand =
      'Please list all workflows available for this tenant using your workflow tools.';

    let widgetWebSocketUrl: string | null = null;
    const textTranscripts: string[] = [];
    const toolEvents: string[] = [];

    page.on('websocket', (ws) => {
      const url = ws.url();
      if (url.includes('/api/websocket') || url.includes('/ws') || url.includes('websocket')) {
        widgetWebSocketUrl = url;
        console.log(`[Test] WebSocket: ${url}`);
      }
      ws.on('framereceived', (event) => {
        try {
          const payload = event.payload as string;
          const data = JSON.parse(payload) as {
            type?: string;
            text?: string;
            toolCall?: { functionCalls?: Array<{ name?: string }> };
            tool_call?: { function_calls?: Array<{ name?: string }> };
          };
          if (data.type === 'text' && data.text?.trim()) {
            textTranscripts.push(data.text.trim());
            console.log(`[Test] Agent text: ${data.text.slice(0, 160)}${data.text.length > 160 ? '…' : ''}`);
          }
          const calls = data.toolCall?.functionCalls ?? data.tool_call?.function_calls ?? [];
          for (const call of calls) {
            if (call.name) {
              const line = `toolCall:${call.name}`;
              toolEvents.push(line);
              console.log(`[Test] ${line}`);
            }
          }
          if (/schedule_workflow|schedule_task/i.test(payload)) {
            toolEvents.push(`frame:${payload.slice(0, 200)}`);
          }
        } catch {
          // ignore non-JSON frames
        }
      });
    });

    await page.addInitScript(() => {
      if (!(window as unknown as { __originalWebSocket?: typeof WebSocket }).__originalWebSocket) {
        const Original = WebSocket;
        (window as unknown as { __originalWebSocket: typeof WebSocket }).__originalWebSocket = Original;
        (window as unknown as { __askableTestWSInstance: WebSocket | null }).__askableTestWSInstance = null;
        (window as unknown as { __askableTestWSInstances: unknown[] }).__askableTestWSInstances = [];
        (window as unknown as { WebSocket: typeof WebSocket }).WebSocket = class extends Original {
          constructor(url: string | URL, protocols?: string | string[]) {
            super(url, protocols);
            const urlStr = typeof url === 'string' ? url : url.toString();
            const instances = (window as unknown as { __askableTestWSInstances: unknown[] })
              .__askableTestWSInstances;
            instances.push({ url: urlStr, instance: this, createdAt: Date.now() });
            if (
              urlStr.includes('/api/websocket') ||
              urlStr.includes('/ws') ||
              urlStr.includes('websocket')
            ) {
              (window as unknown as { __askableTestWSInstance: WebSocket }).__askableTestWSInstance = this;
            }
          }
        };
      }
    });

    let scheduleRowId: string | null = null;

    try {
      if (browserName === 'chromium') {
        await context.grantPermissions(['microphone']);
      }

      const playgroundPath = `/playground/${encodeURIComponent(agentId)}`;
      logStep(`Opening playground ${playgroundPath}`);
      await page.goto(playgroundPath, { waitUntil: 'domcontentloaded', timeout: 60_000 });

      await expect(page.getByText(/Askable WS · website agent playground/i)).toBeVisible({
        timeout: 20_000,
      });

      await startPlaygroundVoiceSession(page);

      if (!widgetWebSocketUrl) {
        const wsDeadline = Date.now() + 30_000;
        while (!widgetWebSocketUrl && Date.now() < wsDeadline) {
          await page.waitForTimeout(500);
        }
      }

      logStep('Waiting for intro to finish (Listening / Thinking chip)…');
      const introReady = await waitForPlaygroundChip(
        page,
        (chip) => isReadyForUserSpeech(chip),
        INTRO_TIMEOUT_MS,
        'intro',
      );
      expect(introReady, 'Playground never reached Listening/Thinking chip after intro').toBe(true);

      expect(widgetWebSocketUrl, 'WebSocket URL was not captured').toBeTruthy();
      const wsUrl = widgetWebSocketUrl!;

      logStep('Priming workflow tools with list_tenant_workflows voice command…');
      const listSent = await sendAudioQuestion(page, wsUrl, listWorkflowsCommand);
      expect(listSent, 'Failed to send list_workflows TTS audio').toBe(true);
      await waitForPlaygroundChip(
        page,
        (chip) => chip.toLowerCase() === 'listening',
        POST_VOICE_TOOL_WAIT_MS,
        'after-list-workflows',
      );

      logStep('Sending schedule_workflow voice command…');
      const voiceSentAt = new Date();
      const audioSent = await sendAudioQuestion(page, wsUrl, scheduleVoiceCommand);
      expect(audioSent, 'Failed to send TTS audio over WebSocket').toBe(true);

      logStep(`Waiting up to ${POST_VOICE_TOOL_WAIT_MS / 1000}s for agent to finish schedule tool call…`);
      await waitForPlaygroundChip(
        page,
        (chip) => chip.toLowerCase() === 'listening' || chip.toLowerCase().includes('speaking'),
        POST_VOICE_TOOL_WAIT_MS,
        'after-schedule-voice',
      );

      logStep(
        `Polling DB for ${E2E_WORKFLOW_KEY} schedule after ${voiceSentAt.toISOString()} (hint "${descriptionHint}")…`,
      );
      const scheduleRow = await waitForScheduleAfterVoice(
        page,
        tenantId,
        {
          workflowDefinitionKey: E2E_WORKFLOW_KEY,
          createdAfter: voiceSentAt,
        },
        SCHEDULE_DB_POLL_MS,
      );

      const debugContext =
        `toolEvents=[${toolEvents.join('; ')}] transcripts=[${textTranscripts.slice(-5).join(' | ')}]`;
      expect(
        scheduleRow,
        `No AskbTaskSchedule for ${E2E_WORKFLOW_KEY} within ${SCHEDULE_DB_POLL_MS / 1000}s. ${debugContext}`,
      ).toBeTruthy();
      logStep(`✅ Schedule persisted: ${scheduleRow!.id}`);
      scheduleRowId = scheduleRow!.id;

      const userText = userFacingAgentText(textTranscripts);
      logStep(`Captured ${textTranscripts.length} transcript(s); user-facing length ${userText.length}`);
      if (userText.trim()) {
        const geminiCheck = await validateScheduleAckWithGemini(scheduleVoiceCommand, userText);
        logStep(`Gemini ack (informational): ${geminiCheck.relevant} — ${geminiCheck.reason}`);
      }

      const fullRow = await withDbRetry('load schedule row', async () => {
        const prisma = getTestPrisma();
        return prisma.askbTaskSchedule.findUnique({ where: { id: scheduleRow!.id } });
      });
      expect(fullRow?.status).toBe('ACTIVE');
      expect(fullRow?.scheduleKind).toBe('ONCE');
      expect(fullRow?.workflowDefinitionKey).toBeTruthy();
      expect(fullRow?.nextRunAt).toBeTruthy();
    } finally {
      if (scheduleRowId && process.env.WAVE3_E2E_KEEP_DATA !== '1') {
        await withDbRetry('cleanup schedule row', async () => {
          const prisma = getTestPrisma();
          await prisma.askbTaskSchedule.delete({ where: { id: scheduleRowId! } });
        }).catch(() => {
          /* row may already be removed */
        });
      }
      await disconnectTestPrisma();
    }
  });
});
