# Market Research & Sizing (Phase 3) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Market-Research-Scope-Build-Plan.md](./Market-Research-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream contracts:** [Ideation-Technical-Design.md](./Ideation-Technical-Design.md) · Phase 1 master  
**Status:** MVP complete — see build-plan §4–§5 (all M0–M5 Done; F1–F10 remain future)  
**Last status update:** 2026-11-12

### Implementation map (code)

| Area | Location |
| --- | --- |
| CMS / flow | `src/cms/market-research.ts`, `src/components/market-research/*` |
| Artifacts | `src/lib/market-research/artifacts/*` |
| Stage 2 research | `src/lib/market-research/research/*` (reuses Ideation job store + provider) |
| Confidence / Stage 3 | `src/lib/market-research/confidence/score.ts`, `sufficiency/generate-tasks.ts` |
| Stage 4 engine | `src/lib/market-research/sizing/*` |
| APIs | `src/app/api/market-research/**` |

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit, don’t re-ask | Read locked Phase 1 + Phase 2 artifacts; confirm scope only |
| Same UX spine | `SectionFlow`: explainer → form/tasks/running → diagnosis/report |
| Open/geo-first sizing | Quant queries Tier 4 → 3 → 2; Tier 1 for qualitative trends only |
| Cite, ground, or flag | Numeric claims need **tool-grounded** citations; else `INSUFFICIENT_PUBLIC_DATA` |
| Sentiment quarantine | G2/Reddit/Capterra never enter triangulation inputs |
| Dual-layer artifacts | Typed JSON is source of truth; `executiveMemoMarkdown` is derived |
| Deterministic confidence | Server formula only — LLM cannot author confidence % |
| Stage 3 = sizing gaps | Headcount + baseline spend (+ optional search volume); Phase 4 owns interviews/WTP/concept |
| Pure sizing math | Triangulation + divergence + CAC clamp + stage-gate are pure TS |
| Hide calibration | Internal weights/cutoffs in `lib/market-research/*`; UI shows verdicts + allowed slider bands |
| Persist everything | Drafts, locked artifacts, research jobs, founder primary uploads in Postgres |
| Agent-readable memory | Project facts to `FounderWorkspaceFact` (`market_research.*`, `gate.*`) |
| Tenant isolation | All rows/APIs keyed by `tenantId` + `userId` |
| CMS copy | `src/cms/market-research.ts` |
| Charts | `@mui/x-charts` only for data viz |
| Model-agnostic research | Reuse Ideation `ResearchProvider` + market brief/extract |

---

## 2. System context

```
Phase 2 lock (Ideation)
  → FounderStageProgress.market_research = active
  → Validation remains locked until Phase 3 complete
  → workspace facts: phase1.*, ideation.*, phase2.*
        │
        ▼
 /market-research  →  MarketResearchSectionFlow (4 sections)
        │
        ├── artifacts: scope → dossier → primary_log → phase3_master
        ├── research jobs (quant + qual tracks)
        └── unlock Validation when phase3_master locked
```

### 2.1 Unlock gate

```ts
canEnterMarketResearch =
  phase2Artifact.status === 'locked' &&
  phase2.master.phase3Gateway.status === 'UNLOCKED';

canEnterValidation =
  phase3Artifact.status === 'locked' &&
  phase3.master.phase4Gateway.status === 'UNLOCKED';
```

**Migration note:** Today Ideation unlocks Validation directly. Phase 3 insert changes handoff:

1. Phase 2 lock → set `market_research = active`, keep `validation = locked`.
2. Phase 3 lock → set `validation = active`.
3. Update `phase2.phase3Gateway.nextPhase` to `'market_research'` (not validation interviews). Interview target remains stored for Phase 4 Validation consumption via Phase 3 master (or pass-through from Phase 2).

Server pages and APIs must re-check gates; client nav alone is insufficient.

### 2.2 Progress model

Reuse `FounderStageProgress`:

