import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  BACKLOG_ARTIFACT_KEY,
  backlogDraftSchema,
  type BacklogDraft,
} from '@/lib/ideation/artifacts/backlog-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { syncTasksForJob } from '@/lib/ideation/discovery/sync-research-tasks';
import { prereqJson, requireDiscoveryWritable } from '@/lib/ideation/prerequisites';
import { getResearchJob } from '@/lib/ideation/research/job-store';
import { approveResearchPlan, refreshResearchJob } from '@/lib/ideation/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ jobId: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const { jobId } = await context.params;
  const forceExtract = request.nextUrl.searchParams.get('reextract') === '1';

  const backlog = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BACKLOG_ARTIFACT_KEY,
  });
  const draftParsed = backlogDraftSchema.safeParse(
    (backlog?.payload as { draft?: unknown })?.draft || backlog?.payload || {},
  );
  const existingIdeas = draftParsed.success ? draftParsed.data.ideas : [];

  const refreshed = await refreshResearchJob({
    tenantId: user.tenantId,
    userId: user.userId,
    jobId,
    existingIdeas,
    forceExtract,
  });

  if (!draftParsed.success) {
    return NextResponse.json({
      job: refreshed.job,
      extractedIdeas: refreshed.extractedIdeas,
    });
  }

  let nextDraft: BacklogDraft = {
    ...draftParsed.data,
    researchJobIds: [...new Set([...(draftParsed.data.researchJobIds || []), jobId])],
  };

  let shouldPersist = false;
  if (refreshed.extractedIdeas.length) {
    nextDraft = {
      ...nextDraft,
      ideas: refreshed.mergedIdeas,
    };
    shouldPersist = true;
  }

  const synced = syncTasksForJob(nextDraft, jobId, refreshed.job.status);
  nextDraft = synced.draft;
  if (synced.changed) shouldPersist = true;

  if (shouldPersist) {
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: IDEATION_STAGE_ID,
      artifactKey: BACKLOG_ARTIFACT_KEY,
      payload: nextDraft,
    });
  }

  return NextResponse.json({
    job: refreshed.job,
    extractedIdeas: refreshed.extractedIdeas,
    draft: nextDraft,
  });
}

export async function POST(request: NextRequest, context: Ctx) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const { jobId } = await context.params;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const action =
    typeof body === 'object' && body && 'action' in body
      ? String((body as { action?: unknown }).action)
      : 'approve';

  if (action === 'approve') {
    const result = await approveResearchPlan({
      tenantId: user.tenantId,
      userId: user.userId,
      jobId,
      approvalMessage:
        typeof body === 'object' && body && 'message' in body
          ? String((body as { message?: unknown }).message || '')
          : undefined,
    });
    return NextResponse.json(result);
  }

  const job = await getResearchJob({
    tenantId: user.tenantId,
    userId: user.userId,
    jobId,
  });
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json({ job });
}
