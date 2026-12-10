#!/usr/bin/env node
/**
 * Startup Studio (LaunchOS) user signup and session statistics.
 * Usage:
 *   npm run stats:users --workspace=startup-studio
 *   APP_ENV=development npm run stats:users --workspace=startup-studio
 */
import { loadEnvFiles } from './load-env.mjs';

const envArgIdx = process.argv.indexOf('--env');
const envName =
  (envArgIdx >= 0 && process.argv[envArgIdx + 1]) || process.env.APP_ENV || 'production';

loadEnvFiles(process.cwd(), { envName });
if (process.env.DIRECT_URL?.trim()) {
  process.env.DATABASE_URL = process.env.DIRECT_URL.trim();
}

const { PrismaClient } = await import('../src/generated/prisma/index.js');
const prisma = new PrismaClient();

async function main() {
  const tenantId = process.env.NEXT_PUBLIC_APP_TENANT_ID || 'gentic-startup-studio';
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 864e5);
  const d30 = new Date(now.getTime() - 30 * 864e5);

  try {
    const [
      totalUsers,
      users7d,
      users30d,
      totalSessions,
      activeSessions,
      sessions7d,
      distinctActiveUsers,
    ] = await Promise.all([
      prisma.startupStudioUser.count({ where: { tenantId } }),
      prisma.startupStudioUser.count({ where: { tenantId, createdAt: { gte: d7 } } }),
      prisma.startupStudioUser.count({ where: { tenantId, createdAt: { gte: d30 } } }),
      prisma.startupStudioSession.count({ where: { tenantId } }),
      prisma.startupStudioSession.count({ where: { tenantId, expiresAt: { gt: now } } }),
      prisma.startupStudioSession.count({ where: { tenantId, createdAt: { gte: d7 } } }),
      prisma.startupStudioSession.findMany({
        where: { tenantId, expiresAt: { gt: now } },
        select: { userId: true },
        distinct: ['userId'],
      }),
    ]);

    console.log(
      JSON.stringify(
        {
          app: 'startup-studio',
          tenantId,
          env: envName,
          generatedAt: now.toISOString(),
          users: {
            total: totalUsers,
            last7d: users7d,
            last30d: users30d,
          },
          sessions: {
            total: totalSessions,
            active: activeSessions,
            last7d: sessions7d,
            distinctActiveUsers: distinctActiveUsers.length,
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
  console.error('[startup-studio stats:users] error:', err.message || err);
  process.exit(1);
});