| Field | Market Research usage |
| --- | --- |
| `stageId` | `market_research` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `scope` \| `secondary` \| `sufficiency` \| `sizing` |
| `currentScreen` | `explainer` \| `form` \| `tasks` \| `running` \| `diagnosis` \| `report` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/market-research.ts
  components/market-research/
    MarketResearchSectionFlow.tsx
    ScopeConfirmForm.tsx
    ScopeBriefReport.tsx
    SecondaryResearchRunner.tsx
    DossierReport.tsx
    SufficiencyGate.tsx
    ManualFallbackTaskWidget.tsx
    PrimaryValidationLog.tsx
    SizingEngineReport.tsx
    DecisionMatrix.tsx
    charts/
      MarketTrajectoryChart.tsx      # LineChart
      TamSamSomBarChart.tsx          # BarChart
      PorterRadarChart.tsx           # RadarChart
      ConfidenceBarsChart.tsx        # BarChart
      WtpSensitivityChart.tsx        # LineChart
      CompetitiveScatterChart.tsx    # ScatterChart (optional MVP+)
  lib/market-research/
    artifacts/
      scope-schema.ts
      dossier-schema.ts
      primary-log-schema.ts
      phase3-master-schema.ts
      keys.ts
    ingest/
      phase1-phase2-ingest.ts
    confidence/
      score.ts                     # deterministic: tier × recency × icpMatch
      gate.ts                      # score → required sizing task types
    sizing/
      triangulate.ts               # bottom-up / top-down / value-theory
      divergence.ts                # >3× reconciliation + rootCause
      cac-capture.ts               # value-capture band from CAC/runway
      stage-gate.ts                # venture vs bootstrapped audit
      scenarios.ts                 # conservative / base / optimistic
    instruments/
      generate.ts                  # Stage 3 copy-paste queries/worksheets/outreach
    research/
      types.ts
      prompt-builder.ts            # scope → dual-track brief (inverted tiers)
      geo-sources.ts               # regional source packs (IN/EU/US/global)
      whitelist.ts                 # allowlists + sentiment quarantine
      citation-grounding.ts        # URL ∈ tool response set
      extract-dossier.ts           # report → zod dossier (no LLM confidence)
      resolve-provider.ts
      run-suite.ts
    project.ts
    memo/
      render-executive-memo.ts     # JSON → markdown (derived only)
  app/
    market-research/page.tsx
    api/market-research/
      state/route.ts
      steps/scope/route.ts
      steps/secondary/route.ts
      steps/sufficiency/route.ts
      steps/sizing/route.ts
      research/run/route.ts
      research/[jobId]/route.ts
      uploads/route.ts             # CSV / screenshot metadata
```

Reuse: `SectionExplainer`, `StageStepFooter`, `DiagnosisLayout`, `Callout`, `Labeled*`, Ideation research provider adapters.

Prisma (follow repo migration skill):

- Prefer extending a shared `FounderResearchJob` **or** add `MarketResearchJob` mirroring `IdeationResearchJob` with `track: 'quantitative' | 'qualitative' | 'combined'` and extract target `dossier`.
- Store founder uploads as artifact attachments or `FounderStageArtifact` child payloads (CSV parsed JSON), not binary blobs in Postgres when possible (object storage later; MVP base64/meta + parsed rows OK if small).

---

## 4. Artifact contracts

All artifacts via existing `FounderStageArtifact` with `tenantId`, `userId`, `artifactKey`, `status: draft|locked`, `payload`, `version`.

### 4.1 Keys

```ts
export const MARKET_RESEARCH_ARTIFACT_KEYS = {
  scope: 'stage_1_research_scope_brief',
  dossier: 'stage_2_secondary_intelligence_dossier',
  primaryLog: 'stage_3_primary_validation_log',
  phase3Master: 'phase_3_market_sizing_artifact',
} as const;
```

### 4.2 Citation primitive (grounded)

```ts
citationSchema = z.object({
  institution: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int().optional(),
  url: z.string().url().optional(),
  tier: z.enum(['t1', 't2', 't3', 't4']),
  /** Must be true for any citation used in sizing math. */
  grounded: z.boolean(),
  /** Opaque id of the search/tool hit that produced this URL. */
  toolResultId: z.string().optional(),
  usage: z.enum(['sizing', 'qualitative_trend', 'sentiment_only']).default('sizing'),
  note: z.string().optional(),
});
```

Extract pipeline: collect `toolUrls` from provider/search responses → any citation URL not in that set gets `grounded: false` and is stripped from sizing modules (may remain as untrusted note).

### 4.3 Stage 1 — `Stage_1_Research_Scope_Brief`

```ts
ventureArchetypeSchema = z.enum(['venture_scale', 'bootstrapped', 'side_hustle']);

primaryMarketRegionSchema = z.enum(['IN', 'US', 'EU', 'UK', 'GLOBAL', 'OTHER']);

researchQuerySchema = z.object({
  id: z.string(),
  track: z.enum(['quantitative', 'qualitative']),
  module: z.enum([
    'macro_size_growth',
    'account_demographics',
    'budget_pricing',
    'analyst_predictions',
    'porters_five_forces',
    'competitive_audit',
  ]),
  queryText: z.string().min(1),
  /** Preferred institutions / datasets — not brittle site: operators. */
  preferredSources: z.array(z.string()).default([]),
  /** Quant: t4→t3→t2. Qual: may include t1. */
  tierPriority: z.array(z.enum(['t4', 't3', 't2', 't1'])).min(1),
});

researchScopeBriefSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  ingestedPhase1Ref: z.string(),
  ingestedPhase2Ref: z.string(),
  primaryHypothesisId: z.string(),
  siblingHypothesisIds: z.array(z.string()).default([]),
  ventureArchetype: ventureArchetypeSchema,
  minTamThresholdUsd: z.number().nonnegative(),
  targetAcvFloorUsd: z.number().positive(),
  primaryMarketRegion: primaryMarketRegionSchema,
  geography: z.object({
    include: z.array(z.string()).min(1),
    exclude: z.array(z.string()).default([]),
  }),
  geoSourcePackId: z.string(), // e.g. 'in_msme_v1' | 'us_census_v1'
  buyerPersona: z.object({
    title: z.string(),
    department: z.string().optional(),
    firmographics: z.string().optional(),
  }),
  runwayMonths: z.number().positive(),
  validationBudgetUsd: z.number().nonnegative(),
  /** Implied CAC ceiling for capture-band math (optional override). */
  impliedCacCeilingUsd: z.number().positive().optional(),
  statusQuoWorkarounds: z.array(z.string()).default([]),
  painSeverityNotes: z.string().optional(),
  fmfGaps: z.array(z.string()).default([]),
  queuedQueries: z.array(researchQuerySchema).min(1),
  researchScopeUnlocked: z.literal(true),
  founderConfirmedAt: z.string().datetime(),
  /** Optional derived memo — never required for lock. */
  executiveMemoMarkdown: z.string().optional(),
});
```

**Ingest mapping** (`phase1-phase2-ingest.ts`):

| Scope field | Source |
| --- | --- |
| `ventureArchetype` | Phase 1 master archetype |
| `targetAcvFloorUsd` | Phase 1 / Ideation boundary `acvFloorUsd` / hypothesis `estimatedAcvUsd` |
| `primaryMarketRegion` / `geography` | Phase 1 geo focus → `geo-sources.resolvePack()` |
| `runwayMonths` / `validationBudgetUsd` | Phase 1 params / workspace facts |
| `impliedCacCeilingUsd` | Derive from validation budget ÷ planned early customers (heuristic) |
| `primaryHypothesisId` | Phase 2 `finalProblemHypotheses[0]` (founder may pick) |
| `buyerPersona` | Hypothesis `targetIcp` + Phase 1 buyer class |
| `queuedQueries` | CMS templates + geo pack; quant `tierPriority: ['t4','t3','t2']`, qual may append `'t1'` |

### 4.4 Stage 2 — `Stage_2_Secondary_Intelligence_Dossier`

```ts
/** Confidence is always written by `confidence/score.ts` — never by the LLM extract. */
dataConfidenceSchema = z.object({
  variableKey: z.string(),
  scorePct: z.number().min(0).max(100),
  status: z.enum(['ok', 'INSUFFICIENT_PUBLIC_DATA', 'low_confidence']),
  factors: z.object({
    sourceTierWeight: z.number().min(0).max(1),
    recencyFactor: z.number().min(0).max(1),
    icpMatchPrecision: z.number().min(0).max(1),
  }),
  notes: z.string().optional(),
});

macroSizeModuleSchema = z.object({
  baselineYear: z.number().int(),
  baselineValueUsd: z.number().optional(),
  forecastYear: z.number().int(),
  forecastValueUsd: z.number().optional(),
  cagrPct: z.number().optional(),
  regionalSplit: z
    .array(z.object({ region: z.string(), sharePct: z.number(), valueUsd: z.number().optional() }))
    .default([]),
  citations: z.array(citationSchema).default([]),
});

accountDemographicsModuleSchema = z.object({
  totalAccounts: z.number().int().nonnegative().optional(),
  byCompanySize: z
    .array(z.object({ tier: z.string(), count: z.number().int().nonnegative() }))
    .default([]),
  citations: z.array(citationSchema).default([]),
});

budgetPricingModuleSchema = z.object({
  incumbentAcvUsd: z.number().optional(),
  spendPerEmployeeUsd: z.number().optional(),
  statusQuoAnnualCostUsd: z.number().optional(),
  citations: z.array(citationSchema).default([]),
});

analystPredictionSchema = z.object({
  statement: z.string(),
  horizonYear: z.number().int().optional(),
  citations: z.array(citationSchema).default([]),
});

porterForceSchema = z.object({
  force: z.enum([
    'competitive_rivalry',
    'buyer_power',
    'supplier_power',
    'threat_of_substitutes',
    'threat_of_new_entrants',
  ]),
  score1to5: z.number().min(1).max(5),
  evidence: z.string(),
  citations: z.array(citationSchema).default([]),
});

competitorRowSchema = z.object({
  name: z.string(),
  type: z.enum(['direct', 'indirect', 'workaround']),
  pricingNotes: z.string().optional(),
  coreStrength: z.string().optional(),
  customerFriction: z.string().optional(),
  citations: z.array(citationSchema).default([]),
});

