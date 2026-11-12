import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';
import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type {
  ManualTask,
  PrimaryLogDraft,
} from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import {
  scoreDossierConfidence,
  SIZING_CRITICAL_KEYS,
} from '@/lib/market-research/confidence/score';
import { resolveGeoSourcePack } from '@/lib/market-research/research/geo-sources';

const ACCOUNT_KEYS = new Set(['total_accounts', 'reachable_accounts']);
const SPEND_KEYS = new Set(['incumbent_acv', 'status_quo_cost', 'macro_baseline', 'macro_cagr']);

function booleanSearch(scope: ResearchScopeLocked): string {
  const region = PRIMARY_MARKET_REGION_LABELS[scope.primaryMarketRegion];
  const title = scope.buyerPersona.title || 'decision maker';
  return `"${title}" "${region}" (software OR SaaS OR operations) -jobs`;
}

function accountTask(scope: ResearchScopeLocked, missing: string[]): ManualTask {
  const pack = resolveGeoSourcePack(scope.primaryMarketRegion);
  const registry = pack.quantPreferredSources[0] || 'Regional company registry';
  return {
    id: 'task_account_count',
    type: 'bottom_up_account_count',
    status: 'pending',
    recommendedTools: [
      'Manual LinkedIn search (free)',
      registry,
      'Google / Bing company directories',
    ],
    instructions:
      'Count ICP-matching companies in the locked geography. Prefer registry tallies; use LinkedIn only as a cross-check. Enter verified totals below.',
    instruments: [
      {
        kind: 'boolean_search_string',
        title: 'LinkedIn / directory boolean',
        body: booleanSearch(scope),
        defaultTool: 'LinkedIn (free search)',
        optionalPaidUpgrade: 'Sales Navigator / Apollo',
      },
      {
        kind: 'registry_lookup_steps',
        title: 'Registry lookup steps',
        body: [
          `1. Open ${registry}`,
          `2. Filter to geography: ${scope.geography.include.join(', ')}`,
          '3. Apply industry / size filters matching your ICP',
          '4. Record total matching entities (screenshot optional)',
        ].join('\n'),
        defaultTool: registry,
      },
      {
        kind: 'tally_worksheet',
        title: 'Account tally worksheet',
        body: [
          'Tier | Source | Count | Notes',
          'SMB | | |',
          'Mid-market | | |',
          'Enterprise | | |',
          'TOTAL | | |',
        ].join('\n'),
        defaultTool: 'Spreadsheet',
      },
    ],
    missingVariableKeys: missing,
  };
}

function spendTask(scope: ResearchScopeLocked, missing: string[]): ManualTask {
  return {
    id: 'task_status_quo_spend',
    type: 'baseline_status_quo_spend',
    status: 'pending',
    recommendedTools: [
      'Public competitor pricing pages',
      'Wage / ASI / BLS tables',
      'Founder hours × loaded cost spreadsheet',
    ],
    instructions:
      'Estimate annual status-quo cost for one target account (tools + labor). Prefer public list prices and a transparent hours model.',
    instruments: [
      {
        kind: 'spend_worksheet',
        title: 'Status-quo spend worksheet',
        body: [
          `Target ACV floor (from scope): $${scope.targetAcvFloorUsd}`,
          'Hours/week on workaround: ___',
          'Loaded hourly cost (USD): ___',
          'Annual labor = hours/week × 52 × loaded hourly',
          'Incumbent / tool spend (USD/yr): ___',
          'Status_Quo_Annual_Cost_Usd = labor + tools',
        ].join('\n'),
        defaultTool: 'Spreadsheet',
      },
      {
        kind: 'keyword_list',
        title: 'Pricing lookup queries',
        body: [
          `${scope.buyerPersona.title} software pricing ${PRIMARY_MARKET_REGION_LABELS[scope.primaryMarketRegion]}`,
          'incumbent list price annual contract value',
          'agency retainer vs in-house ops cost',
        ].join('\n'),
        defaultTool: 'Web search',
      },
    ],
    missingVariableKeys: missing,
  };
}

