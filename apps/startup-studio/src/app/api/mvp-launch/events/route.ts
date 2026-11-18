import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getEventsService } from '@/lib/db';
import { resolveAppTenantId } from '@/lib/constants';
import { STAGE722_BUILD_ARTIFACT_KEY } from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyMvpBuildDraft,
  type MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import {
  hashIngestToken,
  verifyIngestToken,
} from '@/lib/pretotyping/painted-door/ingest-token';
import { getFact } from '@/lib/workspace-memory/facts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const eventSchema = z.object({
  event: z.enum(['mvp_page_view', 'mvp_signup', 'mvp_login']),
  occurredAt: z.string().optional(),
  path: z.string().optional(),
  anonId: z.string().optional(),
  properties: z
    .object({
      path: z.string().optional(),
      userBlindId: z.string().optional(),
      cohortInviteId: z.string().optional(),
    })
    .optional(),
});

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: CORS_HEADERS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return json({ error: 'Missing ingest token' }, 401);

  const raw = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ error: 'Invalid event', details: parsed.error.flatten() }, 400);
  }

  const tokenHash = hashIngestToken(token);
  const index = await getFact(
    resolveAppTenantId(),
    'ingest-index',
    `mvp_launch.ingest.${tokenHash}`,
  );

  let tenantId: string | null = null;
  let userId: string | null = null;
  let build: MvpBuildDraft = emptyMvpBuildDraft();

  if (index?.value && typeof index.value === 'object') {
    const v = index.value as { tenantId?: string; userId?: string };
    if (v.tenantId && v.userId) {
      tenantId = v.tenantId;
      userId = v.userId;
      const art = await getLatestArtifact({
        tenantId,
        userId,
        artifactKey: STAGE722_BUILD_ARTIFACT_KEY,
      });
      if (art) {
        const payload = art.payload as { draft?: MvpBuildDraft };
        build = {
          ...emptyMvpBuildDraft(),
          ...(payload.draft || (art.payload as MvpBuildDraft)),
        };
      }
    }
  }

  if (!tenantId || !userId || !verifyIngestToken(token, build.ingestTokenHash)) {
    if (process.env.LAUNCHOS_INGEST_RELAXED === '1') {
      tenantId = resolveAppTenantId();
      userId = 'unknown';
    } else {
      return json({ error: 'Invalid ingest token' }, 401);
    }
  }

  const event = parsed.data;
  const events = getEventsService();
  const tracked = await events.track({
    tenantId,
    sessionId: event.anonId || event.properties?.userBlindId || 'anon',
    eventType: event.event,
    eventName: event.event,
    path: event.path || event.properties?.path,
    referrer: request.headers.get('referer'),
    userAgent: request.headers.get('user-agent'),
    properties: {
      founderUserId: userId,
      source: 'mvp_launch',
      cohortInviteId: event.properties?.cohortInviteId,
      occurredAt: event.occurredAt,
    },
  });

  if (tracked.success === false) {
    return json({ error: tracked.error }, 500);
  }

  return json({ ok: true, id: tracked.data.id }, 201);
}