dossierArtifactSchema = z.object({
  status: z.enum(['draft', 'COMPLETED & LOCKED']),
  scopeRef: z.string(),
  researchJobIds: z.array(z.string()).default([]),
  quantitative: z.object({
    macroSize: macroSizeModuleSchema,
    accountDemographics: accountDemographicsModuleSchema,
    budgetPricing: budgetPricingModuleSchema,
  }),
  qualitative: z.object({
    analystPredictions: z.array(analystPredictionSchema).default([]),
    portersFiveForces: z.array(porterForceSchema).length(5).optional(),
    competitiveLandscape: z.array(competitorRowSchema).default([]),
    jtbdSwitchingNotes: z.string().optional(),
    pestelNotes: z.string().optional(),
  }),
  /** JTBD pain clusters from sentiment sources — excluded from sizing. */
  jtbdPainClusters: z
    .array(
      z.object({
        theme: z.string(),
        evidence: z.string(),
        citations: z.array(citationSchema), // usage must be sentiment_only
      }),
    )
    .default([]),
  variableConfidence: z.array(dataConfidenceSchema).min(1),
  overallConfidencePct: z.number().min(0).max(100),
  executiveMemoMarkdown: z.string().optional(),
});
```

**Sizing-critical variables (Stage 3 gate):**  
`macro_baseline`, `macro_cagr`, `total_accounts`, `reachable_accounts`, `incumbent_acv`, `status_quo_cost`.

**Qual-only (do not block Stage 4 solely on these):** `porters_scores`, `competitor_set`, `jtbd_pain` — soft warnings OK.

**Never Stage 3 / never LLM confidence input:** `wtp`, interview transcripts, concept-test scores (Phase 4).

### 4.5 Stage 3 — `Stage_3_Primary_Validation_Log`

```ts
manualTaskTypeSchema = z.enum([
  'bottom_up_account_count',
  'baseline_status_quo_spend',
  'search_demand_intent', // optional commercial-intent proxy only
]);

generatedInstrumentSchema = z.object({
  kind: z.enum([
    'boolean_search_string',
    'registry_lookup_steps',
    'tally_worksheet',
    'spend_worksheet',
    'keyword_list',
    'short_outreach_blurb',
  ]),
  title: z.string(),
  body: z.string(), // copy-paste ready
  defaultTool: z.string(), // free/low-cost first
  optionalPaidUpgrade: z.string().optional(),
});

manualTaskSchema = z.object({
  id: z.string(),
  type: manualTaskTypeSchema,
  status: z.enum(['pending', 'in_progress', 'done', 'skipped']),
  recommendedTools: z.array(z.string()).default([]), // ordered: free first
  instructions: z.string(),
  instruments: z.array(generatedInstrumentSchema).min(1),
  missingVariableKeys: z.array(z.string()).min(1),
  result: z
    .object({
      verifiedTotalAccounts: z.number().int().nonnegative().optional(),
      verifiedBuyerLeads: z.number().int().nonnegative().optional(),
      statusQuoAnnualCostUsd: z.number().optional(),
      spendMethodNotes: z.string().optional(),
      monthlySearchVolume: z.number().optional(),
      cpcFloorUsd: z.number().optional(),
      searchTrajectory: z.enum(['rising', 'flat', 'declining']).optional(),
      attachmentRefs: z.array(z.string()).default([]),
    })
    .optional(),
});

primaryValidationLogSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  dossierRef: z.string(),
  gate: z.object({
    enteredBelowThreshold: z.boolean(),
    thresholdPct: z.literal(70),
    confidenceBeforePct: z.number(),
    confidenceAfterPct: z.number(),
    unlockedSizing: z.boolean(),
  }),
  tasks: z.array(manualTaskSchema),
  mergedVariableConfidence: z.array(dataConfidenceSchema),
  founderVerifiedAt: z.string().datetime(),
  executiveMemoMarkdown: z.string().optional(),
});
```

> Phase 4 owns: Van Westendorp, Mom Test scripts, concept tests. Do not add those task types here.

### 4.6 Stage 4 — `Phase_3_Market_Sizing_Artifact` (master)

```ts
moneyScenarioSchema = z.object({
  conservativeUsd: z.number().nonnegative(),
  baseUsd: z.number().nonnegative(),
  optimisticUsd: z.number().nonnegative(),
});

sizingMethodSchema = z.object({
  methodology: z.enum(['bottom_up', 'top_down', 'value_theory']),
  scopeDefinition: z.string(),
  tam: moneyScenarioSchema,
  sam: moneyScenarioSchema,
  somY1Y3: moneyScenarioSchema, // ARR for SOM
  inputs: z.object({
    globalAccounts: z.number().optional(),
    reachableAccounts: z.number().optional(),
    targetAcvUsd: z.number().optional(),
    captureRatePct: z.number().optional(),
    statusQuoSavingsUsd: z.number().optional(),
    valueCaptureSharePct: z.number().optional(),
  }),
  citations: z.array(citationSchema).default([]),
});

divergenceSchema = z.object({
  triggered: z.boolean(),
  ratio: z.number().positive(),
  threshold: z.literal(3),
  topDownTamBaseUsd: z.number().nonnegative(),
  bottomUpTamBaseUsd: z.number().nonnegative(),
  rootCause: z
    .enum([
      'category_definition_mismatch',
      'geography_scope_mismatch',
      'buyer_tier_mismatch',
      'stale_or_paywalled_top_down',
      'other',
    ])
    .optional(),
  rootCauseNotes: z.string().optional(),
  primaryStageGateMethod: z.enum(['bottom_up', 'blended']),
});

assumptionSliderBandSchema = z.object({
  key: z.enum(['target_acv_usd', 'capture_rate_pct', 'value_capture_share_pct']),
  min: z.number(),
  max: z.number(),
  default: z.number(),
  unit: z.enum(['usd', 'pct']),
});