function searchIntentTask(scope: ResearchScopeLocked): ManualTask {
  return {
    id: 'task_search_intent',
    type: 'search_demand_intent',
    status: 'pending',
    recommendedTools: ['Google Trends', 'Keyword Planner (free tier)'],
    instructions:
      'Optional commercial-intent proxy only. Capture monthly volume / trajectory for hypothesis language — not a substitute for account counts.',
    instruments: [
      {
        kind: 'keyword_list',
        title: 'Hypothesis keyword list',
        body: [
          scope.buyerPersona.title,
          ...(scope.statusQuoWorkarounds || []).slice(0, 3),
          'alternative to spreadsheet ops',
        ]
          .filter(Boolean)
          .join('\n'),
        defaultTool: 'Google Trends',
        optionalPaidUpgrade: 'SparkToro',
      },
    ],
    missingVariableKeys: ['status_quo_cost'],
  };
}

/** Build Stage 3 draft from locked dossier confidence. Auto-pass → empty tasks. */
export function buildSufficiencyDraft(input: {
  dossier: DossierDraft;
  scope: ResearchScopeLocked;
  includeOptionalSearchIntent?: boolean;
}): PrimaryLogDraft {
  const scored =
    input.dossier.variableConfidence?.length && input.dossier.overallConfidencePct != null
      ? {
          variableConfidence: input.dossier.variableConfidence,
          overallConfidencePct: input.dossier.overallConfidencePct,
          belowThreshold: (input.dossier.overallConfidencePct ?? 0) < 70,
          insufficientKeys: (input.dossier.variableConfidence || [])
            .filter((r) => r.status === 'INSUFFICIENT_PUBLIC_DATA' || r.scorePct < 70)
            .map((r) => r.variableKey),
        }
      : scoreDossierConfidence(input.dossier, {
          primaryMarketRegion: input.scope.primaryMarketRegion,
          targetAcvUsd: input.scope.targetAcvFloorUsd,
        });

  if (!scored.belowThreshold && scored.insufficientKeys.length === 0) {
    return {
      tasks: [],
      mergedVariableConfidence: scored.variableConfidence,
      confidenceBeforePct: scored.overallConfidencePct,
      confidenceAfterPct: scored.overallConfidencePct,
    };
  }

  const insufficient = scored.insufficientKeys.filter((k) =>
    (SIZING_CRITICAL_KEYS as readonly string[]).includes(k),
  );
  const tasks: ManualTask[] = [];
  const accountMissing = insufficient.filter((k) => ACCOUNT_KEYS.has(k));
  const spendMissing = insufficient.filter((k) => SPEND_KEYS.has(k));
  if (accountMissing.length) tasks.push(accountTask(input.scope, accountMissing));
  if (spendMissing.length) tasks.push(spendTask(input.scope, spendMissing));
  if (input.includeOptionalSearchIntent && tasks.length) {
    tasks.push(searchIntentTask(input.scope));
  }

  // If overall below threshold but no key classification, still ask for accounts + spend.
  if (!tasks.length) {
    tasks.push(accountTask(input.scope, ['total_accounts', 'reachable_accounts']));
    tasks.push(spendTask(input.scope, ['status_quo_cost', 'incumbent_acv']));
  }

  return {
    tasks,
    mergedVariableConfidence: scored.variableConfidence,
    confidenceBeforePct: scored.overallConfidencePct,
    confidenceAfterPct: scored.overallConfidencePct,
  };
}

const founderCite = (title: string) => ({
  institution: 'Founder primary lookup',
  title,
  year: new Date().getFullYear(),
  url: 'https://launchos.local/founder-verified',
  tier: 't4' as const,
  grounded: true,
  usage: 'sizing' as const,
});

