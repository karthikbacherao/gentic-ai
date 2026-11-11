import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { IDEATION_ARTIFACT_KEYS } from '@/lib/ideation/artifacts/keys';

/** True when Ideation has progressed past unlock (any ideation artifact or cursor). */
export async function hasIdeationStarted(tenantId: string, userId: string): Promise<boolean> {
  for (const artifactKey of Object.values(IDEATION_ARTIFACT_KEYS)) {
    const row = await getLatestArtifact({ tenantId, userId, artifactKey });
    if (row) return true;
  }
  const progress = await getFounderStageProgress(tenantId, userId);
  const ideation = progress.find((row) => row.stageId === 'ideation');
  return Boolean(ideation?.currentStep);
}