stageGateVerdictSchema = z.object({
  recommendation: z.enum(['go', 'no_go', 'pivot']),
  label: z.string(),
  archetypeApplied: ventureArchetypeSchema,
  primaryMethod: z.enum(['bottom_up', 'top_down', 'value_theory', 'blended']),
  reasons: z.array(z.string()).min(1),
});

decisionMatrixRowSchema = z.object({
  decision: z.enum(['mvp_feature_scope', 'pricing_packaging', 'primary_gtm', 'roadmap_moat']),
  insight: z.string(),
  mandatoryAction: z.string(),
});

/** Structured handoff — Phase 4 generates its own interview/WTP instruments from these hooks. */
phase4HandoffSchema = z.object({
  recommendedSmokeTestPriceUsd: z.number().positive().optional(),
  recommendedGtmChannel: z.string().optional(),
  pricingHypothesisNotes: z.string().optional(),
  jtbdPainThemes: z.array(z.string()).default([]),
  suggestedPhase4Work: z.array(
    z.enum(['mom_test_interviews', 'van_westendorp_wtp', 'concept_test', 'smoke_landing']),
  ),
  pretotypingGuardrails: z.array(z.string()).default([]),
});

phase3MarketSizingArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  scopeRef: z.string(),
  dossierRef: z.string(),
  primaryLogRef: z.string(),
  executiveVerdict: z.object({
    stageGate: stageGateVerdictSchema,
    overallConfidencePct: z.number().min(0).max(100),
    confidenceBand: z.enum(['low', 'medium', 'high']),
    confidenceBreakdown: z.array(dataConfidenceSchema),
    thesisBullets: z.array(z.string()).min(1).max(5),
  }),
  macroForecast: z.object({
    trajectory: macroSizeModuleSchema,
    strategicTailwinds: z.array(analystPredictionSchema).default([]),
  }),
  triangulation: z.array(sizingMethodSchema).min(1),
  divergence: divergenceSchema,
  assumptionSliderBands: z.array(assumptionSliderBandSchema).default([]),
  displayTable: z.object({
    tam: moneyScenarioSchema.extend({ scopeDefinition: z.string(), citations: z.array(citationSchema) }),
    sam: moneyScenarioSchema.extend({ scopeDefinition: z.string(), citations: z.array(citationSchema) }),
    som: moneyScenarioSchema.extend({ scopeDefinition: z.string(), citations: z.array(citationSchema) }),
  }),
  qualitative: z.object({
    portersFiveForces: z.array(porterForceSchema).optional(),
    competitiveLandscape: z.array(competitorRowSchema).default([]),
    wedgeSummary: z.string().optional(),
  }),
  decisionMatrix: z.array(decisionMatrixRowSchema).min(4),
  phase4Handoff: phase4HandoffSchema,
  phase4Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('validation'),
    interviewTargetCount: z.number().int().positive(),
    unlockedWorkspaceTools: z.array(z.string()).default([]),
  }),
  /** Derived from JSON — not the lock source of truth. */
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});
```

---

## 5. Engines (pure TypeScript)

### 5.1 Deterministic confidence (`confidence/score.ts`)

```ts
// Per variable — LLM output never supplies scorePct.
scorePct = round(100 * sourceTierWeight * recencyFactor * icpMatchPrecision)
```

| Factor | How computed (illustrative — unit-test golden table) |
| --- | --- |
| `sourceTierWeight` | Best **grounded** sizing citation: t4=1.0, t3=0.85, t2=0.7, t1=0.55 (t1 rare for sizing); none / ungounded → 0 → `INSUFFICIENT_PUBLIC_DATA` |
| `recencyFactor` | pubYear ≥ current−2 → 1.0; −3..−5 → 0.8; older → 0.55; unknown → 0.6 |
| `icpMatchPrecision` | Geo+buyer+category match high=1.0, partial=0.7, generic national only=0.45 |

Overall % = weighted mean of **sizing-critical** variables only. Qual modules do not inflate the gate score.

### 5.2 Sufficiency gate (`confidence/gate.ts`)

```ts
function evaluateSufficiency(input: {
  variableConfidence: DataConfidence[];
  sizingCriticalKeys: string[];
  thresholdPct?: number; // default 70
}): {
  overallPct: number;
  belowThreshold: boolean;
  requiredTaskTypes: Array<'bottom_up_account_count' | 'baseline_status_quo_spend' | 'search_demand_intent'>;
};
```

- Any sizing-critical var `INSUFFICIENT_PUBLIC_DATA` or score &lt; threshold → map to Stage 3 task (accounts / spend; search optional).
- **Never** enqueue Mom Test, Van Westendorp, or concept-test tasks.
- After Stage 3 merge, recompute via `score.ts`; `unlockedSizing` when overall ≥ 70.

### 5.3 Instrument generator (`instruments/generate.ts`)

```ts
function generateInstruments(input: {
  scope: ResearchScopeBrief;
  taskType: ManualTaskType;
}): GeneratedInstrument[];
```

CMS templates + interpolation (ICP, geo, NAICS/MCA filters). Always include ≥1 free `defaultTool`. Paid upgrades optional strings only.

### 5.4 Triangulation (`sizing/triangulate.ts`) + divergence (`sizing/divergence.ts`)

```ts
function triangulateMarket(...): SizingMethod[];

