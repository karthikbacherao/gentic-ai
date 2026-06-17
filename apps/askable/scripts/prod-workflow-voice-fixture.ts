/**
 * Prod fixture: sign up user → register workflow → create agent → voice list/schedule test.
 * Leaves all created data in place for manual retry.
 *
 * Usage:
 *   cd apps/askable
 *   ASKABLE_AUDIT_ENV=production ASKABLE_BASE_URL=https://askable.gentic.in \
 *     npx tsx scripts/prod-workflow-voice-fixture.ts
 *
 * Env:
 *   ASKABLE_BASE_URL          (default https://askable.gentic.in)
 *   ASKABLE_AUDIT_ENV         loads .env.<name> for DATABASE_URL + WM (default development)
 *   FIXTURE_EMAIL             optional fixed email (default wf-fixture-<epoch>@gentic.in)
 *   FIXTURE_PASSWORD          optional password
 *   FIXTURE_SKIP_VOICE=1      setup + diagnostics only (no Playwright)
 *   WORKFLOW_DEFINITION_KEY   default tenant.lead-followup
 *   GOOGLE_CLOUD_TTS_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY — for voice TTS
 */
import fs from 'fs';
import path from 'path';
import { config } from 'dotenv';
import { chromium, type Page } from 'playwright';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const ASKABLE_BASE_URL = (
  process.env.ASKABLE_BASE_URL?.trim() || 'https://askable.gentic.in'
).replace(/\/+$/, '');
const RUN_ID = process.env.FIXTURE_RUN_ID?.trim() || String(Date.now());
const FIXTURE_EMAIL =
  process.env.FIXTURE_EMAIL?.trim() || `wf-fixture-${RUN_ID}@gentic.in`;
const FIXTURE_PASSWORD =
  process.env.FIXTURE_PASSWORD?.trim() || `Wf-Fixture-${RUN_ID}!Aa1`;
const FIXTURE_NAME = process.env.FIXTURE_NAME?.trim() || 'Workflow Voice Fixture User';
const WORKFLOW_DEFINITION_KEY =
  process.env.WORKFLOW_DEFINITION_KEY?.trim() || 'tenant.lead-followup';
const WORKFLOW_DEFINITION_VERSION = '1.0.0';
const AGENT_ID = `wf-fixture-${RUN_ID}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
const SKIP_VOICE = process.env.FIXTURE_SKIP_VOICE === '1';

const FIXTURE_DIR = path.join(__dirname, 'fixtures');
const FIXTURE_PATH = path.join(FIXTURE_DIR, 'latest-workflow-voice-fixture.json');

const COMPILED_WORKFLOW_GRAPH = {
  schemaVersion: 1,
  compilerVersion: 'prod-workflow-fixture',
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

const WORKFLOW_SOURCE = `# Lead follow-up (fixture)

## Trigger
When a lead is captured on the website.

## Steps
1. Summarize the conversation.
2. Notify the sales team.
`;

function log(message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
}

async function httpJson<T>(
  urlPath: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.token) {
    headers.Authorization = `Bearer ${init.token}`;
  }
  const res = await fetch(`${ASKABLE_BASE_URL}${urlPath}`, {
    ...init,
    headers,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${urlPath} HTTP ${res.status}: ${JSON.stringify(json).slice(0, 500)}`,
    );
  }
  return json;
}

async function signUp(): Promise<{
  tenantId: string;
  userId: string;
  accessToken: string;
}> {
  log('Signing up new user…');
  const signup = await httpJson<{
    success?: boolean;
    user?: { id: string; tenantId: string; email: string };
    session?: { access_token?: string };
    error?: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: FIXTURE_EMAIL,
      password: FIXTURE_PASSWORD,
      name: FIXTURE_NAME,
    }),
  });

  if (!signup.success || !signup.user?.id || !signup.user.tenantId) {
    throw new Error(`Signup failed: ${JSON.stringify(signup)}`);
  }

  let accessToken = signup.session?.access_token?.trim() ?? '';
  if (!accessToken) {
    log('No session from signup — trying login…');
    const login = await httpJson<{
      success?: boolean;
      session?: { access_token?: string };
      error?: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: FIXTURE_EMAIL, password: FIXTURE_PASSWORD }),
    });
    accessToken = login.session?.access_token?.trim() ?? '';
  }

  if (!accessToken) {
    throw new Error(
      'No access_token (Supabase email confirmation may be required on this environment).',
    );
  }

  return {
    tenantId: signup.user.tenantId,
    userId: signup.user.id,
    accessToken,
  };
}

async function registerWorkflow(token: string): Promise<void> {
  log(`Registering workflow ${WORKFLOW_DEFINITION_KEY}@${WORKFLOW_DEFINITION_VERSION}…`);
  const result = await httpJson<{ success?: boolean; error?: string }>(
    '/api/askable/admin/workflows',
    {
      method: 'POST',
      token,
      body: JSON.stringify({
        action: 'register',
        definitionKey: WORKFLOW_DEFINITION_KEY,
        definitionVersion: WORKFLOW_DEFINITION_VERSION,
        workflowSource: WORKFLOW_SOURCE,
        status: 'PUBLISHED',
        compile: false,
        compiledGraphJson: COMPILED_WORKFLOW_GRAPH,
      }),
    },
  );
  if (result.success === false) {
    throw new Error(`Workflow register failed: ${JSON.stringify(result)}`);
  }
}

