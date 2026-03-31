import fs from 'fs/promises';
import path from 'path';
import WebSocket from 'ws';
import { config as dotenvConfig } from 'dotenv';
import { distribution } from '../utils/stats';

interface Args {
  baseUrl: string;
  siteId: string;
  sessions: number;
  turns: number;
  concurrency: number;
  audioDir: string;
  turnTimeoutMs: number;
  firstResponseTimeoutMs: number;
  interChunkDelayMs: number;
  wsSampleRate: number;
  introWarmupMs: number;
  postIntroGraceMs: number;
  preTurnQuietMs: number;
}

interface TurnResult {
  turnIndex: number;
  firstResponseMs: number | null;
  turnEndToEndMs: number | null;
  success: boolean;
  error?: string;
}

interface SessionResult {
  sessionIndex: number;
  sessionId: string;
  wsUrl: string;
  wsConnectMs: number;
  sessionInitMs: number;
  introFirstResponseMs: number | null;
  turns: TurnResult[];
  success: boolean;
  error?: string;
}

function loadAskableEnv(): void {
  const nodeEnv = process.env.NODE_ENV || 'development';
  dotenvConfig({ path: '.env', quiet: true });
  dotenvConfig({ path: '.env.local', quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}`, quiet: true });
  dotenvConfig({ path: `.env.${nodeEnv}.local`, quiet: true });
}

function parseArgs(argv: string[]): Args {
  const map = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith('--')) {
      map.set(key, val);
      i++;
    } else {
      map.set(key, 'true');
    }
  }
  const baseUrl = map.get('base-url') ?? process.env.ASKABLE_PERF_BASE_URL ?? '';
  if (!baseUrl) {
    throw new Error('Missing --base-url (or ASKABLE_PERF_BASE_URL).');
  }
  return {
    baseUrl,
    siteId: map.get('site-id') ?? process.env.ASKABLE_PERF_SITE_ID ?? 'askable-homepage',
    sessions: Number(map.get('sessions') ?? 5),
    turns: Number(map.get('turns') ?? 5),
    concurrency: Number(map.get('concurrency') ?? 2),
    audioDir:
      map.get('audio-dir') ??
      path.resolve(process.cwd(), 'scripts/perf/audio/askable-questions'),
    turnTimeoutMs: Number(map.get('turn-timeout-ms') ?? 30_000),
    firstResponseTimeoutMs: Number(map.get('first-response-timeout-ms') ?? 15_000),
    interChunkDelayMs: Number(map.get('inter-chunk-delay-ms') ?? 100),
    wsSampleRate: Number(map.get('ws-sample-rate') ?? 16_000),
    introWarmupMs: Number(map.get('intro-warmup-ms') ?? 20_000),
    postIntroGraceMs: Number(map.get('post-intro-grace-ms') ?? 2500),
    preTurnQuietMs: Number(map.get('pre-turn-quiet-ms') ?? 1200),
  };
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

function decodeLinear16File(content: string): Buffer {
  return Buffer.from(content.trim(), 'base64');
}

function toBase64(buf: Buffer): string {
  return buf.toString('base64');
}

async function loadTurnAudio(audioDir: string, turns: number): Promise<Buffer[]> {
  const list: Buffer[] = [];
  for (let i = 1; i <= turns; i++) {
    const p = path.join(audioDir, `askable-turn-${i}.linear16.b64`);
    const content = await fs.readFile(p, 'utf8');
    list.push(decodeLinear16File(content));
  }
  return list;
}

async function createSession(
  baseUrl: string,
  siteId: string,
  sessionIndex: number
): Promise<{ wsUrl: string; sessionId: string; ttfbMs: number; e2eMs: number }> {
  const fingerprint = `staging-perf-${Date.now()}-${sessionIndex}`;
  const start = Date.now();
  const response = await fetch(`${baseUrl}/api/voice/proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: baseUrl,
    },
    body: JSON.stringify({
      siteId,
      fingerprint,
      language: 'en',
    }),
  });
  const ttfbMs = Date.now() - start;
  const text = await response.text();
  const e2eMs = Date.now() - start;
  if (!response.ok) {
    throw new Error(`/api/voice/proxy ${response.status}: ${text.slice(0, 200)}`);
  }
  const parsed = JSON.parse(text) as { wsUrl?: string; sessionId?: string };
  if (!parsed.wsUrl || !parsed.sessionId) {
    throw new Error('Missing wsUrl/sessionId from /api/voice/proxy response.');
  }
  return { wsUrl: parsed.wsUrl, sessionId: parsed.sessionId, ttfbMs, e2eMs };
}

