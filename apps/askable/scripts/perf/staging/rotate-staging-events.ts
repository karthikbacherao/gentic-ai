import { config as dotenvConfig } from 'dotenv';

interface Args {
  baseUrl: string;
  wsBaseUrl?: string;
  adminToken: string;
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
  const baseUrl = map.get('base-url') ?? '';
  const wsBaseUrl = map.get('ws-base-url');
  const adminToken = map.get('admin-token') ?? process.env.PERF_ADMIN_TOKEN ?? '';
  if (!baseUrl) throw new Error('Missing --base-url');
  if (!adminToken) throw new Error('Missing --admin-token (or PERF_ADMIN_TOKEN)');
  return { baseUrl, wsBaseUrl, adminToken };
}

async function rotateOne(baseUrl: string, adminToken: string, label: string): Promise<void> {
  const resp = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/perf/events`, {
    method: 'POST',
    headers: {
      'x-perf-admin-token': adminToken,
    },
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`POST /api/perf/events failed: ${resp.status} ${text.slice(0, 300)}`);
  }
  process.stdout.write(`[staging-rotate][${label}] ${text}\n`);
}

async function main(): Promise<void> {
  loadAskableEnv();
  const args = parseArgs(process.argv.slice(2));
  await rotateOne(args.baseUrl, args.adminToken, 'app');
  if (args.wsBaseUrl && args.wsBaseUrl.trim()) {
    await rotateOne(args.wsBaseUrl, args.adminToken, 'ws');
  }
}

void main().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  process.stderr.write(`${msg}\n`);
  process.exit(1);
});