async function createAgent(
  token: string,
  tenantId: string,
  userId: string,
): Promise<string> {
  log(`Creating playground agent ${AGENT_ID}…`);
  const result = await httpJson<{
    success?: boolean;
    data?: { id: string };
    error?: string;
  }>(
    '/api/create-agent',
    {
      method: 'POST',
      token,
      body: JSON.stringify({
        id: AGENT_ID,
        name: 'Workflow Voice Fixture Agent',
        tenantId,
        userId,
        type: 'qna',
        status: 'active',
        configuration: {
          systemPrompt:
            'You are a helpful assistant. When asked about workflows, use list_tenant_workflows. ' +
            'When asked to schedule, use schedule_workflow with the exact definition key provided.',
          languageCode: 'en',
          enableWorkflowTools: true,
        },
      }),
    },
  );
  const agentId = result.data?.id ?? AGENT_ID;
  if (!agentId) {
    throw new Error(`Agent create failed: ${JSON.stringify(result)}`);
  }
  return agentId;
}

async function diagnoseWorkflowListing(tenantId: string): Promise<void> {
  const { default: prisma } = await import('@repo/database');
  const { filterTenantWorkflowDefinitions } = await import('@/lib/admin/tenant-workflows');
  const { listTenantWorkflowDefinitions } = await import('@/lib/workflow/workflow-manager-client');
  const { workflowManagerAuthHeaders, workflowManagerBaseUrl } = await import(
    '@/lib/admin/service-urls'
  );

  const dbRows = await prisma.askableWmDefinition.findMany({
    where: { tenantId, workflowClass: 'TENANT', status: 'PUBLISHED' },
    select: { definitionKey: true, definitionVersion: true, status: true },
    orderBy: [{ definitionKey: 'asc' }, { definitionVersion: 'desc' }],
  });

  let wmFiltered: Array<{ definitionKey: string; definitionVersion: string }> = [];
  const wmBase = workflowManagerBaseUrl();
  if (wmBase) {
    const res = await fetch(`${wmBase}/api/v1/definitions`, {
      headers: workflowManagerAuthHeaders(),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        definitions?: Array<{ tenantId?: string; definitionKey: string; definitionVersion: string }>;
      };
      wmFiltered = filterTenantWorkflowDefinitions(
        (json.definitions ?? []).filter((d) => d.tenantId === tenantId),
      ).map((d) => ({
        definitionKey: d.definitionKey,
        definitionVersion: d.definitionVersion,
      }));
    }
  }

  const runtimeList = await listTenantWorkflowDefinitions(tenantId);

  log('=== Workflow listing diagnostics ===');
  console.log('DB (tenant PUBLISHED):', dbRows);
  console.log('WM GET /definitions (filtered):', wmFiltered);
  console.log('listTenantWorkflowDefinitions():', runtimeList);
}

async function generateTTSAudio(text: string): Promise<string | null> {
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
        audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 16_000 },
      }),
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { audioContent?: string };
  return data.audioContent ?? null;
}

async function sendAudioOverWs(page: Page, text: string): Promise<boolean> {
  let audio = await generateTTSAudio(text);
  if (!audio) {
    log('TTS unavailable — skipping audio send');
    return false;
  }

  return page.evaluate(async (audioData: string) => {
    const ws = (window as unknown as { __askableTestWSInstance?: WebSocket }).__askableTestWSInstance;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;

    const binaryString = atob(audioData);
    const audioBytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) audioBytes[i] = binaryString.charCodeAt(i);
    const pcm16 = new Int16Array(audioBytes.buffer);
    const chunkSize = 4096;
    for (let start = 0; start < pcm16.length; start += chunkSize) {
      const chunk = pcm16.slice(start, Math.min(start + chunkSize, pcm16.length));
      const bytes = new Uint8Array(chunk.buffer);
      let b = '';
      for (let i = 0; i < bytes.length; i++) b += String.fromCharCode(bytes[i]);
      ws.send(JSON.stringify({ type: 'audio', audio: btoa(b) }));
      await new Promise((r) => setTimeout(r, 50));
    }
    ws.send(JSON.stringify({ type: 'audioStreamEnd' }));
    return true;
  }, audio);
}

