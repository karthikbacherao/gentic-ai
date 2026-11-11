import { NextRequest, NextResponse } from 'next/server';
import { ideationFrameworkLibrary } from '@/cms/ideation';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateIdeationCursor } from '@/lib/founder-fit/progress';
import {
  assertFreeformCap,
  BACKLOG_ARTIFACT_KEY,
  backlogDraftSchema,
  backlogLockedSchema,
  defaultResearchConfig,
  type BacklogDraft,
} from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import {
  FRAMEWORK_ARTIFACT_KEY,
  type IdeationFrameworkId,
} from '@/lib/ideation/artifacts/framework-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { finalizeDiscoveryIdeas, countFinalIdeas } from '@/lib/ideation/discovery/finalize-ideas';
import { refineDiscoveryIdeas } from '@/lib/ideation/discovery/refine-ideas';
import { projectBacklogFacts } from '@/lib/ideation/project';
import {
  prereqJson,
  requireDiscoveryWritable,
  requireIdeationUnlocked,
} from '@/lib/ideation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function loadBoundaryAndFramework(tenantId: string, userId: string) {
  const [boundary, framework] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: BOUNDARY_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: FRAMEWORK_ARTIFACT_KEY }),
  ]);
  const grid = (boundary?.payload as { locked?: { opportunityGridSpec?: Record<string, unknown> } })
    ?.locked?.opportunityGridSpec;
  const frameworkLocked = (framework?.payload as {
    locked?: { selectedFramework?: IdeationFrameworkId };
  })?.locked;
  return { grid, frameworkLocked };
}

export async function PUT(request: NextRequest) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const action =
    typeof body === 'object' && body && 'action' in body
      ? String((body as { action?: unknown }).action || '')
      : '';

  const draftInput =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body;

  const parsed = backlogDraftSchema.safeParse(draftInput);
  if (!parsed.success && action !== 'refine' && action !== 'finalize') {
    return NextResponse.json(
      { error: 'Invalid draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let draft: BacklogDraft = parsed.success
    ? {
        ...parsed.data,
        researchConfig: parsed.data.researchConfig || defaultResearchConfig(),
      }
    : backlogDraftSchema.parse({});

  if (action === 'refine' || action === 'finalize') {
    const { grid, frameworkLocked } = await loadBoundaryAndFramework(user.tenantId, user.userId);
    if (!grid || !frameworkLocked?.selectedFramework) {
      return NextResponse.json(
        { error: 'Boundary and framework must be locked first' },
        { status: 403 },
      );
    }
    const frameworkId = frameworkLocked.selectedFramework;
    const frameworkLabel = ideationFrameworkLibrary[frameworkId].title;

    if (action === 'refine') {
      if (!(draft.ideas || []).length) {
        return NextResponse.json({ error: 'Add freeform ideas before refining' }, { status: 400 });
      }
      draft = {
        ...draft,
        discoveryStage: 'refine',
        ideas: refineDiscoveryIdeas({
          ideas: draft.ideas,
          probes: (draft.probes || []).map((probe) => ({
            id: probe.id,
            prompt: probe.prompt,
            answer: probe.answer,
          })),
          frameworkId,
          frameworkLabel,
          grid: {
            acvFloorUsd: Number(grid.acvFloorUsd) || 10_000,
            disqualifiedCategories: Array.isArray(grid.disqualifiedCategories)
              ? (grid.disqualifiedCategories as string[])
              : [],
            allowedModels: Array.isArray(grid.allowedModels)
              ? (grid.allowedModels as string[])
              : [],
            targetVertical: String(grid.targetVertical || ''),
            targetBuyerClass: String(grid.targetBuyerClass || ''),
          },
        }),
      };
    } else {
      draft = {
        ...draft,
        discoveryStage: 'final',
        ideas: finalizeDiscoveryIdeas(draft.ideas || []),
      };
    }
  } else {
    const freeformError = assertFreeformCap(draft.ideas);
    if (freeformError) {
      return NextResponse.json({ error: freeformError }, { status: 400 });
    }
  }

  const screen =
    typeof body === 'object' &&
    body &&
    'screen' in body &&
    typeof (body as { screen?: unknown }).screen === 'string'
      ? (body as { screen: string }).screen
      : 'tasks';

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    payload: draft,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'discovery',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft, action: action || 'save' });
}

export async function POST(request: NextRequest) {
  const session = await requireIdeationUnlocked();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BACKLOG_ARTIFACT_KEY,
  });
  if (existing?.status === 'locked') {
    return NextResponse.json({ artifact: existing, locked: true });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftInput =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body;
  const draftParsed = backlogDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid backlog draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const ideas = draftParsed.data.ideas || [];
  if (!countFinalIdeas(ideas)) {
    return NextResponse.json(
      {
        error:
          'Complete Discovery through Final ideas (draft final data-driven versions) before locking',
      },
      { status: 400 },
    );
  }

  const lockedParsed = backlogLockedSchema.safeParse({
    ideas,
    scrapedReviewCount: draftParsed.data.scrapedReviewCount,
    fieldAuditCount: draftParsed.data.fieldAuditCount,
    researchJobIds: draftParsed.data.researchJobIds,
    discoveryStage: 'final',
  });
  if (!lockedParsed.success) {
    return NextResponse.json(
      { error: 'Add at least one backlog idea before locking', details: lockedParsed.error.flatten() },
      { status: 400 },
    );
  }

  const freeformError = assertFreeformCap(lockedParsed.data.ideas);
  if (freeformError) {
    return NextResponse.json({ error: freeformError }, { status: 400 });
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    payload: {
      draft: { ...draftParsed.data, discoveryStage: 'final' },
      locked: lockedParsed.data,
    },
  });

  await projectBacklogFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: lockedParsed.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'triage',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: lockedParsed.data });
}
