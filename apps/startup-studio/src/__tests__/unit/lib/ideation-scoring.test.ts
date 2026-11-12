import { describe, expect, it } from 'vitest';
import { resolveAcvFloor } from '@/lib/ideation/scoring/acv-floor';
import { recommendFramework } from '@/lib/ideation/scoring/framework-recommend';
import { resolveInterviewTargetCount } from '@/lib/ideation/scoring/interview-target';
import { scoreBacklogForTriage } from '@/lib/ideation/scoring/triage';
import { extractIdeasFromReport, mergeIdeas } from '@/lib/ideation/research/extract-backlog';
import {
  ideasFromExtractedJson,
  parseExtractedIdeasJson,
  stripJsonFence,
} from '@/lib/ideation/research/extract-ideas-llm';
import { extractTextFromInteraction } from '@/lib/ideation/research/providers/gemini-deep-research';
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

  it('extracts Gemini opportunity headings and table pain summaries', () => {
    const ideas = extractIdeasFromReport({
      markdown: `## Candidate Problem Opportunities
### Opportunity 1: Continuous Intercompany GL Reconciliation & Elimination

Prose filler about multi-entity close pain.

| Opportunity Attribute | Details & Evidence |
| :--- | :--- |
| **Title** | Continuous Intercompany GL Reconciliation & Elimination |
| **Pain Summary** | Multi-entity finance teams suffer delayed month-end closes from manual matching. |
| **Who Feels It** | Group Financial Controllers |
| **Source URLs** | https://doublehq.com/blog/how-intercompany-reconciliation-works |

### Opportunity 2: KYB & UBO Manual Review Overload in Commercial Onboarding

| Opportunity Attribute | Details & Evidence |
| :--- | :--- |
| **Title** | KYB & UBO Manual Review Overload in Commercial Onboarding |
| **Pain Summary** | Analysts manually review false-positive KYB hits across registries. |
`,
      citations: [{ url: 'https://example.com/cite' }],
    });
    expect(ideas).toHaveLength(2);
    expect(ideas[0].title).toMatch(/Intercompany/i);
    expect(ideas[0].painSummary).toMatch(/month-end closes/i);
    expect(ideas[1].title).toMatch(/KYB/i);
  });

  it('unwraps persisted Deep Research interaction JSON before extracting', () => {
    const ideas = extractIdeasFromReport({
      markdown: JSON.stringify({
        status: 'completed',
        output_text: `### Opportunity 1: Freight Invoice Reconciliation
| **Title** | Freight Invoice Reconciliation |
| **Pain Summary** | Ops teams reconcile carrier invoices in spreadsheets. |
`,
        steps: [],
      }),
      citations: [],
    });
    expect(ideas).toHaveLength(1);
    expect(ideas[0].title).toMatch(/Freight/i);
    expect(ideas[0].tags).not.toContain('needs_review');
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

  it('drops parse-fallback placeholders when real research ideas arrive', () => {
    const merged = mergeIdeas(
      [
        {
          id: 'fallback',
          title: 'Research-derived workflow friction (review report)',
          painSummary:
            'Automated extract could not parse structured opportunities; review the research report and add freeform or field ideas.',
          sources: ['agent_synthesis'],
          evidenceRefs: [],
          tags: ['needs_review'],
        },
      ],
      [
        {
          id: 'real',
          title: 'Continuous Intercompany GL Reconciliation',
          painSummary: 'Manual matching delays close.',
          sources: ['agent_synthesis'],
          evidenceRefs: [],
          tags: ['research'],
        },
      ],
    );
    expect(merged).toHaveLength(1);
    expect(merged[0].title).toMatch(/Intercompany/i);
  });

  it('reads Gemini Deep Research output_text instead of dumping JSON', () => {
    const text = extractTextFromInteraction({
      status: 'completed',
      output_text: '# Report\n\n### Opportunity 1: Example',
      steps: [{ type: 'thought', summary: [{ text: 'planning' }] }],
    });
    expect(text.startsWith('# Report')).toBe(true);
    expect(text.includes('planning')).toBe(false);
  });

  it('parses LLM extract JSON into ProblemIdea rows', () => {
    const raw = stripJsonFence(`\`\`\`json
{
  "opportunities": [
    {
      "title": "Continuous Intercompany GL Reconciliation",
      "painSummary": "Multi-entity teams manually match IC transactions before close.",
      "whoFeelsIt": "Group Controllers",
      "evidenceQuotes": ["Close stretches to 7-10 days"],
      "sourceUrls": ["https://doublehq.com/blog/how-intercompany-reconciliation-works"],
      "estimatedFrequency": "Monthly close",
      "budgetSignals": "$10k-$50k ACV"
    }
  ]
}
\`\`\``);
    const json = parseExtractedIdeasJson(raw);
    const ideas = ideasFromExtractedJson(json, ['https://example.com']);
    expect(ideas).toHaveLength(1);
    expect(ideas[0].title).toMatch(/Intercompany/i);
    expect(ideas[0].tags).toContain('llm_extract');
    expect(ideas[0].evidenceRefs[0]).toContain('doublehq.com');
    expect(ideas[0].sourceNotes).toMatch(/Group Controllers/);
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
        nextPhase: 'market_research',
        interviewTargetCount: 3,
        unlockedWorkspaceTools: ['Interview planner'],
      },
    });
    expect(master.phase3Gateway.interviewTargetCount).toBe(3);
    expect(master.phase3Gateway.nextPhase).toBe('market_research');
  });
});
