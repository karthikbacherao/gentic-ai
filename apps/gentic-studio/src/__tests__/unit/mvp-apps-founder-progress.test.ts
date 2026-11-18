import { describe, expect, it } from 'vitest';
import {
  dryRunStageFromElapsed,
  mapFounderProgress,
} from '@/lib/mvp-apps/founder-progress';
import { createMvpApp } from '@/lib/mvp-apps/service';
import { resetMvpAppStoreForTests } from '@/lib/mvp-apps/store';
import type { CreateMvpAppInput } from '@/lib/mvp-apps/schemas';

function brief(partial?: Partial<CreateMvpAppInput>): CreateMvpAppInput {
  return {
    launchOsProjectId: 'tenant:user',
    briefHash: 'abc123hash',
    title: 'Pulse MVP',
    pitch: 'Replace spreadsheets for ops teams with a focused workflow.',
    tier: 'mvp',
    skipQuestionnaire: true,
    prdMarkdown: '# Pulse MVP\n\n## Problem\nManual ops.\n\n## Solution\nAutomate the report.',
    homepage: {
      sections: [
        { id: '1', kind: 'hero', headline: 'Pulse', body: 'Ship reports fast', ctaLabel: 'Start' },
        { id: '2', kind: 'problem', headline: 'Problem', body: 'Spreadsheets' },
        { id: '3', kind: 'solution', headline: 'Solution', body: 'Workflow' },
        { id: '4', kind: 'features', headline: 'Features', body: 'Must-haves' },
        { id: '5', kind: 'final_cta', headline: 'Ready?', body: 'Join', ctaLabel: 'Request' },
      ],
    },
    features: [{ featId: 'FEAT-1', name: 'Report', moscow: 'must' }],
    journeys: [
      { ujId: 'UJ-1', persona: 'Ops', ahaOutcome: 'First report', featIds: ['FEAT-1'] },
    ],
    measurement: {
      ingestUrl: 'https://launchos.example/api/mvp-launch/events',
      ingestToken: 'it_test_token_12345678',
      events: ['mvp_page_view', 'mvp_signup', 'mvp_login'],
    },
    ...partial,
  };
}

describe('mvp-apps founder progress', () => {
  it('maps stages to founder milestones', () => {
    const mid = mapFounderProgress({ stage: 'implement' });
    expect(mid.find((m) => m.milestoneId === 'build')?.status).toBe('active');
    expect(mid.find((m) => m.milestoneId === 'workspace')?.status).toBe('done');

    const live = mapFounderProgress({ stage: 'publish', appUrl: 'https://x.example' });
    expect(live.every((m) => m.status === 'done')).toBe(true);
  });

  it('dry-run create is idempotent by briefHash', async () => {
    resetMvpAppStoreForTests();
    process.env.STUDIO_MVP_APP_DRY_RUN = '1';
    const a = await createMvpApp(brief());
    const b = await createMvpApp(brief());
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(a.app.id).toBe(b.app.id);
      expect(a.app.dryRun).toBe(true);
      expect(a.app.founderProgress.length).toBe(6);
    }
  });

  it('dry-run elapsed reaches ready', () => {
    const old = new Date(Date.now() - 120_000).toISOString();
    const sim = dryRunStageFromElapsed(old);
    expect(sim.stage).toBe('ready');
  });
});
