export type DatabaseResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export type WaitlistStatus = 'pending' | 'qualified' | 'confirmed';

export type WaitlistRecord = {
  id: string;
  tenantId: string;
  sessionId: string | null;
  email: string;
  status: WaitlistStatus | string;
  background: string | null;
  stage: string | null;
  bottleneck: string | null;
  surveyCompletedAt: string | null;
  source: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateWaitlistInput = {
  tenantId: string;
  email: string;
  sessionId?: string | null;
  source?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type UpdateWaitlistSurveyInput = {
  tenantId: string;
  email: string;
  background: string;
  stage: string;
  bottleneck: string;
  metadata?: Record<string, unknown> | null;
};

export type EventRecord = {
  id: string;
  tenantId: string;
  sessionId: string | null;
  eventType: string;
  eventName: string;
  path: string | null;
  referrer: string | null;
  userAgent: string | null;
  properties: Record<string, unknown> | null;
  createdAt: string;
};

export type CreateEventInput = {
  tenantId: string;
  sessionId?: string | null;
  eventType: string;
  eventName: string;
  path?: string | null;
  referrer?: string | null;
  userAgent?: string | null;
  properties?: Record<string, unknown> | null;
};

export type WaitlistService = {
  createOrGet: (input: CreateWaitlistInput) => Promise<DatabaseResponse<WaitlistRecord>>;
  completeSurvey: (input: UpdateWaitlistSurveyInput) => Promise<DatabaseResponse<WaitlistRecord>>;
  findByEmail: (tenantId: string, email: string) => Promise<DatabaseResponse<WaitlistRecord | null>>;
};

export type EventsService = {
  track: (input: CreateEventInput) => Promise<DatabaseResponse<EventRecord>>;
  /** List events for a tenant (newest first). Optional eventType filter. */
  listByTenant: (input: {
    tenantId: string;
    eventTypes?: string[];
    limit?: number;
  }) => Promise<DatabaseResponse<EventRecord[]>>;
};
