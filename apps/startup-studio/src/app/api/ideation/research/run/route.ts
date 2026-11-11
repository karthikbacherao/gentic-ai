import { NextRequest, NextResponse } from 'next/server';
import { ideationFrameworkLibrary } from '@/cms/ideation';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  BACKLOG_ARTIFACT_KEY,
  backlogDraftSchema,
  defaultResearchConfig,
  type BacklogDraft,
} from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { FRAMEWORK_ARTIFACT_KEY } from '@/lib/ideation/artifacts/framework-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { prereqJson, requireDiscoveryWritable } from '@/lib/ideation/prerequisites';
import { startResearchSuite } from '@/lib/ideation/research/run-suite';
import { mergeIdeas } from '@/lib/ideation/research/extract-backlog';
import { refreshResearchJob } from '@/lib/ideation/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftParsed = backlogDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  const draft: BacklogDraft = draftParsed.success
    ? draftParsed.data
    : backlogDraftSchema.parse({});
  const taskId =
    typeof body === 'object' && body && 'taskId' in body
      ? String((body as { taskId?: unknown }).taskId || '')
      : '';
  const researchTaskId =
    typeof body === 'object' && body && 'researchTaskId' in body
      ? String((body as { researchTaskId?: unknown }).researchTaskId || '')
      : '';
  const baseConfig = draft.researchConfig || defaultResearchConfig();
  const focusedTasks = researchTaskId
    ? baseConfig.tasks.map((task) => ({
        ...task,
        enabled: task.id === researchTaskId,
      }))
    : baseConfig.tasks;
  const config = { ...baseConfig, tasks: focusedTasks };

  const [boundary, framework] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOUNDARY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FRAMEWORK_ARTIFACT_KEY,
    }),
  ]);

  const grid = (boundary?.payload as { locked?: { opportunityGridSpec?: never } })?.locked
    ?.opportunityGridSpec;
  const frameworkLocked = (framework?.payload as {
    locked?: { selectedFramework?: keyof typeof ideationFrameworkLibrary };
  })?.locked;
  if (!grid || !frameworkLocked?.selectedFramework) {
    return NextResponse.json(
      { error: 'Boundary and framework must be locked before research' },
      { status: 403 },
    );
  }

  const frameworkId = frameworkLocked.selectedFramework;
  const started = await startResearchSuite({
    tenantId: user.tenantId,
    userId: user.userId,
    grid,
    frameworkId,
    frameworkLabel: ideationFrameworkLibrary[frameworkId].title,
    config,
  });

  let nextDraft: BacklogDraft = {
    ...draft,
    // Keep original researchConfig enablement; only the run was focused.
    researchConfig: baseConfig,
    researchJobIds: [...new Set([...(draft.researchJobIds || []), started.jobId])],
    tasks: (draft.tasks || []).map((task) =>
      taskId && task.id === taskId
        ? {
            ...task,
            status:
              started.status === 'succeeded'
                ? 'done'
                : started.status === 'failed'
                  ? 'failed'
                  : 'in_progress',
            jobId: started.jobId,
          }
        : task,
    ),
  };

  if (started.status === 'succeeded') {
    const refreshed = await refreshResearchJob({
      tenantId: user.tenantId,
      userId: user.userId,
      jobId: started.jobId,
      existingIdeas: draft.ideas,
    });
    nextDraft = {
      ...nextDraft,
      ideas: mergeIdeas(draft.ideas, refreshed.extractedIdeas),
      scrapedReviewCount: (draft.scrapedReviewCount || 0) + refreshed.extractedIdeas.length,
      tasks: (nextDraft.tasks || []).map((task) =>
        taskId && task.id === taskId ? { ...task, status: 'done', jobId: started.jobId } : task,
      ),
    };
  }

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    payload: nextDraft,
  });

  return NextResponse.json({
    jobId: started.jobId,
    providerId: started.providerId,
    status: started.status,
    draft: nextDraft,
    artifact,
  });
}
