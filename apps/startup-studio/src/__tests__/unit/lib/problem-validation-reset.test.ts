import { describe, expect, it } from 'vitest';
import {
  artifactKeysForResetScope,
  PROBLEM_VALIDATION_RESET_SCOPES,
} from '@/lib/problem-validation/reset';
import {
  BOARD_ARTIFACT_KEY,
  ICP_ARTIFACT_KEY,
  PHASE4_MASTER_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
} from '@/lib/problem-validation/artifacts/keys';

describe('artifactKeysForResetScope', () => {
  it('covers all scopes', () => {
    expect(PROBLEM_VALIDATION_RESET_SCOPES).toEqual([
      'all',
      'icp',
      'playbook',
      'board',
      'synthesis',
    ]);
  });

  it('clears from ICP / all through Phase 4 master', () => {
    expect(artifactKeysForResetScope('all')).toEqual([
      ICP_ARTIFACT_KEY,
      PLAYBOOK_ARTIFACT_KEY,
      BOARD_ARTIFACT_KEY,
      PHASE4_MASTER_ARTIFACT_KEY,
    ]);
    expect(artifactKeysForResetScope('icp')).toEqual(artifactKeysForResetScope('all'));
  });

  it('clears from playbook forward only', () => {
    expect(artifactKeysForResetScope('playbook')).toEqual([
      PLAYBOOK_ARTIFACT_KEY,
      BOARD_ARTIFACT_KEY,
      PHASE4_MASTER_ARTIFACT_KEY,
    ]);
  });

  it('clears synthesis master only', () => {
    expect(artifactKeysForResetScope('synthesis')).toEqual([PHASE4_MASTER_ARTIFACT_KEY]);
  });
});
