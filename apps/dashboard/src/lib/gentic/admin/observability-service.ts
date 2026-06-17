import prisma from '@repo/database';
import type {
  GenticActivityLogEntry,
  GenticAuditEntry,
  GenticBillingRow,
  GenticBillingSummary,
  GenticIntegrationAuditRow,
  GenticObservabilitySummary,
  GenticPiiSummary,
  GenticQueryTraceRow,
  GenticWidgetAnalyticsEvent,
  GenticWidgetEventSummary,
} from '@/lib/gentic/observability/types';

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export async function loadGenticActivityLogs(
  tenantId: string,
  options: { agentId?: string; limit?: number } = {},
): Promise<GenticActivityLogEntry[]> {
  const limit = Math.min(200, options.limit ?? 100);
  const rows = await prisma.askbAgentActivityLog.findMany({
    where: {
      tenantId,
      ...(options.agentId && options.agentId !== 'all' ? { agentId: options.agentId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return rows.map((row) => ({
    id: row.id,
    agentId: row.agentId,
    sessionId: row.sessionId,
    eventType: row.eventType,
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function loadGenticWidgetEvents(
  tenantId: string,
  options: { limit?: number; eventType?: string } = {},
): Promise<GenticWidgetAnalyticsEvent[]> {
  const limit = Math.min(200, options.limit ?? 100);
  const rows = await prisma.askbWidgetAnalyticsEvent.findMany({
    where: {
      tenantId,
      ...(options.eventType ? { eventType: options.eventType } : {}),
    },
    orderBy: { timestamp: 'desc' },
    take: limit,
  });

  return rows.map((row) => ({
    id: row.id,
    askbAgentId: row.askbAgentId,
    sessionId: row.sessionId,
    widgetType: row.widgetType,
    eventType: row.eventType,
    timestamp: row.timestamp.toISOString(),
    properties: row.properties,
  }));
}

export async function loadGenticWidgetEventSummary(
  tenantId: string,
  since: Date = daysAgo(30),
): Promise<GenticWidgetEventSummary[]> {
  const grouped = await prisma.askbWidgetAnalyticsEvent.groupBy({
    by: ['eventType'],
    where: { tenantId, timestamp: { gte: since } },
    _count: { _all: true },
  });

  return grouped
    .map((row) => ({
      eventType: row.eventType,
      count: row._count._all,
    }))
    .sort((a, b) => b.count - a.count);
}

export async function loadGenticAuditFeed(
  tenantId: string,
  limit = 100,
): Promise<GenticAuditEntry[]> {
  const take = Math.min(100, Math.floor(limit / 3) + 1);

  const [activityRows, integrationRows, schedulerRows] = await Promise.all([
    prisma.askbAgentActivityLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take,
    }),
    prisma.integrationAuditEvent.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        connectionId: true,
        opId: true,
        outcome: true,
        latencyMs: true,
        createdAt: true,
        errorClass: true,
      },
    }),
    prisma.askbAgentSchedulerLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take,
    }),
  ]);

  const queryTraceTake = Math.min(20, Math.floor(limit / 5));
  const queryTraceRows = await prisma.askbKnowledgeQueryTrace.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: queryTraceTake,
    select: {
      id: true,
      queryText: true,
      resultCount: true,
      deniedRead: true,
      createdAt: true,
    },
  });

  const entries: GenticAuditEntry[] = [
    ...queryTraceRows.map((row) => ({
      id: `query:${row.id}`,
      source: 'activity' as const,
      timestamp: row.createdAt.toISOString(),
      title: 'knowledge_query',
      detail: `${row.queryText.slice(0, 80)}${row.queryText.length > 80 ? '…' : ''} · ${row.resultCount} results${row.deniedRead ? ' · denied' : ''}`,
    })),
    ...activityRows.map((row) => ({
      id: `activity:${row.id}`,
      source: 'activity' as const,
      timestamp: row.createdAt.toISOString(),
      title: row.eventType,
      detail: row.agentId ? `Agent ${row.agentId}` : 'Agent activity',
      agentId: row.agentId,
    })),
    ...integrationRows.map((row) => ({
      id: `integration:${row.id}`,
      source: 'integration' as const,
      timestamp: row.createdAt.toISOString(),
      title: row.opId,
      detail: `${row.outcome} · ${row.latencyMs}ms${row.errorClass ? ` · ${row.errorClass}` : ''}`,
      connectionId: row.connectionId,
      outcome: row.outcome,
    })),
    ...schedulerRows.map((row) => ({
      id: `scheduler:${row.id}`,
      source: 'scheduler' as const,
      timestamp: row.createdAt.toISOString(),
      title: row.status,
      detail: `${row.scheduleType ?? 'schedule'} · agent ${row.agentId}`,
      agentId: row.agentId,
      outcome: row.status,
    })),
  ];

  return entries
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit);
}

