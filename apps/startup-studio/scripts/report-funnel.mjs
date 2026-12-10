#!/usr/bin/env node
/**
 * One-off LaunchOS funnel report (waitlist + first-party events).
 * Usage: APP_ENV=production node scripts/report-funnel.mjs
 */
import { loadEnvFiles } from './load-env.mjs';

loadEnvFiles(process.cwd(), { envName: process.env.APP_ENV || 'production' });

// Prefer session/direct URL for CLI scripts (pooler + prepared statements breaks locally).
if (process.env.DIRECT_URL?.trim()) {
  process.env.DATABASE_URL = process.env.DIRECT_URL.trim();
}

const { PrismaClient } = await import('../src/generated/prisma/index.js');
const prisma = new PrismaClient();

const tenantId = process.env.NEXT_PUBLIC_APP_TENANT_ID || 'gentic-startup-studio';
const now = new Date();
const windows = {
  last7d: new Date(now.getTime() - 7 * 864e5),
  last30d: new Date(now.getTime() - 30 * 864e5),
  allTime: new Date('2020-01-01T00:00:00Z'),
};

function pct(n, d) {
  return d === 0 ? null : Math.round((n / d) * 1000) / 10;
}

function metaPlain(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  if ('ciphertext' in metadata || 'iv' in metadata) return null;
  return metadata;
}

async function funnel(since) {
  const [
    pageViews,
    uniqueSessions,
    emailEvents,
    surveyEvents,
    waitlistTotal,
    waitlistQualified,
    waitlistRows,
    signups,
  ] = await Promise.all([
    prisma.startupStudioEvent.count({
      where: { tenantId, eventType: 'page_view', createdAt: { gte: since } },
    }),
    prisma.startupStudioEvent.findMany({
      where: {
        tenantId,
        eventType: 'page_view',
        createdAt: { gte: since },
        sessionId: { not: null },
      },
      select: { sessionId: true },
      distinct: ['sessionId'],
    }),
    prisma.startupStudioEvent.count({
      where: { tenantId, eventType: 'email_submit', createdAt: { gte: since } },
    }),
    prisma.startupStudioEvent.count({
      where: { tenantId, eventType: 'survey_complete', createdAt: { gte: since } },
    }),
    prisma.startupStudioWaitlist.count({
      where: { tenantId, createdAt: { gte: since } },
    }),
    prisma.startupStudioWaitlist.count({
      where: { tenantId, createdAt: { gte: since }, surveyCompletedAt: { not: null } },
    }),
    prisma.startupStudioWaitlist.findMany({
      where: { tenantId, createdAt: { gte: since } },
      select: {
        status: true,
        source: true,
        createdAt: true,
        surveyCompletedAt: true,
        metadata: true,
        sessionId: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.startupStudioUser.count({
      where: { tenantId, createdAt: { gte: since } },
    }),
  ]);

  let withGclid = 0;
  let withUtmSource = 0;
  const byUtmSource = {};
  const byIcp = {};
  const byStatus = {};

  for (const row of waitlistRows) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1;
    const plain = metaPlain(row.metadata);
    if (!plain) {
      byIcp.encrypted_or_empty = (byIcp.encrypted_or_empty || 0) + 1;
      continue;
    }
    if (plain.gclid) withGclid += 1;
    if (plain.utm_source) {
      withUtmSource += 1;
      const s = String(plain.utm_source);
      byUtmSource[s] = (byUtmSource[s] || 0) + 1;
    }
    const icp = plain.utm_icp ? String(plain.utm_icp) : 'unknown';
    byIcp[icp] = (byIcp[icp] || 0) + 1;
  }

  const visitors = uniqueSessions.length;

  return {
    since: since.toISOString(),
    events: {
      pageViews,
      uniqueVisitorSessions: visitors,
      emailSubmitEvents: emailEvents,
      surveyCompleteEvents: surveyEvents,
    },
    waitlist: {
      leads: waitlistTotal,
      surveyCompleted: waitlistQualified,
      byStatus,
      withGclid,
      withUtmSource,
      byUtmSource,
      byIcp,
    },
    users: { accountSignups: signups },
    rates: {
      visitToLeadPct: pct(waitlistTotal, visitors),
      leadToSurveyPct: pct(waitlistQualified, waitlistTotal),
      visitToSurveyPct: pct(waitlistQualified, visitors),
      leadToAccountSignupPct: pct(signups, waitlistTotal),
    },
    recentLeads: waitlistRows.slice(0, 20).map((r) => {
      const plain = metaPlain(r.metadata);
      return {
        createdAt: r.createdAt,
        status: r.status,
        source: r.source,
        surveyed: Boolean(r.surveyCompletedAt),
        hasSession: Boolean(r.sessionId),
        utm_source: plain?.utm_source ?? null,
        utm_campaign: plain?.utm_campaign ?? null,
        utm_icp: plain?.utm_icp ?? null,
        hasGclid: Boolean(plain?.gclid),
        metaEncrypted: !plain && Boolean(r.metadata),
      };
    }),
  };
}

async function main() {
  const report = {
    tenantId,
    generatedAt: now.toISOString(),
  };

  for (const [label, since] of Object.entries(windows)) {
    report[label] = await funnel(since);
  }

  const eventBreakdown = await prisma.startupStudioEvent.groupBy({
    by: ['eventType', 'eventName'],
    where: { tenantId, createdAt: { gte: windows.last30d } },
    _count: { _all: true },
    orderBy: { _count: { id: 'desc' } },
  });
  report.eventBreakdown30d = eventBreakdown.map((e) => ({
    eventType: e.eventType,
    eventName: e.eventName,
    count: e._count._all,
  }));

  console.log(JSON.stringify(report, null, 2));
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
