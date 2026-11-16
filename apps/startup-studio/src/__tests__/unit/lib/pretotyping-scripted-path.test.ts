/**
 * Scripted Phase 6 path (pure lib): stub ICP → playbook → copy → funnel → Phase 6 lock gates.
 */
import { describe, expect, it } from 'vitest';
import {
  emptyStage61Draft,
  formatAToFormatB,
  validateStage61ForLock,
  type IcpFormatARow,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  emptyStage62Draft,
  validateStage62ForLock,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  allCopyApproved,
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  validatePhase6Lock,
  validateStage63CopyForApprove,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { aggregatePaintedDoorFunnel } from '@/lib/pretotyping/painted-door/funnel';
import {
  hashIngestToken,
  mintIngestToken,
  verifyIngestToken,
} from '@/lib/pretotyping/painted-door/ingest-token';
import { createStubPretotypingProvider } from '@/lib/pretotyping/provider/stub-provider';
import type { Phase15IngestPack } from '@/lib/pretotyping/ingest/phase5-ingest';
import type { EventRecord } from '@/lib/db/types';

const ingest: Phase15IngestPack = {
  phase4Locked: true,
  phase5Locked: true,
  beachheads: [
    {
      segmentId: 'BH-1',
      name: 'Builders',
      painConfirmationPercent: 72,
      quantifiedStatusQuoLoss: '$10k tarpit',
      pilotOptInCount: 3,
    },
    {
      segmentId: 'BH-2',
      name: 'Operators',
      painConfirmationPercent: 65,
      quantifiedStatusQuoLoss: '12 hrs/week',
      pilotOptInCount: 2,
    },
  ],
  frictions: [
    {
      id: 'F1',
      title: 'Manual rework',
      detail: 'Hours lost weekly',
      switchingTrigger: 'Missed deadline',
    },
  ],
  alternatives: [],
  fourForces: { push: '', pull: '', anxiety: '', habit: '' },
  guardrails: [],
  designPartnerWarmPoolSize: 3,
  founderTrack: 'bootstrapped',
  top3Rats: [
    {
      id: 'RAT-SOL-01',
      statement: 'Citations reduce anxiety',
      instrument: 'smoke_landing',
      category: 'solution',
    },
  ],
  industryHint: 'DevTools',
  geoHint: 'Global tech hubs',
};

function event(
  eventType: string,
  expId: string,
  sessionId: string,
  path: string,
): EventRecord {
  return {
    id: `${eventType}-${sessionId}`,
    tenantId: 't1',
    sessionId,
    eventType,
    eventName: `pretotyping_${eventType}`,
    path,
    referrer: null,
    userAgent: null,
    properties: { expId, icpId: expId.replace('EXP-', 'ICP-'), hypId: 'HYP-x' },
    createdAt: new Date().toISOString(),
  };
}

describe('pretotyping scripted path (6.1 → 6.3)', () => {
  it('generates → locks 6.1/6.2 → approves copy → measures → Phase 6 lock with bypass', async () => {
    const provider = createStubPretotypingProvider();
    const formatA = (await provider.generateFormatA({ ingest })).data;
    const selected = formatA.slice(0, 2).map((r) => ({
      ...r,
      status: 'SELECTED_FINAL' as const,
    }));
    const eliminated = formatA.slice(2).map((r) => ({
      ...r,
      status: 'ELIMINATED' as const,
      eliminationNote: 'Not selected for beachhead',
    }));
    const formatB = selected.map(formatAToFormatB);
    const hyps = (
      await provider.generateHypotheses({ ingest, finalists: formatB })
    ).data;

    const stage61 = {
      ...emptyStage61Draft(),
      formatA: [...selected, ...eliminated] as IcpFormatARow[],
      formatB,
      hypotheses: hyps,
      trafficAcknowledgement: true,
      processStep: 'hypotheses' as const,
    };
    expect(validateStage61ForLock(stage61)).toBeNull();

    const experiments = (
      await provider.generateExperimentPlaybook({ ingest, stage61 })
    ).data;
    const stage62 = {
      ...emptyStage62Draft(),
      experiments,
      isolationMode: 'dedicated_routes' as const,
      powerNotes: `K=${formatB.length} arms at N≥123`,
    };
    expect(
      validateStage62ForLock(
        stage62,
        formatB.map((r) => r.icpId),
      ),
    ).toBeNull();

    const pages = (
      await provider.generateLandingCopy({ ingest, stage61, stage62 })
    ).data;
    let copy = { ...emptyStage63CopyDraft(), pages, processStep: 'copy' as const };
    expect(validateStage63CopyForApprove(copy)).toBeNull();
    copy = {
      ...copy,
      pages: copy.pages.map((p) => ({ ...p, approved: true })),
      processStep: 'build_publish',
    };
    expect(allCopyApproved(copy)).toBe(true);

    const { token, tokenHash } = mintIngestToken();
    expect(verifyIngestToken(token, tokenHash)).toBe(true);
    expect(verifyIngestToken('wrong', tokenHash)).toBe(false);
    expect(hashIngestToken(token)).toBe(tokenHash);

    const deploy = {
      ...emptyStage63DeployDraft(),
      studioExperimentLandingId: 'dry_1',
      appUrl: 'https://demo.experiment.localhost',
      status: 'ready' as const,
      ingestTokenHash: tokenHash,
      arms: copy.pages.map((p) => ({
        expId: p.expId,
        icpId: p.icpId,
        path: p.path,
        utmCampaign: p.utmCampaign,
      })),
    };

    const expId = copy.pages[0].expId;
    const path = copy.pages[0].path;
    const events: EventRecord[] = [];
    for (let i = 0; i < 10; i += 1) {
      const sid = `anon_${i}`;
      events.push(event('page_view', expId, sid, path));
      if (i < 3) {
        events.push(event('email_submit', expId, sid, path));
        events.push(event('survey_complete', expId, sid, path));
      }
    }

    const funnel = aggregatePaintedDoorFunnel({
      events,
      copy,
      deploy,
      experiments: stage62.experiments,
    });
    expect(funnel.arms[0].visitors).toBe(10);
    expect(funnel.arms[0].signupRate).toBeCloseTo(0.3);
    expect(funnel.arms[0].crHigh).toBeCloseTo(0.3);
    expect(funnel.arms[0].verdict).toBe('pass');

    // Without bypass, sample N (123) blocks lock
    expect(
      validatePhase6Lock({
        copy: {
          ...copy,
          qualitativeFollowUps: [
            {
              id: '1',
              expId,
              contactEmail: 'a@example.com',
              contactedAt: '2026-01-01',
              notes: 'n1',
            },
            {
              id: '2',
              expId,
              contactEmail: 'b@example.com',
              contactedAt: '2026-01-02',
              notes: 'n2',
            },
            {
              id: '3',
              expId,
              contactEmail: 'c@example.com',
              contactedAt: '2026-01-03',
              notes: 'n3',
            },
          ],
        },
        deploy,
        funnelArms: funnel.arms,
      }),
    ).toMatch(/Sample N/i);

    // Demo bypass unlocks Phase 6 gate
    expect(
      validatePhase6Lock({
        copy: {
          ...copy,
          sampleGateBypass: true,
          qualitativeFollowUps: [
            {
              id: '1',
              expId,
              contactEmail: 'a@example.com',
              contactedAt: '2026-01-01',
              notes: 'n1',
            },
          ],
        },
        deploy,
        funnelArms: funnel.arms,
      }),
    ).toBeNull();
  });
});