/** Apply founder-verified fills → patch dossier inputs and re-score via score.ts. */
export function mergeSufficiencyResults(input: {
  draft: PrimaryLogDraft;
  dossier: DossierDraft;
  scope: ResearchScopeLocked;
}): PrimaryLogDraft {
  const before =
    input.draft.confidenceBeforePct ??
    input.dossier.overallConfidencePct ??
    scoreDossierConfidence(input.dossier, {
      primaryMarketRegion: input.scope.primaryMarketRegion,
      targetAcvUsd: input.scope.targetAcvFloorUsd,
    }).overallConfidencePct;

  const patched: DossierDraft = {
    ...input.dossier,
    quantitative: {
      ...(input.dossier.quantitative || {}),
      macroSize: input.dossier.quantitative?.macroSize,
      accountDemographics: {
        ...(input.dossier.quantitative?.accountDemographics || {}),
        byCompanySize: input.dossier.quantitative?.accountDemographics?.byCompanySize || [],
        citations: input.dossier.quantitative?.accountDemographics?.citations || [],
      },
      budgetPricing: {
        ...(input.dossier.quantitative?.budgetPricing || {}),
        citations: input.dossier.quantitative?.budgetPricing?.citations || [],
      },
    },
  };

  for (const task of input.draft.tasks || []) {
    if (task.status !== 'done' && task.status !== 'skipped') continue;
    const result = task.result;
    if (!result) continue;
    if (task.type === 'bottom_up_account_count' && result.verifiedTotalAccounts != null) {
      const total = result.verifiedTotalAccounts;
      patched.quantitative!.accountDemographics = {
        totalAccounts: total,
        byCompanySize: [
          { tier: 'SMB', count: Math.round(total * 0.55) },
          { tier: 'Mid-market', count: Math.round(total * 0.3) },
          { tier: 'Enterprise', count: Math.round(total * 0.15) },
        ],
        citations: [founderCite('Verified account tally')],
      };
      // If macro was missing, seed a conservative baseline from accounts × ACV so sizing can proceed.
      if (patched.quantitative?.macroSize?.baselineValueUsd == null) {
        const baseline = total * input.scope.targetAcvFloorUsd;
        patched.quantitative!.macroSize = {
          baselineYear: new Date().getFullYear(),
          baselineValueUsd: baseline,
          forecastYear: new Date().getFullYear() + 5,
          forecastValueUsd: Math.round(baseline * Math.pow(1.1, 5)),
          cagrPct: 10,
          regionalSplit: [],
          citations: [founderCite('Derived macro from founder account tally × ACV')],
        };
      }
    }
    if (task.type === 'baseline_status_quo_spend' && result.statusQuoAnnualCostUsd != null) {
      patched.quantitative!.budgetPricing = {
        incumbentAcvUsd:
          patched.quantitative?.budgetPricing?.incumbentAcvUsd ??
          Math.round(result.statusQuoAnnualCostUsd * 0.7),
        spendPerEmployeeUsd: patched.quantitative?.budgetPricing?.spendPerEmployeeUsd,
        statusQuoAnnualCostUsd: result.statusQuoAnnualCostUsd,
        citations: [founderCite('Verified status-quo spend worksheet')],
      };
    }
  }

  const scored = scoreDossierConfidence(patched, {
    primaryMarketRegion: input.scope.primaryMarketRegion,
    targetAcvUsd: input.scope.targetAcvFloorUsd,
  });

  return {
    ...input.draft,
    mergedVariableConfidence: scored.variableConfidence,
    confidenceBeforePct: before,
    confidenceAfterPct: scored.overallConfidencePct,
  };
}

export function sufficiencyGateReady(draft: PrimaryLogDraft): {
  ok: boolean;
  reason?: string;
} {
  const after = draft.confidenceAfterPct ?? 0;
  const tasks = draft.tasks || [];
  if (tasks.length === 0 && after >= 70) return { ok: true };
  const blocking = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  if (blocking.length) {
    return { ok: false, reason: 'Complete or skip all sizing fallback tasks first' };
  }
  if (after < 70) {
    return {
      ok: false,
      reason: `Confidence after fills is ${after}% (need ≥ 70%)`,
    };
  }
  return { ok: true };
}