async function runVoicePlayground(agentId: string, tenantId: string): Promise<void> {
  const hasTts =
    Boolean(process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim()) ||
    Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) ||
    Boolean(process.env.GEMINI_API_KEY?.trim());
  if (!hasTts) {
    log('Skipping voice (no TTS API key). Set GOOGLE_CLOUD_TTS_API_KEY or GEMINI key.');
    return;
  }

  const descriptionHint = 'mango schedule';
  const runAtIso = new Date(Date.now() + 25 * 60_000).toISOString();
  const listCommand = 'Please list all workflows available for this tenant using your workflow tools.';
  const scheduleCommand =
    `Please schedule workflow ${WORKFLOW_DEFINITION_KEY} to run once at ${runAtIso}. ` +
    `Set the task description to ${descriptionHint}. Schedule kind is ONCE.`;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.grantPermissions(['microphone']);
  const page = await context.newPage();

  const transcripts: string[] = [];
  page.on('websocket', (ws) => {
    ws.on('framereceived', (event) => {
      try {
        const data = JSON.parse(event.payload as string) as { type?: string; text?: string };
        if (data.type === 'text' && data.text?.trim()) {
          transcripts.push(data.text.trim());
          log(`Agent: ${data.text.slice(0, 140)}${data.text.length > 140 ? '…' : ''}`);
        }
      } catch {
        // ignore
      }
    });
  });

  await page.addInitScript(() => {
    const Original = WebSocket;
    (window as unknown as { __askableTestWSInstance: WebSocket | null }).__askableTestWSInstance =
      null;
    (window as unknown as { WebSocket: typeof WebSocket }).WebSocket = class extends Original {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        const urlStr = typeof url === 'string' ? url : url.toString();
        if (urlStr.includes('/api/websocket') || urlStr.includes('websocket')) {
          (window as unknown as { __askableTestWSInstance: WebSocket }).__askableTestWSInstance =
            this;
        }
      }
    };
  });

  try {
    const playgroundUrl = `${ASKABLE_BASE_URL}/playground/${encodeURIComponent(agentId)}`;
    log(`Opening ${playgroundUrl}`);
    await page.goto(playgroundUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 });

    const startButton = page.getByRole('button', { name: /Start session|Start voice/i }).first();
    await startButton.waitFor({ state: 'visible', timeout: 30_000 });
    await startButton.click();

    await page.waitForFunction(
      () => /Session:\s*session_/i.test(document.body?.innerText ?? ''),
      { timeout: 120_000 },
    );
    log('Voice session started — waiting for Listening chip…');
    await page.waitForFunction(
      () => {
        const chip = document.querySelector('.MuiChip-label')?.textContent?.trim().toLowerCase();
        return chip === 'listening' || chip === 'thinking';
      },
      { timeout: 120_000 },
    );

    log('Sending list_workflows voice command…');
    await sendAudioOverWs(page, listCommand);
    await page.waitForTimeout(25_000);

    log('Sending schedule_workflow voice command…');
    const voiceSentAt = new Date();
    await sendAudioOverWs(page, scheduleCommand);
    await page.waitForTimeout(45_000);

    const { default: prisma } = await import('@repo/database');
    const schedule = await prisma.askbTaskSchedule.findFirst({
      where: {
        tenantId,
        workflowDefinitionKey: WORKFLOW_DEFINITION_KEY,
        createdAt: { gte: voiceSentAt },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (schedule) {
      log(`✅ Schedule persisted: ${schedule.id} (${schedule.taskDescription ?? ''})`);
    } else {
      log('⚠️ No AskbTaskSchedule row found after voice (check transcripts / tool errors)');
      console.log('Transcripts:', transcripts.slice(-8));
    }
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  log(`Askable base: ${ASKABLE_BASE_URL}`);
  log(`Email: ${FIXTURE_EMAIL}`);

  const { tenantId, userId, accessToken } = await signUp();
  await registerWorkflow(accessToken);
  const agentId = await createAgent(accessToken, tenantId, userId);
  await diagnoseWorkflowListing(tenantId);

  const fixture = {
    createdAt: new Date().toISOString(),
    askableBaseUrl: ASKABLE_BASE_URL,
    email: FIXTURE_EMAIL,
    password: FIXTURE_PASSWORD,
    tenantId,
    userId,
    agentId,
    workflowDefinitionKey: WORKFLOW_DEFINITION_KEY,
    workflowDefinitionVersion: WORKFLOW_DEFINITION_VERSION,
    playgroundUrl: `${ASKABLE_BASE_URL}/playground/${agentId}`,
    dashboardWorkflowsUrl: `${ASKABLE_BASE_URL}/askable/workflows`,
    dashboardSchedulesUrl: `${ASKABLE_BASE_URL}/askable/schedules`,
    loginUrl: `${ASKABLE_BASE_URL}/login`,
    voiceE2eCommand:
      `WAVE3_E2E=1 WAVE3_E2E_KEEP_DATA=1 WAVE3_E2E_AGENT_ID=${agentId} ` +
      `ASKABLE_BASE_URL=${ASKABLE_BASE_URL} npm run test:e2e:wave3`,
  };

  fs.mkdirSync(FIXTURE_DIR, { recursive: true });
  fs.writeFileSync(FIXTURE_PATH, `${JSON.stringify(fixture, null, 2)}\n`);

  log(`Fixture saved: ${FIXTURE_PATH}`);
  console.log('\n=== Credentials (data kept — do not commit fixture file) ===');
  console.log(JSON.stringify(fixture, null, 2));

  if (!SKIP_VOICE) {
    await runVoicePlayground(agentId, tenantId);
  } else {
    log('FIXTURE_SKIP_VOICE=1 — voice step skipped');
  }

  log('Done. User, workflow, agent, and any schedule rows are left in place.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
