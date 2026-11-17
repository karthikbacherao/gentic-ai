import { Prisma } from '@/generated/prisma';
import {
  decodeNullableString,
  decodeStoredJson,
  decodeStoredString,
  encodeJsonForStorage,
  encodeNullableStringForStorage,
  encodeStringForStorage,
  normalizeEmail,
} from '@/lib/crypto';
import { emailHashLookupCandidates, resolveEmailHash } from '@/lib/crypto/email-hash';
import { eventAnalyticsCtx, waitlistFieldCtx } from '@/lib/crypto/field-contexts';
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

function waitlistCtx(
  tenantId: string,
  emailHash: string,
  column: 'email' | 'background' | 'stage' | 'bottleneck' | 'metadata',
) {
  return waitlistFieldCtx(tenantId, emailHash, column);
}

function toWaitlist(row: {
  id: string;
  tenantId: string;
  sessionId: string | null;
  email: string;
  emailHash: string;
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
  const hash = row.emailHash;
  return {
    id: row.id,
    tenantId: row.tenantId,
    sessionId: row.sessionId,
    email: decodeStoredString(row.email, waitlistCtx(row.tenantId, hash, 'email')),
    status: row.status,
    background: decodeNullableString(
      row.background,
      waitlistCtx(row.tenantId, hash, 'background'),
    ),
    stage: decodeNullableString(row.stage, waitlistCtx(row.tenantId, hash, 'stage')),
    bottleneck: decodeNullableString(
      row.bottleneck,
      waitlistCtx(row.tenantId, hash, 'bottleneck'),
    ),
    surveyCompletedAt: row.surveyCompletedAt?.toISOString() ?? null,
    source: row.source,
    metadata: asMetadata(
      row.metadata == null
        ? null
        : decodeStoredJson(row.metadata, waitlistCtx(row.tenantId, hash, 'metadata')),
    ),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Analytics rows predate at-rest encryption (marketing landing page_view / cta_click).
 * Always dual-read so fail-closed global policy cannot wipe the whole funnel list.
 */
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
  const uaCtx = eventAnalyticsCtx(row.tenantId, 'userAgent', row.sessionId);
  const propsCtx = eventAnalyticsCtx(row.tenantId, 'properties', row.sessionId);
  let userAgent: string | null = null;
  let properties: Record<string, unknown> | null = null;
  try {
    userAgent = decodeNullableString(row.userAgent, uaCtx, 'dual-read');
  } catch (error) {
    console.warn('event userAgent decode skipped', row.id, error);
  }
  try {
    properties =
      row.properties == null
        ? null
        : asMetadata(decodeStoredJson(row.properties, propsCtx, 'dual-read'));
  } catch (error) {
    console.warn('event properties decode skipped', row.id, error);
  }
  return {
    id: row.id,
    tenantId: row.tenantId,
    sessionId: row.sessionId,
    eventType: row.eventType,
    eventName: row.eventName,
    path: row.path,
    referrer: row.referrer,
    userAgent,
    properties,
    createdAt: row.createdAt.toISOString(),
  };
}

async function findWaitlistByEmail(tenantId: string, email: string) {
  const prisma = getPrisma();
  for (const emailHash of emailHashLookupCandidates(email)) {
    const row = await prisma.startupStudioWaitlist.findUnique({
      where: { tenantId_emailHash: { tenantId, emailHash } },
    });
    if (row) return row;
  }
  return null;
}

export function createPrismaWaitlistService(): WaitlistService {
  return {
    async createOrGet(input: CreateWaitlistInput) {
      try {
        const email = normalizeEmail(input.email);
        if (!email.includes('@')) {
          return fail('Valid email address is required');
        }

        const existing = await findWaitlistByEmail(input.tenantId, email);
        if (existing) {
          return ok(toWaitlist(existing));
        }

        const emailHash = resolveEmailHash(email);
        const prisma = getPrisma();
        const created = await prisma.startupStudioWaitlist.create({
          data: {
            tenantId: input.tenantId,
            email: encodeStringForStorage(
              email,
              waitlistCtx(input.tenantId, emailHash, 'email'),
            ),
            emailHash,
            sessionId: input.sessionId ?? null,
            source: input.source ?? 'landing',
            metadata:
              input.metadata == null
                ? undefined
                : (encodeJsonForStorage(
                    input.metadata,
                    waitlistCtx(input.tenantId, emailHash, 'metadata'),
                  ) as Prisma.InputJsonValue),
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
        const email = normalizeEmail(input.email);
        const existing = await findWaitlistByEmail(input.tenantId, email);
        if (!existing) {
          return fail('Waitlist entry not found for email');
        }

        const hash = existing.emailHash;
        const priorMeta = asMetadata(
          existing.metadata == null
            ? null
            : decodeStoredJson(
                existing.metadata,
                waitlistCtx(input.tenantId, hash, 'metadata'),
              ),
        );
        const mergedMetadata = {
          ...(priorMeta ?? {}),
          ...(input.metadata ?? {}),
        };

        const updated = await getPrisma().startupStudioWaitlist.update({
          where: { id: existing.id },
          data: {
            background: encodeNullableStringForStorage(
              input.background,
              waitlistCtx(input.tenantId, hash, 'background'),
            ),
            stage: encodeNullableStringForStorage(
              input.stage,
              waitlistCtx(input.tenantId, hash, 'stage'),
            ),
            bottleneck: encodeNullableStringForStorage(
              input.bottleneck,
              waitlistCtx(input.tenantId, hash, 'bottleneck'),
            ),
            status: 'qualified',
            surveyCompletedAt: new Date(),
            metadata: encodeJsonForStorage(
              mergedMetadata,
              waitlistCtx(input.tenantId, hash, 'metadata'),
            ) as Prisma.InputJsonValue,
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
        const row = await findWaitlistByEmail(tenantId, normalizeEmail(email));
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
        const sessionId = input.sessionId ?? null;
        // Encrypt with session logical key first; row id unknown pre-insert.
        const userAgentStored = encodeNullableStringForStorage(
          input.userAgent ?? null,
          eventAnalyticsCtx(input.tenantId, 'userAgent', sessionId),
        );
        const propertiesStored =
          input.properties == null
            ? undefined
            : (encodeJsonForStorage(
                input.properties,
                eventAnalyticsCtx(input.tenantId, 'properties', sessionId),
              ) as Prisma.InputJsonValue);

        const created = await prisma.startupStudioEvent.create({
          data: {
            tenantId: input.tenantId,
            sessionId,
            eventType: input.eventType,
            eventName: input.eventName,
            path: input.path ?? null,
            referrer: input.referrer ?? null,
            userAgent: userAgentStored,
            properties: propertiesStored,
          },
        });
        return ok(toEvent(created));
      } catch (error) {
        console.error('track event error', error);
        return fail('Failed to track event');
      }
    },
    async listByTenant({ tenantId, eventTypes, limit = 5000 }) {
      try {
        const prisma = getPrisma();
        const rows = await prisma.startupStudioEvent.findMany({
          where: {
            tenantId,
            ...(eventTypes?.length ? { eventType: { in: eventTypes } } : {}),
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        });
        // Per-row decode: one corrupt/legacy row must not zero painted-door Measure.
        const events: EventRecord[] = [];
        for (const row of rows) {
          try {
            events.push(toEvent(row));
          } catch (error) {
            console.warn('listByTenant skipped event row', row.id, error);
          }
        }
        return ok(events);
      } catch (error) {
        console.error('listByTenant events error', error);
        return fail('Failed to list events');
      }
    },
  };
}
