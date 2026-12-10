#!/usr/bin/env node
/**
 * Startup Studio (LaunchOS) visitor, conversion rate, and last 5 signup emails report.
 * Usage:
 *   npm run stats:funnel --workspace=startup-studio
 *   APP_ENV=development npm run stats:funnel --workspace=startup-studio
 */
import { createDecipheriv } from 'node:crypto';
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

function pct(n, d) {
  return d === 0 ? null : Math.round((n / d) * 1000) / 10;
}

const ENVELOPE_RE =
  /^enc:v(\d+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/;

function b64urlDecode(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

/**
 * Best-effort display of waitlist email: plaintext as-is, or decrypts AES-256-GCM
 * envelope (matches src/lib/crypto/at-rest.ts) if LAUNCHOS_DATA_KEK is present in env.
 */
function formatEmail(rawEmail, tenantId, emailHash) {
  if (!rawEmail) return null;
  const match = ENVELOPE_RE.exec(rawEmail);
  if (!match) return rawEmail;

  const kekB64 = process.env.LAUNCHOS_DATA_KEK?.trim();
  if (!kekB64) {
    return '[encrypted — set LAUNCHOS_DATA_KEK to decrypt]';
  }
  try {
    const iv = b64urlDecode(match[2]);
    const ciphertext = b64urlDecode(match[3]);
    const tag = b64urlDecode(match[4]);
    const key = Buffer.from(kekB64, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    const aad = Buffer.from(
      ['gentic_startup_studio', 'waitlist', 'email', tenantId, 'anonymous', emailHash].join('|'),
      'utf8',
    );
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return out.toString('utf8');
  } catch {
    return '[encrypted — decrypt failed]';
  }
}

async function windowStats(tenantId, since) {
  const [pageViews, uniqueSessions, leads, surveyed, accountSignups] = await Promise.all([
    prisma.startupStudioEvent.count({
      where: { tenantId, eventType: 'page_view', createdAt: { gte: since } },
    }),
    prisma.startupStudioEvent.findMany({
      where: { tenantId, eventType: 'page_view', createdAt: { gte: since }, sessionId: { not: null } },
      select: { sessionId: true },
      distinct: ['sessionId'],
    }),
    prisma.startupStudioWaitlist.count({ where: { tenantId, createdAt: { gte: since } } }),
    prisma.startupStudioWaitlist.count({
      where: { tenantId, createdAt: { gte: since }, surveyCompletedAt: { not: null } },
    }),
    prisma.startupStudioUser.count({ where: { tenantId, createdAt: { gte: since } } }),
  ]);

  const visitors = uniqueSessions.length;
  return {
    pageViews,
    uniqueVisitors: visitors,
    leads,
    surveyCompleted: surveyed,
    accountSignups,
    conversionRates: {
      visitToLeadPct: pct(leads, visitors),
      leadToSurveyPct: pct(surveyed, leads),
      visitToSurveyPct: pct(surveyed, visitors),
      leadToAccountSignupPct: pct(accountSignups, leads),
    },
  };
}

async function main() {
  const tenantId = process.env.NEXT_PUBLIC_APP_TENANT_ID || 'gentic-startup-studio';
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 864e5);
  const d30 = new Date(now.getTime() - 30 * 864e5);
  const allTime = new Date('2020-01-01T00:00:00Z');

  try {
    const last7d = await windowStats(tenantId, d7);
    const last30d = await windowStats(tenantId, d30);
    const all = await windowStats(tenantId, allTime);
    const last5 = await prisma.startupStudioWaitlist.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        email: true,
        emailHash: true,
        status: true,
        source: true,
        surveyCompletedAt: true,
        createdAt: true,
      },
    });

    console.log(
      JSON.stringify(
        {
          app: 'startup-studio',
          tenantId,
          env: envName,
          generatedAt: now.toISOString(),
          last7d,
          last30d,
          allTime: all,
          last5Signups: last5.map((row) => ({
            email: formatEmail(row.email, tenantId, row.emailHash),
            status: row.status,
            source: row.source,
            surveyCompleted: Boolean(row.surveyCompletedAt),
            createdAt: row.createdAt,
          })),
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
  console.error('[startup-studio stats:funnel] error:', err.message || err);
  process.exit(1);
});
