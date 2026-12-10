#!/usr/bin/env node
/**
 * Askable app user signup, waitlist, and session statistics.
 * Usage:
 *   npm run stats:users --workspace=askable
 *   APP_ENV=development npm run stats:users --workspace=askable
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');

function loadEnv(envName) {
  for (const name of ['.env', `.env.${envName}`, '.env.local', `.env.${envName}.local`]) {
    const file = path.join(appRoot, name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const body = trimmed.startsWith('export ') ? trimmed.slice(7) : trimmed;
      const eq = body.indexOf('=');
      if (eq <= 0) continue;
      const key = body.slice(0, eq).trim();
      let val = body.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = val;
    }
  }
  if (!process.env.DATABASE_URL?.trim() && process.env.DIRECT_URL?.trim()) {
    process.env.DATABASE_URL = process.env.DIRECT_URL.trim();
  }
}

async function main() {
  const envArgIdx = process.argv.indexOf('--env');
  const envName =
    (envArgIdx >= 0 && process.argv[envArgIdx + 1]) || process.env.APP_ENV || 'production';
  loadEnv(envName);

  const { PrismaClient } = await import('@repo/database/client');
  const prisma = new PrismaClient();
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 864e5);
  const d30 = new Date(now.getTime() - 30 * 864e5);

  try {
    const [
      askableUsers,
      askableActiveUsers,
      allUsers,
      activeAskableSessions,
      distinctActiveUsers,
      totalSessions,
      waitlistTotal,
      waitlist7d,
      waitlist30d,
    ] = await Promise.all([
      prisma.user.count({ where: { appProduct: 'askable' } }),
      prisma.user.count({ where: { appProduct: 'askable', isActive: true } }),
      prisma.user.count(),
      prisma.session.count({
        where: { expires: { gt: now }, user: { appProduct: 'askable' } },
      }),
      prisma.session.findMany({
        where: { expires: { gt: now }, user: { appProduct: 'askable' } },
        select: { userId: true },
        distinct: ['userId'],
      }),
      prisma.session.count(),
      prisma.waitlist.count({ where: { tenantId: 'askable' } }),
      prisma.waitlist.count({ where: { tenantId: 'askable', createdAt: { gte: d7 } } }),
      prisma.waitlist.count({ where: { tenantId: 'askable', createdAt: { gte: d30 } } }),
    ]);

    console.log(
      JSON.stringify(
        {
          app: 'askable',
          env: envName,
          generatedAt: now.toISOString(),
          users: {
            askableProductUsers: askableUsers,
            askableActiveUsers,
            sharedDbTotalUsers: allUsers,
          },
          sessions: {
            activeAskableSessions,
            distinctActiveAskableUsers: distinctActiveUsers.length,
            sharedDbTotalSessions: totalSessions,
          },
          waitlist: {
            total: waitlistTotal,
            last7d: waitlist7d,
            last30d: waitlist30d,
          },
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[askable stats:users] error:', err.message || err);
  process.exit(1);
});
