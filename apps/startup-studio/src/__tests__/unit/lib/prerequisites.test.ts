import { afterEach, describe, expect, it } from 'vitest';
import {
  lockArtifact,
  resetArtifactMemory,
} from '@/lib/founder-fit/artifacts/store';
import { STAGE1_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage1-schema';
import { STAGE2_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
} from '@/lib/founder-fit/prerequisites';

describe('founder-fit prerequisites', () => {
  afterEach(() => {
    resetArtifactMemory();
  });

  it('returns 403 when prior artifacts are missing/unlocked', async () => {
    const failure = await assertArtifactsLocked({
      tenantId: 't1',
      userId: 'u1',
      artifactKeys: [STAGE1_ARTIFACT_KEY],
      missingMessage: 'Stage 1 must be locked first',
    });
    expect(failure).toEqual({ status: 403, error: 'Stage 1 must be locked first' });
  });

  it('returns 409 when target artifact is already locked', async () => {
    await lockArtifact({
      tenantId: 't1',
      userId: 'u1',
      stageId: 'founder_fit',
      artifactKey: STAGE2_ARTIFACT_KEY,
      payload: { locked: true },
    });
    const failure = await assertArtifactWritable({
      tenantId: 't1',
      userId: 'u1',
      artifactKey: STAGE2_ARTIFACT_KEY,
      lockedMessage: 'Stage 2 is already locked',
    });
    expect(failure).toEqual({ status: 409, error: 'Stage 2 is already locked' });
  });

  it('passes when required artifacts are locked and target is writable', async () => {
    await lockArtifact({
      tenantId: 't1',
      userId: 'u1',
      stageId: 'founder_fit',
      artifactKey: STAGE1_ARTIFACT_KEY,
      payload: { locked: true },
    });
    await expect(
      assertArtifactsLocked({
        tenantId: 't1',
        userId: 'u1',
        artifactKeys: [STAGE1_ARTIFACT_KEY],
        missingMessage: 'Stage 1 must be locked first',
      }),
    ).resolves.toBeNull();
    await expect(
      assertArtifactWritable({
        tenantId: 't1',
        userId: 'u1',
        artifactKey: STAGE2_ARTIFACT_KEY,
        lockedMessage: 'Stage 2 is already locked',
      }),
    ).resolves.toBeNull();
  });
});