function reconcileDivergence(input: {
  bottomUpTamBaseUsd: number;
  topDownTamBaseUsd: number;
  threshold?: 3;
}): Divergence;
```

| Method | Formula |
| --- | --- |
| Bottom-up TAM | `globalAccounts × targetAcv` |
| SAM | `reachableAccounts × targetAcv` |
| SOM Y1–Y3 | `SAM × captureRate` then clamp by runway, validation budget, sales capacity |
| Value-theory TAM | `accounts × statusQuoSavings × valueCaptureShare` where share ∈ **CAC-derived band** |

If `max/min > 3`: `triggered: true`, require `rootCause`, set `primaryStageGateMethod: 'bottom_up'`. Prefer founder-verified accounts/spend over secondary.

### 5.5 CAC-anchored capture (`sizing/cac-capture.ts`)

```ts
function valueCaptureBand(input: {
  statusQuoSavingsUsd: number;
  impliedCacCeilingUsd: number;
  targetAcvUsd: number;
  maxPaybackMonths: number; // e.g. 6 bootstrapped, 18 venture
}): { min: number; max: number; default: number };
```

Slider UI may only move within `{min,max}`. Rejects arbitrary 15–30% without CAC context.

### 5.6 Stage-gate audit (`sizing/stage-gate.ts`)

```ts
function auditStageGate(input: {
  archetype: VentureArchetype;
  triangulation: SizingMethod[];
  divergence: Divergence;
  somY1ArrUsd: number;
  founderMrrGoalUsd?: number;
  cacPaybackMonths?: number;
}): StageGateVerdict;
```

Uses **Bottom-Up** TAM/SAM when `divergence.triggered`; otherwise may blend for display but still prefer Bottom-Up for Venture RED/GREEN cutoffs.

| Archetype | GREEN (illustrative) | RED |
| --- | --- | --- |
| Venture-scale | Bottom-up base TAM ≥ $1B and path to $100M+ ARR | TAM &lt; $250M |
| Bootstrapped | SAM ~$10M–$50M and SOM Y1 covers MRR with CAC payback &lt; 6 mo | SAM too small / CAC fail |
| Side-hustle | Softer SOM vs time-available | — |

---

## 6. Research agent execution playbook

### 6.1 Source tiers — inverted for sizing + geo packs

Agents **must not** cite unverified SEO blogs / content farms for sizing. **Query order depends on track:**

| Track | Priority order | Notes |
| --- | --- | --- |
| **Quantitative sizing** | **Tier 4 → Tier 3 → Tier 2** | Never lead with Gartner/Forrester/IDC paywalls |
| **Qualitative trends / Porter / predictions** | Tier 1 → 2 → 3 | Tier 1 is appropriate here |
| **JTBD pain mining** | G2 / Capterra / Reddit / Peer Insights | `usage: sentiment_only` — **banned from sizing math** |

**Tier inventory**

- **Tier 4 (open / public):** regional registries + stats — US Census/BLS/SEC/FRED; India MCA/MoSPI/RBI/DPIIT; EU Eurostat; UK Companies House; OECD/World Bank/Pew  
- **Tier 3:** Statista, CB Insights, PitchBook, IBISWorld, Grand View, MarketsandMarkets (accessible summaries)  
- **Tier 2:** McKinsey, Bain, BCG, Sequoia, a16z, NFX, Bessemer  
- **Tier 1:** Gartner, Forrester, IDC — **qualitative / trend extraction only** for MVP  

`geo-sources.ts` maps `primaryMarketRegion` → preferred dataset names for brief construction (institution names, not brittle `site:` operators).

### 6.2 System directive (brief preamble)

```markdown
SYSTEM DIRECTIVE: MARKET RESEARCH & SIZING AGENT
1. SCOPE LOCK: Stay within ICP, geography, and ACV in Stage_1_Research_Scope_Brief.
2. QUANT SOURCE ORDER: Prefer open regional registries and Tier 3 databases for numbers.
   Do NOT prioritize Gartner/Forrester/IDC for TAM/SAM figures.
3. QUAL SOURCE ORDER: Use Tier 1–2 for analyst predictions, hype cycles, and strategic assumptions.
4. NO BRITTLE site: OPERATORS: Prefer natural queries naming the institution/dataset.
5. CITATION GROUNDING: Only cite URLs returned by the search/tool layer for this job.
   Never invent URLs. If a number lacks a grounded URL, mark INSUFFICIENT_PUBLIC_DATA.
6. SENTIMENT QUARANTINE: G2/Reddit/Capterra evidence → JTBD pain clusters only; never sizing.
7. FORWARD-LOOKING EXTRACTION: baseline value, forecast value, CAGR %, analyst predictions.
8. PAYWALL HONESTY: Qualitative insight OK with citation; hidden $ → INSUFFICIENT_PUBLIC_DATA.
9. NEVER OUTPUT a confidence percentage — the host system computes confidence.
```

### 6.3 Provider pipeline

```
Scope brief (+ geo pack, inverted tierPriority)
  → prompt-builder (quant modules 1–3, qual 4–6)
  → MarketResearchProvider.startRun
  → ResearchReport { markdown, toolHits[{id,url,title}], citations? }
  → citation-grounding (URL ∈ toolHits)
  → extract-dossier (LLM → zod modules; strip ungounded sizing cites)
  → confidence/score.ts (deterministic factors)
  → merge Stage 2 draft JSON (+ optional memo render)
