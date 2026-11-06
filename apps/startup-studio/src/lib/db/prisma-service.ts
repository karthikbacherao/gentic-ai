import { Prisma } from '@/generated/prisma';
import { getPrisma } from './client';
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

function ok<T>(data: T): DatabaseResponse<T> {
  return { success: true, data };
}

function fail(error: string): DatabaseResponse<never> {
  return { success: false, error };
}

function asMetadata(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toWaitlist(row: {
  id: string;
  tenantId: string;
  sessionId: string | null;
  email: string;
  status: string;
  background: string | null;
  stage: string | null;
  bottleneck: string | null;
  surveyCompletedAt: Date | null;
  source: string | null;
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
}): WaitlistRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    sessionId: row.sessionId,
    email: row.email,
    status: row.status,
    background: row.background,
    stage: row.stage,
    bottleneck: row.bottleneck,
    surveyCompletedAt: row.surveyCompletedAt?.toISOString() ?? null,
    source: row.source,
    metadata: asMetadata(row.metadata),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toEvent(row: {
  id: string;
  tenantId: string;
  sessionId: string | null;
  eventType: string;
  eventName: string;
  path: string | null;
  referrer: string | null;
  userAgent: string | null;
  properties: Prisma.JsonValue | null;
  createdAt: Date;
}): EventRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    sessionId: row.sessionId,
    eventType: row.eventType,
    eventName: row.eventName,
    path: row.path,
    referrer: row.referrer,
    userAgent: row.userAgent,
    properties: asMetadata(row.properties),
    createdAt: row.createdAt.toISOString(),
  };
}

export function createPrismaWaitlistService(): WaitlistService {
  return {
    async createOrGet(input: CreateWaitlistInput) {
      try {
        const email = input.email.trim().toLowerCase();
        if (!email.includes('@')) {
          return fail('Valid email address is required');
        }

        const prisma = getPrisma();
        const existing = await prisma.startupStudioWaitlist.findUnique({
          where: {
            tenantId_email: { tenantId: input.tenantId, email },
          },
        });

        if (existing) {
          return ok(toWaitlist(existing));
        }

        const created = await prisma.startupStudioWaitlist.create({
          data: {
            tenantId: input.tenantId,
            email,
            sessionId: input.sessionId ?? null,
            source: input.source ?? 'landing',
            metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
            status: 'pending',
          },
        });

        return ok(toWaitlist(created));
      } catch (error) {
        console.error('createOrGet waitlist error', error);
        return fail('Failed to save waitlist entry');
      }
    },

    async completeSurvey(input: UpdateWaitlistSurveyInput) {
      try {
        const email = input.email.trim().toLowerCase();
        const prisma = getPrisma();
        const existing = await prisma.startupStudioWaitlist.findUnique({
          where: {
            tenantId_email: { tenantId: input.tenantId, email },
          },
        });

        if (!existing) {
          return fail('Waitlist entry not found for email');
        }

        const mergedMetadata = {
          ...(asMetadata(existing.metadata) ?? {}),
          ...(input.metadata ?? {}),
        };

        const updated = await prisma.startupStudioWaitlist.update({
          where: { id: existing.id },
          data: {
            background: input.background,
            stage: input.stage,
            bottleneck: input.bottleneck,
            status: 'qualified',
            surveyCompletedAt: new Date(),
            metadata: mergedMetadata as Prisma.InputJsonValue,
          },
        });

        return ok(toWaitlist(updated));
      } catch (error) {
        console.error('completeSurvey waitlist error', error);
        return fail('Failed to save survey answers');
      }
    },

    async findByEmail(tenantId, email) {
      try {
        const prisma = getPrisma();
        const row = await prisma.startupStudioWaitlist.findUnique({
          where: {
            tenantId_email: {
              tenantId,
              email: email.trim().toLowerCase(),
            },
          },
        });
        return ok(row ? toWaitlist(row) : null);
      } catch (error) {
        console.error('findByEmail waitlist error', error);
        return fail('Failed to look up waitlist entry');
      }
    },
  };
}

export function createPrismaEventsService(): EventsService {
  return {
    async track(input: CreateEventInput) {
      try {
        const prisma = getPrisma();
        const created = await prisma.startupStudioEvent.create({
          data: {
            tenantId: input.tenantId,
            sessionId: input.sessionId ?? null,
            eventType: input.eventType,
            eventName: input.eventName,
            path: input.path ?? null,
            referrer: input.referrer ?? null,
            userAgent: input.userAgent ?? null,
            properties: (input.properties ?? undefined) as Prisma.InputJsonValue | undefined,
          },
        });
        return ok(toEvent(created));
      } catch (error) {
        console.error('track event error', error);
        return fail('Failed to track event');
      }
    },
  };
}
