import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  BACKLOG_ARTIFACT_KEY,
  backlogDraftSchema,
} from '@/lib/ideation/artifacts/backlog-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { prereqJson, requireDiscoveryWritable } from '@/lib/ideation/prerequisites';
import { getResearchJob } from '@/lib/ideation/research/job-store';
import { approveResearchPlan, refreshResearchJob } from '@/lib/ideation/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ jobId: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const { jobId } = await context.params;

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
  });

  if (refreshed.extractedIdeas.length && draftParsed.success) {
    const nextDraft = {
      ...draftParsed.data,
      ideas: refreshed.mergedIdeas,
      researchJobIds: [...new Set([...(draftParsed.data.researchJobIds || []), jobId])],
    };
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: IDEATION_STAGE_ID,
      artifactKey: BACKLOG_ARTIFACT_KEY,
      payload: nextDraft,
    });
    return NextResponse.json({
      job: refreshed.job,
      extractedIdeas: refreshed.extractedIdeas,
      draft: nextDraft,
    });
  }

  return NextResponse.json({
    job: refreshed.job,
    extractedIdeas: refreshed.extractedIdeas,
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