async function connectWs(wsUrl: string): Promise<{ ws: WebSocket; connectMs: number }> {
  const startedAt = Date.now();
  return await new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('WS connect timeout'));
    }, 15_000);

    ws.on('open', () => {
      clearTimeout(timer);
      resolve({ ws, connectMs: Date.now() - startedAt });
    });
    ws.on('error', (e) => {
      clearTimeout(timer);
      reject(e instanceof Error ? e : new Error(String(e)));
    });
  });
}

function withSampleRate(wsUrl: string, sampleRate: number): string {
  const u = new URL(wsUrl);
  if (!u.searchParams.get('sample-rate') && !u.searchParams.get('sampleRate')) {
    u.searchParams.set('sample-rate', String(sampleRate));
  }
  return u.toString();
}

async function waitForIntroCompletion(
  ws: WebSocket,
  timeoutMs: number
): Promise<{ introFirstResponseMs: number | null }> {
  let firstAgentActivityAt: number | null = null;
  let lastAgentActivityAt: number | null = null;
  let done = false;
  const startedAt = Date.now();

  const onMessage = (raw: WebSocket.RawData) => {
    try {
      const msg = JSON.parse(raw.toString()) as { type?: string };
      if (msg.type === 'audio' || msg.type === 'text') {
        const now = Date.now();
        if (firstAgentActivityAt == null) firstAgentActivityAt = now;
        lastAgentActivityAt = now;
      }
    } catch {
      // ignore parse errors
    }
  };

  ws.on('message', onMessage);
  try {
    process.stdout.write(`[staging-load] waiting for intro completion (timeout ${timeoutMs}ms)\n`);
    while (!done) {
      const now = Date.now();
      if (now - startedAt > timeoutMs) break;
      if (
        firstAgentActivityAt != null &&
        lastAgentActivityAt != null &&
        now - lastAgentActivityAt > 1500
      ) {
        done = true;
      }
      await sleep(40);
    }
    process.stdout.write('[staging-load] intro warmup done\n');
    return {
      introFirstResponseMs:
        firstAgentActivityAt != null ? firstAgentActivityAt - startedAt : null,
    };
  } finally {
    ws.off('message', onMessage);
  }
}

async function waitForQuietWindow(
  ws: WebSocket,
  quietMs: number,
  timeoutMs: number
): Promise<void> {
  const startedAt = Date.now();
  let lastInboundAt = Date.now();
  const onMessage = () => {
    lastInboundAt = Date.now();
  };
  ws.on('message', onMessage);
  try {
    while (true) {
      const now = Date.now();
      if (now - startedAt > timeoutMs) break;
      if (now - lastInboundAt >= quietMs) break;
      await sleep(40);
    }
  } finally {
    ws.off('message', onMessage);
  }
}

async function runTurn(
  ws: WebSocket,
  sessionId: string,
  turnIndex: number,
  pcmBytes: Buffer,
  args: Args
): Promise<TurnResult> {
  const turnStart = Date.now();
  let firstResponseAt: number | null = null;
  let lastAgentActivityAt: number | null = null;
  let gotAnyAgentSignal = false;
  let done = false;
  let timeoutRef: NodeJS.Timeout | null = null;
  let pollingRef: NodeJS.Timeout | null = null;

  const finish = (error?: string): TurnResult => {
    done = true;
    if (timeoutRef) clearTimeout(timeoutRef);
    if (pollingRef) clearInterval(pollingRef);
    ws.off('message', onMessage);
    ws.off('close', onClose);
    ws.off('error', onError);
    return {
      turnIndex,
      firstResponseMs: firstResponseAt != null ? firstResponseAt - turnStart : null,
      turnEndToEndMs: gotAnyAgentSignal ? Date.now() - turnStart : null,
      success: !error,
      error,
    };
  };

  const onMessage = (raw: WebSocket.RawData) => {
    try {
      const msg = JSON.parse(raw.toString()) as { type?: string; data?: string; text?: string };
      // Agent response started (audio/text)
      if (msg.type === 'audio' || msg.type === 'text') {
        gotAnyAgentSignal = true;
        lastAgentActivityAt = Date.now();
        if (firstResponseAt == null) firstResponseAt = Date.now();
      }
    } catch {
      // ignore
    }
  };
  const onClose = () => {
    done = true;
  };
  const onError = () => {
    done = true;
  };

  ws.on('message', onMessage);
  ws.on('close', onClose);
  ws.on('error', onError);

  // Send 100ms chunks (1600 samples => 3200 bytes at PCM16)
  const chunkBytes = 3200;
  for (let offset = 0; offset < pcmBytes.length; offset += chunkBytes) {
    const chunk = pcmBytes.subarray(offset, Math.min(offset + chunkBytes, pcmBytes.length));
    if (ws.readyState !== WebSocket.OPEN) {
      process.stdout.write(
        `[staging-load][turn ${turnIndex}] WS not open while sending chunk (state=${ws.readyState})\n`
      );
      return finish('WS closed while sending audio');
    }
    const payload = JSON.stringify({ type: 'audio', audio: toBase64(chunk) });
    ws.send(payload);
    await sleep(args.interChunkDelayMs);
  }
  if (ws.readyState !== WebSocket.OPEN) {
    process.stdout.write(
      `[staging-load][turn ${turnIndex}] WS not open before audioStreamEnd (state=${ws.readyState})\n`
    );
    return finish('WS closed before audioStreamEnd');
  }
  process.stdout.write(`[staging-load][turn ${turnIndex}] sending audioStreamEnd\n`);
  ws.send(JSON.stringify({ type: 'audioStreamEnd' }));

  // Guard for no response start
  const firstResponseDeadline = Date.now() + args.firstResponseTimeoutMs;
  timeoutRef = setTimeout(() => {
    done = true;
  }, args.turnTimeoutMs);

  // End turn after agent inactivity window once response has started.
  pollingRef = setInterval(() => {
    if (done) return;
    const now = Date.now();
    if (firstResponseAt == null) {
      if (now > firstResponseDeadline) {
        done = true;
      }
      return;
    }
    if (lastAgentActivityAt != null && now - lastAgentActivityAt > 1500) {
      done = true;
    }
  }, 50);

  while (!done) {
    await sleep(30);
  }

  if (firstResponseAt == null) {
    return finish(`No agent response for turn ${turnIndex} (session ${sessionId})`);
  }
  return finish();
}