```

| Env | Purpose |
| --- | --- |
| `LAUNCHOS_MARKET_RESEARCH_PROVIDER` | `stub` \| `gemini_deep_research` \| … |
| `LAUNCHOS_MARKET_RESEARCH_EXTRACT_MODEL` | Structured extract model (default shared flash) |

### 6.4 Job model

```ts
MarketResearchJob {
  id, tenantId, userId,
  status: queued | running | extracting | succeeded | failed | cancelled,
  providerId: string,
  externalId?: string,
  track: 'combined' | 'quantitative' | 'qualitative',
  scopeSnapshot: ResearchScopeBrief,
  researchBrief: string,
  reportText?: string,
  reportCitations?: unknown,
  extractedDossierPartial?: unknown,
  error?: string,
  createdAt, updatedAt
}
```

---

## 7. APIs

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/market-research/state` | Progress + latest drafts/locks + gate flags |
| POST | `/api/market-research/steps/scope` | Save draft / lock Stage 1 |
| POST | `/api/market-research/steps/secondary` | Trigger run / lock dossier when ready |
| POST | `/api/market-research/steps/sufficiency` | Update tasks / lock primary log |
| POST | `/api/market-research/steps/sizing` | Compute (or recompute) + lock Phase 3 master |
| POST | `/api/market-research/research/run` | Start research job from locked scope |
| GET | `/api/market-research/research/[jobId]` | Poll status / report |
| POST | `/api/market-research/uploads` | Attach CSV/metadata for Stage 3 widgets |

All routes: session auth, `tenantId`+`userId` scope, re-validate unlock gate.

Sizing lock path:

1. Validate Stage 1–3 locked (or Stage 3 auto-pass log).  
2. Run `triangulate` + `auditStageGate` server-side.  
3. Persist `phase_3_market_sizing_artifact` locked.  
4. Set `validation` progress active; project workspace facts.

---

## 8. UI / charts wiring

| Component | Data source | Chart |
| --- | --- | --- |
| `MarketTrajectoryChart` | `dossier.quantitative.macroSize` / master `macroForecast` | `LineChart` series baseline→forecast |
| `TamSamSomBarChart` | `displayTable` scenarios | Grouped `BarChart` (TAM/SAM/SOM × 3 cases) |
| `PorterRadarChart` | `portersFiveForces[].score1to5` | `RadarChart` |
| `ConfidenceBarsChart` | `variableConfidence` | Horizontal `BarChart`; draw 70 reference via annotation or second series |
| `DivergenceCompareChart` | `divergence` Top-Down vs Bottom-Up | Paired `BarChart` |
| `CompetitiveScatterChart` | competitors mapped to x=price proxy, y=friction (MVP+) | `ScatterChart` |

Accessibility: chart containers have text summaries / data tables for screen readers; CMS provides `aria` labels via id map.

> WTP sensitivity charts live in **Phase 4**, not Market Research.

Manual Fallback Task Widget:

- One card per sizing `manualTaskSchema`
- Accordion: **auto-generated instruments** (copy buttons)
- Tool links ordered free → paid optional
- Upload control with stable CMS `id`
- Status chip updates confidence bars (formula parts visible as secondary text)

---

## 9. Workspace fact projection

On each stage lock, project:

| Namespace | Examples |
| --- | --- |
| `market_research.scope.*` | archetype, ACV, geo, primaryHypothesisId |
| `market_research.confidence.*` | overallPct, insufficient keys |
| `market_research.sizing.*` | tamBase, samBase, somBase, verdict |
| `market_research.decision.*` | recommended price, GTM, MVP wedge |
| `gate.validation` | unlocked true/false |

Phase 4 Validation context pack should load sizing + decision matrix without re-asking.

---

## 10. Testing plan

| Layer | Coverage |
| --- | --- |
| Unit | Zod fixtures for all 4 artifacts; `score.ts` factor table; `gate.ts` (no Phase-4 task types); `divergence.ts` (&gt;3×); `cac-capture.ts`; `stage-gate.ts`; ingest + geo packs |
| Unit | `citation-grounding` rejects fabricated URLs; sentiment cites cannot enter triangulation |
| Unit | `extract-dossier` golden markdown → JSON **without** confidence fields from LLM |
| Unit | `instruments/generate` produces free-tool-first copy-paste payloads |
| Component | Scope confirm; ManualFallbackTaskWidget + instruments; JSON-bound charts/sliders |
| API | Gate enforcement; lock transitions; Validation unlock; Phase 4 handoff present |
| E2E | Phase 2 → stub research (geo IN or US) → sizing fallback or auto-pass → Phase 3 lock → `/validation` |

---

## 11. Resolved build decisions (from pre-build gaps)

