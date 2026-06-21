/**
 * Verify integration test DB connectivity outside Vitest.
 *
 * TCP probe runs in this process. Prisma runs in a Node child process because
 * tsx + Prisma $connect in the same process can SIGKILL (exit 137) on macOS.
 *
 * Usage: npm run test:integration:db-check
 */
import { spawnSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadIntegrationEnv,
  logIntegrationEnvOnce,
  pgUrlHostPort,
  requireIntegrationDatabaseUrl,
} from '../src/test-utils/load-integration-env.ts';

const CONNECT_TIMEOUT_MS = 20_000;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const askableRoot = path.resolve(scriptDir, '..');

function parsePgHostPort(url: string): { host: string; port: number } {
  const m = url.match(/@([^:/@]+):(\d+)/);
  if (!m?.[1] || !m[2]) {
    throw new Error('Could not parse host:port from database URL');
  }
  return { host: m[1], port: Number.parseInt(m[2], 10) };
}

async function tcpReachable(host: string, port: number, timeoutMs: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error(`TCP ${host}:${port} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.end();
      resolve();
    });
    socket.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

function runPrismaCheck(url: string): void {
  const snippet = `
    import { PrismaClient } from '@repo/database/client';
    const url = process.env.DIAGNOSE_DATABASE_URL;
    const prisma = new PrismaClient({ datasources: { db: { url } } });
    try {
      await prisma.$connect();
      const rows = await prisma.$queryRaw\`SELECT 1 as ok\`;
      const count = await prisma.waitlist.count();
      console.log('[db-check] Prisma OK — probe', rows, 'waitlist rows:', count);
      await prisma.$disconnect();
    } catch (error) {
      console.error('[db-check] Prisma FAILED:', error);
      process.exitCode = 1;
    }
  `;

  const result = spawnSync(process.execPath, ['--input-type=module', '-e', snippet], {
    cwd: askableRoot,
    env: { ...process.env, DIAGNOSE_DATABASE_URL: url },
    encoding: 'utf8',
    timeout: CONNECT_TIMEOUT_MS,
  });

  if (result.stdout?.trim()) console.log(result.stdout.trim());
  if (result.stderr?.trim()) console.error(result.stderr.trim());

  if (result.error) {
    throw result.error;
  }
  if (result.signal) {
    throw new Error(
      `Prisma check process killed (${result.signal}). Try: cd packages/database && npx prisma generate`,
    );
  }
  if (result.status !== 0) {
    throw new Error(`Prisma check exited with code ${result.status ?? 'unknown'}`);
  }
}

async function main(): Promise<void> {
  loadIntegrationEnv();
  logIntegrationEnvOnce();

  const url = requireIntegrationDatabaseUrl();
  const { host, port } = parsePgHostPort(url);
  console.log(`[db-check] test client host → ${pgUrlHostPort(url)}`);

  console.log(`[db-check] TCP probe ${host}:${port}…`);
  await tcpReachable(host, port, CONNECT_TIMEOUT_MS);
  console.log('[db-check] TCP OK');

  console.log('[db-check] Prisma connect (node subprocess)…');
  runPrismaCheck(url);
}

main().catch((error: unknown) => {
  console.error('[db-check] FAILED:', error);
  process.exit(1);
});
