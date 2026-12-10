#!/usr/bin/env node
/**
 * Dashboard app user signup and session statistics.
 * Usage:
 *   npm run stats:users --workspace=dashboard
 *   APP_ENV=development npm run stats:users --workspace=dashboard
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
      dashboardUsers,
      dashboardActiveUsers,
      dashboardVerified7d,
      dashboardVerified30d,
      allUsers,
      allVerified7d,
      allVerified30d,
      totalSessions,
      activeSessions,
      activeDashboardSessions,
      dashboardSessionsExpired7d,
      dashboardSessionsExpired30d,
      sharedSessionsExpired7d,
      sharedSessionsExpired30d,
      distinctActiveUsers,
    ] = await Promise.all([
      prisma.user.count({ where: { appProduct: 'gentic-dashboard' } }),
      prisma.user.count({ where: { appProduct: 'gentic-dashboard', isActive: true } }),
      prisma.user.count({ where: { appProduct: 'gentic-dashboard', emailVerified: { gte: d7 } } }),
      prisma.user.count({ where: { appProduct: 'gentic-dashboard', emailVerified: { gte: d30 } } }),
      prisma.user.count(),
      prisma.user.count({ where: { emailVerified: { gte: d7 } } }),
      prisma.user.count({ where: { emailVerified: { gte: d30 } } }),
      prisma.session.count(),
      prisma.session.count({ where: { expires: { gt: now } } }),
      prisma.session.count({
        where: { expires: { gt: now }, user: { appProduct: 'gentic-dashboard' } },
      }),
      prisma.session.count({
        where: { expires: { gte: d7 }, user: { appProduct: 'gentic-dashboard' } },
      }),
      prisma.session.count({
        where: { expires: { gte: d30 }, user: { appProduct: 'gentic-dashboard' } },
      }),
      prisma.session.count({ where: { expires: { gte: d7 } } }),
      prisma.session.count({ where: { expires: { gte: d30 } } }),
      prisma.session.findMany({
        where: { expires: { gt: now }, user: { appProduct: 'gentic-dashboard' } },
        select: { userId: true },
        distinct: ['userId'],
      }),
    ]);

    console.log(
      JSON.stringify(
        {
          app: 'dashboard',
          env: envName,
          generatedAt: now.toISOString(),
          users: {
            dashboardProductUsers: dashboardUsers,
            dashboardActiveUsers,
            dashboardVerifiedLast7d: dashboardVerified7d,
            dashboardVerifiedLast30d: dashboardVerified30d,
            sharedDbTotalUsers: allUsers,
            sharedDbVerifiedLast7d: allVerified7d,
            sharedDbVerifiedLast30d: allVerified30d,
          },
          sessions: {
            activeDashboardSessions,
            distinctActiveDashboardUsers: distinctActiveUsers.length,
            dashboardLast7d: dashboardSessionsExpired7d,
            dashboardLast30d: dashboardSessionsExpired30d,
            sharedDbActiveSessions: activeSessions,
            sharedDbLast7d: sharedSessionsExpired7d,
            sharedDbLast30d: sharedSessionsExpired30d,
            sharedDbTotalSessions: totalSessions,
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
  console.error('[dashboard stats:users] error:', err.message || err);
  process.exit(1);
});
