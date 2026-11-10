import { afterEach, describe, expect, it } from 'vitest';
import { buildContextPack } from '@/lib/workspace-memory/context-pack';
import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { getFacts, resetWorkspaceFactMemory } from '@/lib/workspace-memory/facts';

describe('workspace memory facts + context pack', () => {
  afterEach(() => {
    resetWorkspaceFactMemory();
  });

  it('projects facts and fetches committed namespaces via context pack', async () => {
    await projectFactsFromRecord({
      tenantId: 't1',
      userId: 'u1',
      status: 'committed',
      sourceArtifactKey: 'stage_1_profile_ambition',
      sourceVersion: 1,
      records: [
        { factKey: 'profile.king_score', namespace: 'profile', value: 0.95 },
        { factKey: 'agent.pushback', namespace: 'agent', value: 'high' },
        { factKey: 'fmf.tier', namespace: 'fmf', value: 'moderate' },
      ],
    });

    const profileFacts = await getFacts({
      tenantId: 't1',
      userId: 'u1',
      namespaces: ['profile'],
      status: 'committed',
    });
    expect(profileFacts).toHaveLength(1);
    expect(profileFacts[0]?.value).toBe(0.95);

    const pack = await buildContextPack({
      tenantId: 't1',
      userId: 'u1',
      stageId: 'ideation',
      namespaces: ['profile', 'fmf', 'agent'],
    });
    expect(pack.facts.map((f) => f.factKey).sort()).toEqual([
      'agent.pushback',
      'fmf.tier',
      'profile.king_score',
    ]);
  });
});
