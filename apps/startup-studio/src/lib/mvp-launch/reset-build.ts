import { deleteArtifactsByKeys } from '@/lib/founder-fit/artifacts/store';
import { updateMvpLaunchCursor } from '@/lib/founder-fit/progress';
import {
  PHASE72_MASTER_ARTIFACT_KEY,
  STAGE722_BUILD_ARTIFACT_KEY,
  STAGE723_PROGRESS_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';

/**
 * Clear Start-build + progress (+ optional phase 7.2 master) so the founder can
 * re-run Start MVP build without wiping homepage copy or earlier phases.
 */
export async function resetMvpLaunchBuild(input: {
  tenantId: string;
  userId: string;
  includeMaster?: boolean;
}): Promise<{ deleted: number }> {
  const artifactKeys = [
    STAGE722_BUILD_ARTIFACT_KEY,
    STAGE723_PROGRESS_ARTIFACT_KEY,
    ...(input.includeMaster ? [PHASE72_MASTER_ARTIFACT_KEY] : []),
  ];
  const deleted = await deleteArtifactsByKeys({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKeys,
  });
  await updateMvpLaunchCursor({
    tenantId: input.tenantId,
    userId: input.userId,
    currentStep: 'build',
    currentScreen: 'process',
  });
  return { deleted };
}