| Topic | Resolution |
| --- | --- |
| **`primaryMarketRegion`** | Collected in Founder Fit Stage 1 baselines (`profileBaselinesSchema`). Projected to `profile.primary_market_region`. Ingested into Ideation boundary grid and research briefs; Market Research Stage 1 reads the same field. Shared helpers: `src/lib/market/primary-market-region.ts`. |
| **Validation budget → USD** | Phase 1 keeps bands `0_500` / `500_2500` / `2500_plus`. Map via `validationBudgetBandToUsd()` → midpoints `250` / `1500` / `5000` for CAC / capture-band math. |
| **Archetype naming** | Phase 1 keeps `bootstrapped_cashflow`. Market Research stage-gate uses `toMarketResearchArchetype()` → `bootstrapped`. |
| **Citation grounding (MVP)** | Deep Research report may still scrape provisional URLs. **Authoritative citations** come from the **post-process extract JSON** (`citations[]` + opportunity `sourceUrls`) written to `reportCitations` with `fromExtract: true`. Markdown regex is fallback only when extract returns none. |
| **Unlock cutover** | Phase 2 lock activates `market_research` and keeps `validation` locked. Phase 3 master lock sets `market_research=complete` and `validation=active`. |
| **Locked Stage 1 / region backfill** | **Ignore** migrating already-locked Stage 1 rows. Only demo data is locked for now — re-seed / re-run Founder Fit when region is needed. No production backfill job. |
| **Currency** | MVP display + math = **USD** (`MARKET_RESEARCH_DISPLAY_CURRENCY`). |
| **RadarChart** | Shipped `PorterRadarChart` via `@mui/x-charts/RadarChart` (F5 largely closed for Porter). |
| **Shared vs separate research job table** | **MVP:** reuse Ideation `ideationResearchJob` + provider (`taskSnapshot.kind = 'market_research'`). Dedicated table deferred → F6. |
| **Multi-hypothesis sizing** | Primary only in MVP |
| **Stage 3 uploads** | `/api/market-research/uploads` → `attachmentRefs` on task results (CSV / PNG / PDF / TXT) |
| **Geo packs in MVP** | `IN` + `US` + `GLOBAL` first; EU/UK templates stubbed |

### 11.1 Phase 1 → Scope Brief ingest map

| Scope field | Phase 1 / Phase 2 source |
| --- | --- |
| `primaryMarketRegion` | Stage 1 `baselines.primaryMarketRegion` |
| `ventureArchetype` | Stage 1 `governance.ventureArchetype` → `toMarketResearchArchetype` |
| `targetAcvFloorUsd` | Ideation boundary `acvFloorUsd` / hypothesis `estimatedAcvUsd` |
| `runwayMonths` | Stage 1 `baselines.runwayMonths` |
| `validationBudgetUsd` | `validationBudgetBandToUsd(baselines.validationBudget)` |
| `impliedCacCeilingUsd` | `validationBudgetUsd / max(1, plannedEarlyCustomers)` (default planned = 5) |
| `buyerPersona` | Phase 2 hypothesis `targetIcp` + Stage 4 buyer class |
| `geography.include` | Derived from `primaryMarketRegion` label pack |

### 11.2 Future items (deferred)

| ID | Item | Notes |
| --- | --- | --- |
| F1 | **True tool-hit URL grounding** | Provider returns first-class `toolHits[{id,url}]`; extract citations must match hit set (stricter than report-text / extract JSON). |
| F2 | **Multi-currency sizing** | INR / EUR / GBP display + FX snapshot for India/EU founders; keep internal canonical USD or local base. |
| F3 | **Locked Stage 1 region backfill** | Migrate already-locked profiles missing `primaryMarketRegion` (N/A while only demo is locked). |
| F4 | **EU / UK geo packs (full)** | Expand beyond stubs: Eurostat / Companies House query templates + CMS instrument copy. |
| F5 | **Native RadarChart** | **Mostly done** — Porter uses RadarChart; keep note if any bar fallback remains elsewhere. |
| F6 | **Shared / dedicated research job table** | MVP reuses Ideation job store; extract dedicated `MarketResearchJob` or shared `FounderResearchJob` when needed. |
| F7 | **Multi-hypothesis parallel sizing** | Run Stage 2–4 for shortlist siblings in one click (sequential today). |
| F8 | **Stage 3 SaaS OAuth / webhooks** | Typeform / SurveyMonkey / Tally live connect (CSV upload is MVP). |
| F9 | **Demo Validation → Market Research migration** | **Done (runtime sync)** — `syncMarketResearchUnlock()` on dashboard layout / MR / Validation pages repairs progress from locked Phase 2 / Phase 3 artifacts. |
| F10 | **Investor PDF / shareable memo export** | Render `executiveMemoMarkdown` + charts to PDF. |

---

## 12. References

- Product scope / build: [Market-Research-Scope-Build-Plan.md](./Market-Research-Scope-Build-Plan.md)  
- Ideation research provider: [Ideation-Technical-Design.md](./Ideation-Technical-Design.md) §6  
- Prisma migration skill: `.cursor/skills/prisma-migrations/SKILL.md`
