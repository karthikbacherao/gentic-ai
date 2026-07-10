/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Manual WebSocket harness for live-api-multimodal text sessions (P1-T11).
 *
 * Usage (from apps/askable):
 *   npx tsx scripts/ws-multimodal-text-harness.ts --siteId=askable-homepage --text="Hello"
 *   npx tsx scripts/ws-multimodal-text-harness.ts --wsUrl="ws://localhost:3001/..." --text="Hi" --turns=3
 *   npx tsx scripts/ws-multimodal-text-harness.ts --siteId=askable-homepage --interactive
 */

import path from 'node:path';
import readline from 'node:readline';
import { config } from 'dotenv';
import WebSocket from 'ws';

const quiet = { quiet: true as const };
config({ ...quiet, path: path.join(__dirname, '..', '.env') });
config({ ...quiet, path: path.join(__dirname, '..', '.env.local') });
config({ ...quiet, path: path.join(__dirname, '..', '.env.development') });

type HarnessArgs = {
  siteId: string;
  origin: string;
  apiBase: string;
  wsUrl?: string;
  text?: string;
  turns: number;
  interactive: boolean;
  signoff: boolean;
  fingerprint: string;
  timeoutMs: number;
};

function parseArgs(argv: string[]): HarnessArgs {
  const map = new Map<string, string>();
  let interactive = false;
  let signoff = false;

  for (const arg of argv) {
    if (arg === '--interactive') {
      interactive = true;
      continue;
    }
    if (arg === '--signoff') {
      signoff = true;
      continue;
    }
    const eq = arg.indexOf('=');
    if (eq > 2 && arg.startsWith('--')) {
      map.set(arg.slice(2, eq), arg.slice(eq + 1));
    }
  }

  return {
    siteId: map.get('siteId')?.trim() || 'askable-homepage',
    origin: map.get('origin')?.trim() || 'http://localhost:3000',
    apiBase: map.get('apiBase')?.trim() || map.get('origin')?.trim() || 'http://localhost:3000',
    wsUrl: map.get('wsUrl')?.trim(),
    text: map.get('text')?.trim(),
    turns: Math.max(1, Number.parseInt(map.get('turns') || (signoff ? '3' : '1'), 10) || 1),
    interactive,
    signoff,
    fingerprint: map.get('fingerprint')?.trim() || `harness_${Date.now()}`,
    timeoutMs: Math.max(5_000, Number.parseInt(map.get('timeoutMs') || '45000', 10) || 45_000),
  };
}

type WsSessionResponse = {
  wsUrl: string;
  sessionId: string;
  token?: string;
  qualifier?: string;
  mode?: string;
};

async function createMultimodalSession(args: HarnessArgs): Promise<WsSessionResponse> {
  const res = await fetch(`${args.apiBase.replace(/\/$/, '')}/api/playground/ws-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: args.origin,
    },
    body: JSON.stringify({
      siteId: args.siteId,
      fingerprint: args.fingerprint,
      playground: {
        widgetType: 'askable-ws-multi',
        mode: 'live-api-text',
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ws-session failed (${res.status}): ${body}`);
  }

  return (await res.json()) as WsSessionResponse;
}

function logInbound(label: string, payload: Record<string, unknown>) {
  const type = String(payload.type ?? 'unknown');
  if (type === 'text_delta') {
    process.stdout.write(String(payload.text ?? ''));
    return;
  }
  if (type === 'text') {
    process.stdout.write('\n');
    console.log(`[${label}] text (turn ${payload.turnId ?? '?'}): ${payload.text}`);
    return;
  }
  console.log(`[${label}]`, JSON.stringify(payload));
}

