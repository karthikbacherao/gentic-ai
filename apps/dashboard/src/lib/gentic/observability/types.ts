export type GenticActivityLogEntry = {
  id: string;
  agentId: string;
  sessionId: string | null;
  eventType: string;
  payload: unknown;
  createdAt: string;
};

export type GenticWidgetAnalyticsEvent = {
  id: string;
  askbAgentId: string | null;
  sessionId: string | null;
  widgetType: string;
  eventType: string;
  timestamp: string;
  properties: unknown;
};

export type GenticWidgetEventSummary = {
  eventType: string;
  count: number;
};

export type GenticAuditEntry = {
  id: string;
  source: 'activity' | 'integration' | 'scheduler';
  timestamp: string;
  title: string;
  detail: string;
  agentId?: string;
  connectionId?: string;
  outcome?: string;
};

export type GenticPiiTransformRow = {
  id: string;
  ingestJobId: string | null;
  redactionCount: number;
  mappingCount: number;
  createdAt: string;
};

export type GenticPiiSummary = {
  transformCount: number;
  totalRedactions: number;
  totalMappings: number;
  recent: GenticPiiTransformRow[];
};

export type GenticBillingRow = {
  id: string;
  taskId: string;
  model: string;
  tokenInput: number;
  tokenOutput: number;
  tokenTotal: number;
  cost: number;
  status: string;
  startTime: string;
  endTime: string | null;
};

export type GenticBillingSummary = {
  totalCost: number;
  totalTokens: number;
  completedCount: number;
  failedCount: number;
  rows: GenticBillingRow[];
};

export type GenticObservabilitySummary = {
  activityLast7d: number;
  widgetEventsLast7d: number;
  sessionStartsLast7d: number;
  integrationAuditsLast7d: number;
  billingCostLast30d: number;
  totalRedactions: number;
};

export type GenticQueryTraceRow = {
  id: string;
  knowledgeCollectionId: string | null;
  queryText: string;
  resultCount: number;
  latencyMs: number | null;
  degradedRead: boolean;
  deniedRead: boolean;
  createdAt: string;
};

export type GenticIntegrationAuditRow = {
  id: string;
  connectionId: string;
  opId: string;
  outcome: string;
  latencyMs: number;
  createdAt: string;
  errorClass: string | null;
};
