import { deleteArtifactsByKeys } from '@/lib/founder-fit/artifacts/store';
import {
  setStageProgressStatus,
  updateValidationCursor,
} from '@/lib/founder-fit/progress';
import {
  BOARD_ARTIFACT_KEY,
  ICP_ARTIFACT_KEY,
  PHASE4_MASTER_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
} from '@/lib/problem-validation/artifacts/keys';
import { syncValidationUnlock } from '@/lib/problem-validation/sync-unlock';

export const PROBLEM_VALIDATION_RESET_SCOPES = [
  'all',
  'icp',
  'playbook',
  'board',
  'synthesis',
] as const;
export type ProblemValidationResetScope = (typeof PROBLEM_VALIDATION_RESET_SCOPES)[number];

/**
 * Keys cleared for each scope (inclusive of that step and everything downstream).
 */
export function artifactKeysForResetScope(scope: ProblemValidationResetScope): string[] {
  switch (scope) {
    case 'all':
    case 'icp':
      return [
        ICP_ARTIFACT_KEY,
        PLAYBOOK_ARTIFACT_KEY,
        BOARD_ARTIFACT_KEY,
        PHASE4_MASTER_ARTIFACT_KEY,
      ];
    case 'playbook':
      return [PLAYBOOK_ARTIFACT_KEY, BOARD_ARTIFACT_KEY, PHASE4_MASTER_ARTIFACT_KEY];
    case 'board':
      return [BOARD_ARTIFACT_KEY, PHASE4_MASTER_ARTIFACT_KEY];
    case 'synthesis':
      return [PHASE4_MASTER_ARTIFACT_KEY];
    default:
      return [];
  }
}

function cursorForScope(scope: ProblemValidationResetScope): {
  currentStep: string;
  currentScreen: string;
} {
  switch (scope) {
    case 'all':
    case 'icp':
      return { currentStep: 'icp', currentScreen: 'explainer' };
    case 'playbook':
      return { currentStep: 'playbook', currentScreen: 'explainer' };
    case 'board':
      return { currentStep: 'board', currentScreen: 'explainer' };
    case 'synthesis':
      return { currentStep: 'synthesis', currentScreen: 'explainer' };
    default:
      return { currentStep: 'icp', currentScreen: 'explainer' };
  }
}

/**
 * Clear Problem Validation artifacts from `scope` forward and re-open the stage.
 * Does not touch Phase 1–3. Re-locks Hypothesis if Phase 4 master is cleared.
 */
export async function resetProblemValidation(input: {
  tenantId: string;
  userId: string;
  scope?: ProblemValidationResetScope;
}): Promise<{ deleted: number; scope: ProblemValidationResetScope }> {
  const scope = input.scope || 'all';
  const artifactKeys = artifactKeysForResetScope(scope);
  const deleted = await deleteArtifactsByKeys({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKeys,
  });

  const cursor = cursorForScope(scope);
  await setStageProgressStatus({
    tenantId: input.tenantId,
    userId: input.userId,
    stageId: 'validation',
    status: 'active',
    currentStep: cursor.currentStep,
    currentScreen: cursor.currentScreen,
  });
  await updateValidationCursor({
    tenantId: input.tenantId,
    userId: input.userId,
    ...cursor,
  });

  // After clearing Phase 4 master, hypothesis must lock again if Phase 3 still holds.
  await setStageProgressStatus({
    tenantId: input.tenantId,
    userId: input.userId,
    stageId: 'hypothesis',
    status: 'locked',
    currentStep: null,
    currentScreen: null,
  });

  await syncValidationUnlock({
    tenantId: input.tenantId,
    userId: input.userId,
  });

  return { deleted, scope };
}