async function runTurn(
  ws: WebSocket,
  text: string,
  turnIndex: number,
  timeoutMs: number,
): Promise<{ sawTextDelta: boolean; sawTextComplete: boolean; completeText?: string }> {
  const turnId = `harness_turn_${turnIndex}`;
  console.error(`[harness] → send text turnId=${turnId}: ${text}`);

  let sawTextDelta = false;
  let sawTextComplete = false;
  let completeText: string | undefined;

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      resolve();
    }, timeoutMs);

    const onMessage = (data: WebSocket.RawData) => {
      try {
        const payload = JSON.parse(data.toString()) as Record<string, unknown>;
        logInbound('assistant', payload);
        if (payload.type === 'text_delta') sawTextDelta = true;
        if (payload.type === 'text') {
          sawTextComplete = true;
          completeText = String(payload.text ?? '');
          cleanup();
          resolve();
        }
      } catch {
        console.log('[assistant] (non-json)', data.toString().slice(0, 200));
      }
    };

    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };

    const cleanup = () => {
      clearTimeout(timeout);
      ws.off('message', onMessage);
      ws.off('error', onError);
    };

    ws.on('message', onMessage);
    ws.on('error', onError);
    ws.send(JSON.stringify({ type: 'text', text, turnId }));
  });

  return { sawTextDelta, sawTextComplete, completeText };
}

async function runInteractive(ws: WebSocket): Promise<void> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  let turn = 0;

  ws.on('message', (data) => {
    try {
      logInbound('assistant', JSON.parse(data.toString()) as Record<string, unknown>);
    } catch {
      console.log('[assistant]', data.toString().slice(0, 200));
    }
  });

  const prompt = () => {
    rl.question('You> ', async (line) => {
      const text = line.trim();
      if (!text || text === '/quit' || text === '/exit') {
        rl.close();
        ws.close();
        return;
      }
      turn += 1;
      ws.send(JSON.stringify({ type: 'text', text, turnId: `harness_turn_${turn}` }));
      prompt();
    });
  };

  prompt();
  await new Promise<void>((resolve) => rl.on('close', () => resolve()));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  console.error('[harness] creating multimodal session…', {
    siteId: args.siteId,
    origin: args.origin,
    apiBase: args.apiBase,
  });

  const session = args.wsUrl
    ? { wsUrl: args.wsUrl, sessionId: 'external', qualifier: 'live-api-multimodal' }
    : await createMultimodalSession(args);

  console.error('[harness] session', {
    sessionId: session.sessionId,
    qualifier: session.qualifier,
    mode: session.mode,
    wsUrl: session.wsUrl,
  });

  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(session.wsUrl);

    ws.on('open', async () => {
      console.error('[harness] connected');
      try {
        if (args.interactive) {
          await runInteractive(ws);
        } else {
          const baseText = args.text || 'Hello from ws-multimodal-text-harness';
          const signoffResults: Array<{
            turn: number;
            sawTextDelta: boolean;
            sawTextComplete: boolean;
          }> = [];

          for (let i = 0; i < args.turns; i += 1) {
            const text = args.turns > 1 ? `${baseText} (turn ${i + 1})` : baseText;
            const result = await runTurn(ws, text, i + 1, args.timeoutMs);
            signoffResults.push({
              turn: i + 1,
              sawTextDelta: result.sawTextDelta,
              sawTextComplete: result.sawTextComplete,
            });
          }

          if (args.signoff) {
            const failed = signoffResults.filter((r) => !r.sawTextComplete);
            if (failed.length > 0) {
              console.error('[harness] P1-E01 sign-off FAILED — missing text completion:', failed);
              process.exitCode = 1;
            } else {
              console.error('[harness] P1-E01 sign-off PASSED', { turns: signoffResults.length });
            }
          }

          ws.close();
        }
        resolve();
      } catch (err) {
        reject(err);
      }
    });

    ws.on('error', (err) => reject(err));
    ws.on('close', (code, reason) => {
      console.error(`[harness] closed code=${code} reason=${reason.toString()}`);
    });
  });
}

main().catch((err) => {
  console.error('[harness] fatal:', err);
  process.exit(1);
});
