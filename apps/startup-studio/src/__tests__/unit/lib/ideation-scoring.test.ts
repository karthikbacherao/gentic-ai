import { describe, expect, it } from 'vitest';
import { resolveAcvFloor } from '@/lib/ideation/scoring/acv-floor';
import { recommendFramework } from '@/lib/ideation/scoring/framework-recommend';
import { resolveInterviewTargetCount } from '@/lib/ideation/scoring/interview-target';
import { scoreBacklogForTriage } from '@/lib/ideation/scoring/triage';
import { extractIdeasFromReport, mergeIdeas } from '@/lib/ideation/research/extract-backlog';
import { opportunityGridSpecSchema } from '@/lib/ideation/artifacts/boundary-schema';
import { phase2MasterSchema } from '@/lib/ideation/artifacts/phase2-master-schema';

describe('ideation scoring', () => {
  it('maps buyer class to ACV floors', () => {
    expect(resolveAcvFloor('enterprise')).toBe(50_000);
    expect(resolveAcvFloor('mid_market')).toBe(10_000);
    expect(resolveAcvFloor('smb')).toBe(5_000);
  });

  it('defaults interview target to 3 and bumps on yellow/gtm', () => {
    expect(resolveInterviewTargetCount()).toBe(3);
    expect(resolveInterviewTargetCount({ gate: 'yellow' })).toBe(5);
    expect(resolveInterviewTargetCount({ gate: 'yellow', competencyGaps: ['gtm'] })).toBe(8);
  });

  it('recommends tech_shift for tech-driven founders', () => {
    const result = recommendFramework({
      primaryArchetype: 'tech_driven',
      techSuperpower: 'technical_architect',
    });
    expect(result.primary).toBe('tech_shift');
  });

  it('scores backlog without exposing weights and ranks composites', () => {
    const ranked = scoreBacklogForTriage({
      ideas: [
        {
          id: 'a',
          title: 'Daily spreadsheet reconciliation',
          painSummary: 'Ops spends 6 hours/week and $20k budget leakage',
          sources: ['founder_field_audit'],
          evidenceRefs: [],
          tags: [],
        },
        {
          id: 'b',
          title: 'Nice to have dashboard',
          painSummary: 'Maybe curious someday',
          sources: ['founder_freeform'],
          evidenceRefs: [],
          tags: [],
        },
      ],
      acvFloorUsd: 10_000,
    });
    expect(ranked[0].ideaId).toBe('a');
    expect(ranked[0].composite).toBeGreaterThan(ranked[1].composite);
  });
});

describe('ideation extract + schemas', () => {
  it('extracts bold opportunities from stub markdown', () => {
    const ideas = extractIdeasFromReport({
      markdown: `1. **Manual reconciliation** — Mid-market ops leads spend hours weekly.\n2. **Renewal risk** — CSMs miss churn signals.`,
      citations: [{ url: 'https://example.com' }],
    });
    expect(ideas.length).toBeGreaterThanOrEqual(2);
    expect(ideas[0].sources).toContain('agent_synthesis');
  });

  it('merges ideas by normalized title', () => {
    const merged = mergeIdeas(
      [
        {
          id: '1',
          title: 'Same Title',
          painSummary: 'a',
          sources: ['probe_answer'],
          evidenceRefs: [],
          tags: [],
        },
      ],
      [
        {
          id: '2',
          title: 'same title',
          painSummary: 'b',
          sources: ['agent_synthesis'],
          evidenceRefs: [],
          tags: [],
        },
      ],
    );
    expect(merged).toHaveLength(1);
  });

  it('parses boundary grid and phase2 master fixtures', () => {
    const grid = opportunityGridSpecSchema.parse({
      targetVertical: 'PropTech',
      targetBuyerClass: 'Mid-market',
      acvFloorUsd: 10000,
      allowedModels: ['B2B SaaS'],
      maxMvpBuildDays: 45,
      disqualifiedCategories: ['Consumer B2C Applications'],
    });
    expect(grid.acvFloorUsd).toBe(10000);

    const master = phase2MasterSchema.parse({
      status: 'COMPLETED & LOCKED',
      selectedFramework: 'unbundling_jtbd',
      validatedSearchBoundary: 'PropTech · Mid-market',
      finalProblemHypotheses: [
        {
          hypothesisId: 'HYP-1',
          title: 'Ops reconciliation',
          targetIcp: 'Ops leads',
          quantifiedPain: '6 hrs/week',
          statusQuo: 'Spreadsheets',
          proposedMechanism: 'Automation connector',
          uvp: 'Cut reconciliation time 70%',
          estimatedAcvUsd: 12000,
          falsificationGate:
            'Pass Gate: ≥ 60% of 10 interviews verify weekly recurring pain without prompting',
          phase3Ready: true,
        },
      ],
      phase3Gateway: {
        status: 'UNLOCKED',
        nextPhase: 'Problem Validation',
        interviewTargetCount: 3,
        unlockedWorkspaceTools: ['Interview planner'],
      },
    });
    expect(master.phase3Gateway.interviewTargetCount).toBe(3);
  });
});