export async function loadGenticPiiSummary(tenantId: string): Promise<GenticPiiSummary> {
  const [aggregate, recent] = await Promise.all([
    prisma.askbIngestTransform.aggregate({
      where: { tenantId },
      _sum: { redactionCount: true, mappingCount: true },
      _count: true,
    }),
    prisma.askbIngestTransform.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        ingestJobId: true,
        redactionCount: true,
        mappingCount: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    transformCount: aggregate._count,
    totalRedactions: aggregate._sum.redactionCount ?? 0,
    totalMappings: aggregate._sum.mappingCount ?? 0,
    recent: recent.map((row) => ({
      id: row.id,
      ingestJobId: row.ingestJobId,
      redactionCount: row.redactionCount,
      mappingCount: row.mappingCount,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function loadGenticBilling(
  tenantId: string,
  limit = 100,
): Promise<GenticBillingSummary> {
  const rows = await prisma.taskBilling.findMany({
    where: { tenantId },
    orderBy: { startTime: 'desc' },
    take: Math.min(200, limit),
  });

  const mapped: GenticBillingRow[] = rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    model: row.model,
    tokenInput: row.tokenInput,
    tokenOutput: row.tokenOutput,
    tokenTotal: row.tokenTotal,
    cost: row.cost,
    status: row.status,
    startTime: row.startTime.toISOString(),
    endTime: row.endTime?.toISOString() ?? null,
  }));

  return {
    totalCost: mapped.reduce((sum, row) => sum + row.cost, 0),
    totalTokens: mapped.reduce((sum, row) => sum + row.tokenTotal, 0),
    completedCount: mapped.filter((row) => row.status === 'completed').length,
    failedCount: mapped.filter((row) => row.status === 'failed').length,
    rows: mapped,
  };
}

export async function loadGenticQueryTraces(
  tenantId: string,
  limit = 50,
): Promise<GenticQueryTraceRow[]> {
  const rows = await prisma.askbKnowledgeQueryTrace.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: Math.min(200, limit),
    select: {
      id: true,
      knowledgeCollectionId: true,
      queryText: true,
      resultCount: true,
      latencyMs: true,
      degradedRead: true,
      deniedRead: true,
      createdAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    knowledgeCollectionId: row.knowledgeCollectionId,
    queryText: row.queryText,
    resultCount: row.resultCount,
    latencyMs: row.latencyMs,
    degradedRead: row.degradedRead,
    deniedRead: row.deniedRead,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function loadGenticIntegrationAudit(
  tenantId: string,
  limit = 100,
): Promise<GenticIntegrationAuditRow[]> {
  const rows = await prisma.integrationAuditEvent.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: Math.min(200, limit),
    select: {
      id: true,
      connectionId: true,
      opId: true,
      outcome: true,
      latencyMs: true,
      createdAt: true,
      errorClass: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    connectionId: row.connectionId,
    opId: row.opId,
    outcome: row.outcome,
    latencyMs: row.latencyMs,
    createdAt: row.createdAt.toISOString(),
    errorClass: row.errorClass,
  }));
}

export async function loadGenticObservabilitySummary(
  tenantId: string,
): Promise<GenticObservabilitySummary> {
  const since7d = daysAgo(7);
  const since30d = daysAgo(30);

  const [
    activityLast7d,
    widgetEventsLast7d,
    sessionStartsLast7d,
    integrationAuditsLast7d,
    billingAgg,
    piiAgg,
  ] = await Promise.all([
    prisma.askbAgentActivityLog.count({
      where: { tenantId, createdAt: { gte: since7d } },
    }),
    prisma.askbWidgetAnalyticsEvent.count({
      where: { tenantId, timestamp: { gte: since7d } },
    }),
    prisma.askbWidgetAnalyticsEvent.count({
      where: { tenantId, eventType: 'session_start', timestamp: { gte: since7d } },
    }),
    prisma.integrationAuditEvent.count({
      where: { tenantId, createdAt: { gte: since7d } },
    }),
    prisma.taskBilling.aggregate({
      where: { tenantId, startTime: { gte: since30d } },
      _sum: { cost: true },
    }),
    prisma.askbIngestTransform.aggregate({
      where: { tenantId },
      _sum: { redactionCount: true },
    }),
  ]);

  return {
    activityLast7d,
    widgetEventsLast7d,
    sessionStartsLast7d,
    integrationAuditsLast7d,
    billingCostLast30d: billingAgg._sum.cost ?? 0,
    totalRedactions: piiAgg._sum.redactionCount ?? 0,
  };
}