async function runSession(
  sessionIndex: number,
  args: Args,
  turnAudio: Buffer[]
): Promise<SessionResult> {
  try {
    process.stdout.write(`[staging-load][session ${sessionIndex}] creating session\n`);
    const created = await createSession(args.baseUrl, args.siteId, sessionIndex);
    const wsUrl = withSampleRate(created.wsUrl, args.wsSampleRate);
    process.stdout.write(
      `[staging-load][session ${sessionIndex}] ws url ready (sample-rate=${args.wsSampleRate})\n`
    );
    const { ws, connectMs } = await connectWs(wsUrl);
    process.stdout.write(
      `[staging-load][session ${sessionIndex}] ws connected in ${connectMs}ms\n`
    );
    const turns: TurnResult[] = [];

    // Wait for auto-intro to complete so measured turns start cleanly.
    const intro = await waitForIntroCompletion(ws, args.introWarmupMs);
    // Extra guard for voice-proxy gate (agentIntroComplete is flipped ~2s after intro start).
    await sleep(args.postIntroGraceMs);

    for (let i = 0; i < turnAudio.length; i++) {
      process.stdout.write(
        `[staging-load][session ${sessionIndex}] turn ${i + 1}/${turnAudio.length} start\n`
      );
      await waitForQuietWindow(ws, args.preTurnQuietMs, 10_000);
      const turn = await runTurn(ws, created.sessionId, i + 1, turnAudio[i], args);
      turns.push(turn);
      process.stdout.write(
        `[staging-load][session ${sessionIndex}] turn ${i + 1}/${turnAudio.length} ${turn.success ? 'ok' : 'failed'} first=${turn.firstResponseMs ?? 'NA'}ms e2e=${turn.turnEndToEndMs ?? 'NA'}ms${turn.error ? ` err=${turn.error}` : ''}\n`
      );
      await sleep(300);
      if (ws.readyState !== WebSocket.OPEN) {
        process.stdout.write(
          `[staging-load][session ${sessionIndex}] ws closed; ending session early\n`
        );
        break;
      }
    }

    ws.close();
    const success = turns.every((t) => t.success);
    return {
      sessionIndex,
      sessionId: created.sessionId,
      wsUrl,
      wsConnectMs: connectMs,
      sessionInitMs: created.e2eMs,
      introFirstResponseMs: intro.introFirstResponseMs,
      turns,
      success,
      error: success ? undefined : turns.find((t) => !t.success)?.error,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    process.stdout.write(`[staging-load][session ${sessionIndex}] failed: ${msg}\n`);
    return {
      sessionIndex,
      sessionId: `session-error-${sessionIndex}`,
      wsUrl: '',
      wsConnectMs: 0,
      sessionInitMs: 0,
      introFirstResponseMs: null,
      turns: [],
      success: false,
      error: msg,
    };
  }
}

async function runPool<T>(
  items: number[],
  concurrency: number,
  worker: (item: number) => Promise<T>
): Promise<T[]> {
  const out: T[] = [];
  let idx = 0;
  const runners = new Array(Math.max(1, concurrency)).fill(0).map(async () => {
    while (idx < items.length) {
      const i = idx++;
      out.push(await worker(items[i]));
    }
  });
  await Promise.all(runners);
  return out;
}

function flattenTurnMetric(
  sessions: SessionResult[],
  selector: (t: TurnResult) => number | null
): number[] {
  const out: number[] = [];
  for (const s of sessions) {
    for (const t of s.turns) {
      const v = selector(t);
      if (typeof v === 'number' && Number.isFinite(v)) out.push(v);
    }
  }
  return out;
}

async function writeResults(
  args: Args,
  sessions: SessionResult[]
): Promise<{ dir: string }> {
  const runId = `staging-${Date.now()}`;
  const dir = path.resolve(process.cwd(), `test-results/staging-perf/${runId}`);
  await fs.mkdir(dir, { recursive: true });

  const sessionInit = sessions.map((s) => s.sessionInitMs).filter((v) => v > 0);
  const wsConnect = sessions.map((s) => s.wsConnectMs).filter((v) => v > 0);
  const firstResp = flattenTurnMetric(sessions, (t) => t.firstResponseMs);
  const turnE2e = flattenTurnMetric(sessions, (t) => t.turnEndToEndMs);

  const summary = [
    `# Staging load run ${runId}`,
    '',
    `- Base URL: \`${args.baseUrl}\``,
    `- Site ID: \`${args.siteId}\``,
    `- Sessions: **${args.sessions}**`,
    `- Turns/session: **${args.turns}**`,
    `- Concurrency: **${args.concurrency}**`,
    `- Success sessions: **${sessions.filter((s) => s.success).length}/${sessions.length}**`,
    '',
    '## Metrics',
    '',
    '| Metric | p50 | p95 | p99 | mean | count |',
    '|--------|-----|-----|-----|------|-------|',
    `| session.init.ms | ${distribution(sessionInit).p50.toFixed(1)} | ${distribution(sessionInit).p95.toFixed(1)} | ${distribution(sessionInit).p99.toFixed(1)} | ${distribution(sessionInit).mean.toFixed(1)} | ${distribution(sessionInit).count} |`,
    `| ws.connect.ms | ${distribution(wsConnect).p50.toFixed(1)} | ${distribution(wsConnect).p95.toFixed(1)} | ${distribution(wsConnect).p99.toFixed(1)} | ${distribution(wsConnect).mean.toFixed(1)} | ${distribution(wsConnect).count} |`,
    `| turn.first_response.ms | ${distribution(firstResp).p50.toFixed(1)} | ${distribution(firstResp).p95.toFixed(1)} | ${distribution(firstResp).p99.toFixed(1)} | ${distribution(firstResp).mean.toFixed(1)} | ${distribution(firstResp).count} |`,
    `| turn.end_to_end.ms | ${distribution(turnE2e).p50.toFixed(1)} | ${distribution(turnE2e).p95.toFixed(1)} | ${distribution(turnE2e).p99.toFixed(1)} | ${distribution(turnE2e).mean.toFixed(1)} | ${distribution(turnE2e).count} |`,
    '',
  ].join('\n');

  await fs.writeFile(path.join(dir, 'summary.md'), summary, 'utf8');
  await fs.writeFile(path.join(dir, 'run-config.json'), JSON.stringify(args, null, 2), 'utf8');
  await fs.writeFile(path.join(dir, 'sessions.json'), JSON.stringify(sessions, null, 2), 'utf8');

  const csvRows = ['session_index,session_id,turn_index,first_response_ms,turn_end_to_end_ms,success,error'];
  for (const s of sessions) {
    if (s.turns.length === 0) {
      csvRows.push(`${s.sessionIndex},${s.sessionId},, , ,${s.success},${(s.error ?? '').replace(/,/g, ';')}`);
      continue;
    }
    for (const t of s.turns) {
      csvRows.push(
        `${s.sessionIndex},${s.sessionId},${t.turnIndex},${t.firstResponseMs ?? ''},${t.turnEndToEndMs ?? ''},${t.success},${(t.error ?? '').replace(/,/g, ';')}`
      );
    }
  }
  await fs.writeFile(path.join(dir, 'metrics.csv'), csvRows.join('\n'), 'utf8');
  return { dir };
}

async function main(): Promise<void> {
  loadAskableEnv();
  const args = parseArgs(process.argv.slice(2));
  const turnAudio = await loadTurnAudio(args.audioDir, args.turns);
  const items = Array.from({ length: args.sessions }, (_, i) => i);

  process.stdout.write(
    `[staging-load] running ${args.sessions} sessions x ${args.turns} turns (concurrency=${args.concurrency})\n`
  );

  const sessions = await runPool(items, args.concurrency, async (sessionIndex) =>
    runSession(sessionIndex, args, turnAudio)
  );

  const { dir } = await writeResults(args, sessions);
  process.stdout.write(`[staging-load] complete. output: ${dir}\n`);
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

