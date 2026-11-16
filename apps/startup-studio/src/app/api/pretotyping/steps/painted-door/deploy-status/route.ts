import { NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage63DeployDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { getStudioExperimentLanding } from '@/lib/pretotyping/painted-door/studio-client';
import { prereqJson, requireStage63Writable } from '@/lib/pretotyping/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapDeploy(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage63DeployDraft {
  if (!artifact) return emptyStage63DeployDraft();
  const payload = artifact.payload as { draft?: Stage63DeployDraft; locked?: Stage63DeployDraft };
  if (payload?.draft) return { ...emptyStage63DeployDraft(), ...payload.draft };
  if (payload?.locked) return { ...emptyStage63DeployDraft(), ...payload.locked };
  return { ...emptyStage63DeployDraft(), ...(payload as Stage63DeployDraft) };
}

export async function GET() {
  const gate = await requireStage63Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let deploy = unwrapDeploy(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    }),
  );

  if (deploy.studioExperimentLandingId && deploy.status !== 'ready') {
    try {
      const landing = await getStudioExperimentLanding(deploy.studioExperimentLandingId);
      deploy = {
        ...deploy,
        status: landing.status === 'ready' ? 'ready' : deploy.status,
        appUrl: landing.appUrl || deploy.appUrl,
        vercelProjectId: landing.vercelProjectId || deploy.vercelProjectId,
        agentId: landing.agentId || deploy.agentId,
        runId: landing.runId || deploy.runId,
        errorMessage: landing.errorMessage,
      };
      await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: 'pretotyping',
        artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
        payload: { draft: deploy },
      });
    } catch {
      // keep stored deploy
    }
  }

  return NextResponse.json({ deploy });
}
