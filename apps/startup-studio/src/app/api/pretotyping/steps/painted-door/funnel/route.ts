import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getEventsService } from '@/lib/db';
import {
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage62Draft,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { aggregatePaintedDoorFunnel } from '@/lib/pretotyping/painted-door/funnel';
import { prereqJson, requireStage62Locked } from '@/lib/pretotyping/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrap<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  empty: () => T,
): T {
  if (!artifact) return empty();
  const payload = artifact.payload as { draft?: T; locked?: T };
  if (payload?.locked) return { ...empty(), ...payload.locked };
  if (payload?.draft) return { ...empty(), ...payload.draft };
  return { ...empty(), ...(payload as T) };
}

export async function GET() {
  const gate = await requireStage62Locked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const [copyArt, deployArt, stage62Art] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE62_ARTIFACT_KEY,
    }),
  ]);

  const copy = unwrap<Stage63CopyDraft>(copyArt, emptyStage63CopyDraft);
  const deploy = unwrap<Stage63DeployDraft>(deployArt, emptyStage63DeployDraft);
  const stage62 = unwrap<Stage62Draft>(stage62Art, emptyStage62Draft);

  const eventsRes = await getEventsService().listByTenant({
    tenantId: user.tenantId,
    eventTypes: [
      'page_view',
      'cta_click',
      'email_submit',
      'survey_start',
      'survey_complete',
    ],
    limit: 8000,
  });
  const events = eventsRes.success ? eventsRes.data : [];
  if (eventsRes.success === false) {
    console.error('painted-door funnel listByTenant failed', eventsRes.error);
  }
  // Prefer founder-scoped events when properties.founderUserId present
  const scoped = events.filter((e) => {
    const props = e.properties as Record<string, unknown> | null;
    if (!props?.founderUserId) return true;
    return props.founderUserId === user.userId;
  });

  const funnel = aggregatePaintedDoorFunnel({
    events: scoped,
    copy,
    deploy,
    experiments: stage62.experiments,
  });

  return NextResponse.json({
    ...funnel,
    ...(eventsRes.success === false
      ? { warning: 'Event list failed — funnel counts may be incomplete.' }
      : {}),
  });
}
