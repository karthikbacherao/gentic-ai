import { randomUUID } from 'crypto';
import type {
  CreateEventInput,
  CreateWaitlistInput,
  DatabaseResponse,
  EventRecord,
  EventsService,
  UpdateWaitlistSurveyInput,
  WaitlistRecord,
  WaitlistService,
} from './types';

const waitlistStore = new Map<string, WaitlistRecord>();
const eventStore: EventRecord[] = [];

function key(tenantId: string, email: string): string {
  return `${tenantId}::${email.toLowerCase()}`;
}

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function nowIso(): string {
  return new Date().toISOString();
}

export function resetMemoryStoresForTests(): void {
  waitlistStore.clear();
  eventStore.length = 0;
}

export function createMemoryWaitlistService(): WaitlistService {
  return {
    async createOrGet(input: CreateWaitlistInput) {
      const email = input.email.trim().toLowerCase();
      if (!email.includes('@')) {
        return fail('Valid email address is required');
      }

      const existing = waitlistStore.get(key(input.tenantId, email));
      if (existing) {
        return ok(existing);
      }

      const timestamp = nowIso();
      const record: WaitlistRecord = {
        id: randomUUID(),
        tenantId: input.tenantId,
        sessionId: input.sessionId ?? null,
        email,
        status: 'pending',
        background: null,
        stage: null,
        bottleneck: null,
        surveyCompletedAt: null,
        source: input.source ?? 'landing',
        metadata: input.metadata ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      waitlistStore.set(key(input.tenantId, email), record);
      return ok(record);
    },

    async completeSurvey(input: UpdateWaitlistSurveyInput) {
      const email = input.email.trim().toLowerCase();
      const existing = waitlistStore.get(key(input.tenantId, email));
      if (!existing) {
        return fail('Waitlist entry not found for email');
      }

      const updated: WaitlistRecord = {
        ...existing,
        background: input.background,
        stage: input.stage,
        bottleneck: input.bottleneck,
        status: 'qualified',
        surveyCompletedAt: nowIso(),
        metadata: {
          ...(existing.metadata ?? {}),
          ...(input.metadata ?? {}),
        },
        updatedAt: nowIso(),
      };
      waitlistStore.set(key(input.tenantId, email), updated);
      return ok(updated);
    },

    async findByEmail(tenantId, email) {
      return ok(waitlistStore.get(key(tenantId, email.trim().toLowerCase())) ?? null);
    },
  };
}

export function createMemoryEventsService(): EventsService {
  return {
    async track(input: CreateEventInput) {
      const record: EventRecord = {
        id: randomUUID(),
        tenantId: input.tenantId,
        sessionId: input.sessionId ?? null,
        eventType: input.eventType,
        eventName: input.eventName,
        path: input.path ?? null,
        referrer: input.referrer ?? null,
        userAgent: input.userAgent ?? null,
        properties: input.properties ?? null,
        createdAt: nowIso(),
      };
      eventStore.push(record);
      return ok(record);
    },
    async listByTenant({ tenantId, eventTypes, limit = 5000 }) {
      let rows = eventStore.filter((e) => e.tenantId === tenantId);
      if (eventTypes?.length) {
        const set = new Set(eventTypes);
        rows = rows.filter((e) => set.has(e.eventType));
      }
      rows = [...rows].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      return ok(rows.slice(0, limit));
    },
  };
}

/** Test/debug helper — not used by production routes. */
export function listMemoryWaitlist(): WaitlistRecord[] {
  return Array.from(waitlistStore.values());
}

export function listMemoryEvents(): EventRecord[] {
  return [...eventStore];
}
