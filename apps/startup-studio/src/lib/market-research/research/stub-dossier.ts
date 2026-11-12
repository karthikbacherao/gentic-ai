import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';
import { scoreDossierConfidence } from '@/lib/market-research/confidence/score';

function cite(
  institution: string,
  title: string,
  tier: 't1' | 't2' | 't3' | 't4',
  url: string,
  usage: 'sizing' | 'qualitative_trend' | 'sentiment_only' = 'sizing',
) {
  return {
    institution,
    title,
    year: 2026,
    url,
    tier,
    grounded: true,
    usage,
  };
}

/** Deterministic dossier for stub/CI when live research is unavailable. */
export function buildStubDossier(scope: ResearchScopeLocked): DossierDraft {
  const region = PRIMARY_MARKET_REGION_LABELS[scope.primaryMarketRegion];
  const isIn = scope.primaryMarketRegion === 'IN';
  const accounts = isIn ? 48000 : scope.primaryMarketRegion === 'US' ? 62000 : 90000;
  const baseline = isIn ? 1_800_000_000 : 4_200_000_000;
  const forecast = Math.round(baseline * Math.pow(1.14, 5));

  const quantCite = isIn
    ? cite(
        'Ministry of Corporate Affairs',
        'Company registration summary (fixture)',
        't4',
        'https://www.mca.gov.in/fixture-market-research',
      )
    : cite(
        'U.S. Census Bureau',
        'County Business Patterns fixture',
        't4',
        'https://www.census.gov/fixture-market-research',
      );

  const draft: DossierDraft = {
    researchJobIds: [],
    quantitative: {
      macroSize: {
        baselineYear: 2026,
        baselineValueUsd: baseline,
        forecastYear: 2031,
        forecastValueUsd: forecast,
        cagrPct: 14,
        regionalSplit: [
          { region, sharePct: 62, valueUsd: Math.round(baseline * 0.62) },
          { region: 'Rest of world', sharePct: 38, valueUsd: Math.round(baseline * 0.38) },
        ],
        citations: [
          quantCite,
          cite('Statista', 'Category spend outlook fixture', 't3', 'https://www.statista.com/fixture-market-research'),
        ],
      },
      accountDemographics: {
        totalAccounts: accounts,
        byCompanySize: [
          { tier: 'SMB', count: Math.round(accounts * 0.55) },
          { tier: 'Mid-market', count: Math.round(accounts * 0.3) },
          { tier: 'Enterprise', count: Math.round(accounts * 0.15) },
        ],
        citations: [quantCite],
      },
      budgetPricing: {
        incumbentAcvUsd: Math.round(scope.targetAcvFloorUsd * 0.9),
        spendPerEmployeeUsd: 180,
        statusQuoAnnualCostUsd: Math.round(scope.targetAcvFloorUsd * 1.4),
        citations: [
          cite(
            'Public competitor pricing',
            'Incumbent list pricing fixture',
            't3',
            'https://example.com/pricing-fixture',
          ),
        ],
      },
    },
    qualitative: {
      analystPredictions: [
        {
          statement: `By 2028, automation budgets for ${scope.buyerPersona.title} workflows reallocate toward AI-assisted ops.`,
          horizonYear: 2028,
          citations: [
            cite(
              'Gartner',
              'Hype Cycle / Market Guide fixture (qual only)',
              't1',
              'https://www.gartner.com/fixture-trend',
              'qualitative_trend',
            ),
          ],
        },
        {
          statement: 'Buyers prioritize systems of record that capture proprietary workflow data.',
          horizonYear: 2027,
          citations: [
            cite(
              'Forrester',
              'Wave trend fixture (qual only)',
              't1',
              'https://www.forrester.com/fixture-trend',
              'qualitative_trend',
            ),
          ],
        },
      ],
      portersFiveForces: [
        {
          force: 'competitive_rivalry',
          score1to5: 4,
          evidence: 'Multiple horizontal tools overlap; feature parity is high.',
          citations: [],
        },
        {
          force: 'buyer_power',
          score1to5: 3,
          evidence: 'Switching costs moderate; procurement can delay renewals.',
          citations: [],
        },
        {
          force: 'supplier_power',
          score1to5: 2,
          evidence: 'Cloud infra commoditized; data vendors replaceable.',
          citations: [],
        },
        {
          force: 'threat_of_substitutes',
          score1to5: 4,
          evidence: 'Spreadsheets and agencies remain default workarounds.',
          citations: [],
        },
        {
          force: 'threat_of_new_entrants',
          score1to5: 3,
          evidence: 'AI wrappers lower build cost; distribution remains hard.',
          citations: [],
        },
      ],
      competitiveLandscape: [
        {
          name: 'Incumbent Suite',
          type: 'direct',
          pricingNotes: `~$${Math.round(scope.targetAcvFloorUsd * 1.1)}/yr`,
          coreStrength: 'Breadth',
          customerFriction: 'Unused modules; slow workflow changes',
        },
        {
          name: 'Point Tool',
          type: 'direct',
          pricingNotes: `~$${Math.round(scope.targetAcvFloorUsd * 0.6)}/yr`,
          coreStrength: 'Speed',
          customerFriction: 'Weak audit trail',
        },
        {
          name: 'Agency / spreadsheet',
          type: 'workaround',
          pricingNotes: 'Labor-heavy',
          coreStrength: 'Flexible',
          customerFriction: 'No system of record',
        },
      ],
      jtbdSwitchingNotes: 'Buyers switch when weekly reconciliation exceeds ~5 hours or audit risk spikes.',
      pestelNotes: 'Tech (AI agents) and regulatory reporting pressure are primary tailwinds.',
    },
    jtbdPainClusters: [
      {
        theme: 'Reconciliation copy-paste',
        evidence: 'Review clusters mention manual exports between CRM and billing.',
        citations: [
          cite('G2', 'Review cluster fixture', 't3', 'https://www.g2.com/fixture-pain', 'sentiment_only'),
        ],
      },
    ],
    variableConfidence: [],
    overallConfidencePct: undefined,
    executiveMemoMarkdown: `Stub secondary intelligence for ${region}. Open/geo sources prioritized for sizing; Tier 1 used for trends only.`,
  };

  const scored = scoreDossierConfidence(draft, {
    primaryMarketRegion: scope.primaryMarketRegion,
    targetAcvUsd: scope.targetAcvFloorUsd,
  });
  return {
    ...draft,
    variableConfidence: scored.variableConfidence,
    overallConfidencePct: scored.overallConfidencePct,
  };
}
