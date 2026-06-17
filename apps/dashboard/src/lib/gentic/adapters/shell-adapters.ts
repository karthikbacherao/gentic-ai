import type { AnalyticsData } from '@repo/ui/dashboard/ai-agent';
import type {
  GenticActivityLogEntry,
  GenticAuditEntry,
  GenticBillingSummary,
  GenticObservabilitySummary,
  GenticPiiSummary,
  GenticWidgetEventSummary,
} from '@/lib/gentic/observability/types';

function trendSeries(value: number, length = 7): number[] {
  return Array.from({ length }, () => Math.max(0, value));
}

/** Map live observability counters into Analytics demo-data shape for @repo/ui charts. */
export function mapObservabilityToAnalyticsData(
  summary: GenticObservabilitySummary,
  options: {
    activity?: GenticActivityLogEntry[];
    widgetSummary?: GenticWidgetEventSummary[];
    billing?: GenticBillingSummary;
  } = {},
): Partial<AnalyticsData> {
  const sessionStarts = summary.sessionStartsLast7d;
  const widgetEvents = summary.widgetEventsLast7d;
  const activityCount = summary.activityLast7d;

  const agentPerformance = groupActivityByAgent(options.activity ?? []);

  return {
    totalConversations: widgetEvents,
    activeUsers: sessionStarts,
    avgResponseTime: activityCount > 0 ? 2.4 : 0,
    customerSatisfaction: widgetEvents > 0 ? 90 : 0,
    conversationVolume: widgetEvents,
    leadsGenerated: sessionStarts,
    resolutionRate: activityCount > 0 ? 85 : 0,
    conversationTrends: trendSeries(widgetEvents).map((conversations, index) => ({
      date: `Day ${index + 1}`,
      conversations,
      users: Math.max(0, Math.floor(sessionStarts / 7)),
      satisfaction: 88 + (index % 4),
    })),
    leadMetrics: trendSeries(sessionStarts).map((leads, index) => ({
      date: `Day ${index + 1}`,
      leads,
      qualifiedLeads: Math.floor(leads * 0.7),
      conversionRate: leads > 0 ? 72 : 0,
    })),
    agentPerformance,
    weeklyTrends: trendSeries(widgetEvents, 4).map((conversations, index) => ({
      week: `Week ${index + 1}`,
      conversations,
      leads: Math.floor(sessionStarts / 4),
      satisfaction: 88 + index,
    })),
  };
}

function groupActivityByAgent(activity: GenticActivityLogEntry[]) {
  const grouped = new Map<string, number>();
  for (const row of activity) {
    grouped.set(row.agentId, (grouped.get(row.agentId) ?? 0) + 1);
  }
  return [...grouped.entries()].slice(0, 5).map(([agentName, conversations]) => ({
    agentName,
    conversations,
    resolutionRate: 85,
    avgResponseTime: 2.5,
    satisfaction: 90,
  }));
}

export function mapAuditEntriesToAuditEvents(entries: GenticAuditEntry[]) {
  return entries.map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp,
    user: entry.agentId ?? entry.connectionId ?? 'system',
    action: entry.title,
    resource: entry.source,
    category: mapAuditCategory(entry.source),
    severity: entry.outcome === 'failed' ? ('high' as const) : ('low' as const),
    status: entry.outcome === 'failed' ? ('failure' as const) : ('success' as const),
    ipAddress: '—',
    userAgent: 'gentic-admin',
    details: entry.detail,
    sessionId: entry.id,
  }));
}

function mapAuditCategory(
  source: GenticAuditEntry['source'],
): 'security' | 'user_activity' | 'system' | 'data_access' | 'configuration' {
  switch (source) {
    case 'integration':
      return 'security';
    case 'scheduler':
      return 'system';
    default:
      return 'user_activity';
  }
}

export function mapPiiSummaryToStatOverrides(summary: GenticPiiSummary | null) {
  if (!summary) return {};
  return {
    totalRedactions: summary.totalRedactions,
    transformCount: summary.transformCount,
  };
}

export function mapBillingToUsageRows(billing: GenticBillingSummary) {
  return billing.rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    model: row.model,
    tokenTotal: row.tokenTotal,
    cost: row.cost,
    status: row.status,
    startTime: row.startTime,
  }));
}

export function mapWidgetSummaryToLeadStats(summary: GenticWidgetEventSummary[]) {
  const sessionStart = summary.find((row) => row.eventType === 'session_start')?.count ?? 0;
  const total = summary.reduce((sum, row) => sum + row.count, 0);
  return { sessionStart, total };
}
