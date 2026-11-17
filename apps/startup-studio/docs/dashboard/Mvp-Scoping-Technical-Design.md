# MVP Scoping & Scope Reduction (Phase 7.1) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Mvp-Scoping-Scope-Build-Plan.md](./Mvp-Scoping-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream:** [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md)  
**Status:** In progress — stub implementation (M0–M8)  
**Last status update:** 2026-11-17

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit Phase 1–6 | Prefill from locked masters + facts; never hard-code CRE samples |
| Pathway-shaped drafting | S1–S4 change **how** candidates are generated/refined; shared PRD schema |
| Days estimate, credits budget | Founders edit `effortDays`; persist derived `effortCredits`; budget = 100 credits ≈ 45 days |
| Separate Pri / Sev | `pri` and `sev` are distinct enums/columns |
| Framework table in explainer | CMS content for 7.1.1 explainer (YC/Kniberg/Ries/MoSCoW/Cagan) |
| Landing promise parity | Phase 6 claims seed Must-Haves |
| WoZ / Concierge explicit | Concierge excluded from eng budget; hybrid = 50% eng days |
| Server gates | Cannot lock if Must-Have software credits/days exceed budget |
| CMS | `src/cms/mvp-scoping.ts` + pathway questionnaires |
| Domain agnostic | Provider input = Phase 6 ingest pack only |

---

## 2. System context

```
Phase 6 lock
  → FounderStageProgress.mvp = active
        │
        ▼
 /mvp  →  MvpSectionFlow (4 sections)
        │
        ├── stage_7_1_1_boundary_calibration   (pathwayId + frameworks explainer)
        ├── stage_7_1_2_candidates_journeys    (pathway-specific process)
        ├── stage_7_1_3_scope_reduction        (shared ruthless editor)
        ├── phase_7_1_mvp_scoping              (master PRD)
        └── Soft Launch gateway (7.2)
```

### 2.1 Unlock gates

```ts
canEnterMvp =
  phase6.status === 'locked' &&
  phase6.master.phase7Gateway.status === 'UNLOCKED';

canLockPhase71 =
  mustHaveSoftwareCredits <= effectiveCreditBudget &&
  mustHaveSoftwareDays <= effectiveBuildCapDays &&
  journeysCoverMustHaves &&
  landingPromiseClaimsCovered &&
  fourRisksReviewed &&
  Boolean(pathwayId);
```

### 2.2 Progress model

| Field | Values |
| --- | --- |
| `stageId` | `mvp` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `boundary` \| `candidates` \| `ruthless_editor` \| `prd` |
| `currentScreen` | `explainer` \| `process` \| `report` |

| Section | Process sub-steps |
| --- | --- |
| 7.1.1 | `explainer_frameworks` → `select_pathway` → `calibrate` → `four_risks` → `confirm_budget` |
| 7.1.2 | Pathway-specific (see §6) → `edit_candidates` → `edit_journeys` |
| 7.1.3 | `moscow` → `effort_meter` → `crack_check` → `approve_cuts` |
| 7.1.4 | `edit_prd` → `validate` → `lock` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/mvp-scoping.ts                    # framework table, pathway cards, meter copy
  cms/mvp-scoping-questionnaires.ts     # S1–S4 questionnaires
  components/mvp/
    MvpSectionFlow.tsx
    MvpBreadcrumbs.tsx
    BudgetMeterChip.tsx                 # days primary, credits secondary
    BoundarySection.tsx
    FrameworkExplainerTable.tsx         # 7.1.1 explainer
    PathwayPicker.tsx                   # S1–S4 cards
    FourRiskChecklist.tsx
    CandidatesSection.tsx
    FeatureCandidateTable.tsx           # columns: Pri | Sev | …
    UserJourneyEditor.tsx
    pathway/
      S1WedgeCapProcess.tsx
      S2VerticalSliceProcess.tsx
      S3RatLearningProcess.tsx
      S4CaganRiskProcess.tsx
    RuthlessEditorSection.tsx
    CrackCheckPanel.tsx
    PrdSection.tsx
    PrdFeatureTableEditor.tsx           # Pri | Sev columns
    MvpScopingReport.tsx
  lib/mvp/
    artifacts/…
    ingest/phase6-ingest.ts
    pathways/
      types.ts                          # S1|S2|S3|S4
      select-default-pathway.ts
    budget/
      credits.ts                        # 100↔45 mapping, effortCredits derive
    guardrails/
      persona-pushback.ts
      landing-promise.ts
    provider/
      types.ts
      resolve-provider.ts
      stub-provider.ts
      gemini-provider.ts
    ruthless/
      moscow.ts
      crack-check.ts
      effort-sum.ts
    sync-unlock.ts
  app/api/mvp/…
```

---

## 4. Budget: days estimate ↔ credits

```ts
export const DEFAULT_CREDIT_BUDGET = 100;
export const DEFAULT_DAY_CAP = 45;
export const CREDITS_PER_DAY = DEFAULT_CREDIT_BUDGET / DEFAULT_DAY_CAP; // 100/45

export function daysToCredits(effortDays: number): number {
  return Math.round(effortDays * CREDITS_PER_DAY * 100) / 100;
}

export function creditsToDays(credits: number): number {
  return Math.round((credits / CREDITS_PER_DAY) * 100) / 100;
}

/** When Founder Fit tightens day cap, scale credit budget proportionally. */
export function effectiveCreditBudget(buildCapDays: number): number {
  const days = Math.min(Math.max(buildCapDays, 1), DEFAULT_DAY_CAP);
  return Math.round(days * CREDITS_PER_DAY);
}
```

| Layer | Unit |
| --- | --- |
| Founder edit | `effortDays` |
| Persisted derived | `effortCredits = daysToCredits(effortDays)` |
| Founder budget copy | “100 credits ≈ 45 builder days” |
| Meter | `Must-Have: {days}d / {cap}d · {credits} / {budget} credits` |
| Lock gate | Both days and credits must be within effective caps |

**Hybrid:** count `Math.ceil(effortDays * 0.5)` toward eng days (and derived credits).  
**Concierge:** `effortDays` tracked as ops load; **0** toward eng budget.

---

## 5. Artifact schemas (sketches)

### 5.1 Keys

| Key | Section |
| --- | --- |
| `stage_7_1_1_boundary_calibration` | 7.1.1 |
| `stage_7_1_2_candidates_journeys` | 7.1.2 |
| `stage_7_1_3_scope_reduction` | 7.1.3 |
| `phase_7_1_mvp_scoping` | 7.1.4 master |

### 5.2 Pathway + boundary

```ts
type ScopingPathwayId = 'S1' | 'S2' | 'S3' | 'S4';

type Stage711BoundaryDraft = {
  processStep:
    | 'explainer_frameworks'
    | 'select_pathway'
    | 'calibrate'
    | 'four_risks'
    | 'confirm_budget';
  pathwayId: ScopingPathwayId;          // default S1
  wedgeStatement: string;
  verticalSliceStatement: string;
  validatedLearningGoal: string;
  creditBudget: number;                 // default 100; scales with day cap
  buildCapDays: number;                 // default 45; Founder Fit may lower
  founderArchetype: 'technical' | 'domain' | 'growth' | 'serial' | 'unknown';
  personaGuardrailsApplied: string[];
  fourRisks: {
    value: { ok: boolean; notes: string };
    usability: { ok: boolean; notes: string };
    feasibility: { ok: boolean; notes: string };
    viability: { ok: boolean; notes: string };
  };
  landingPromiseClaims: Array<{
    id: string;
    claim: string;
    sourceExpId?: string;
    sourceCopyField?: string;
  }>;
  executiveMemoMarkdown?: string;
};
```

### 5.3 Feature + journeys

```ts
type Pri = 'P0' | 'P1' | 'P2' | 'P3';
type Sev = 'Sev-1' | 'Sev-2' | 'Sev-3' | 'Sev-4';
type DeliveryMode = 'software' | 'concierge' | 'hybrid';
type Moscow = 'must' | 'should' | 'could' | 'wont';

type FeatureCandidate = {
  featId: string;
  name: string;
  upstreamIds: string[];
  valueSummary: string;
  effortDays: number;                   // founder estimation unit
  effortCredits: number;                // derived + persisted
  deliveryMode: DeliveryMode;
  moscow: Moscow;
  pri: Pri;                             // separate column
  sev: Sev;                             // separate column
  targetRelease: 'v1.0' | 'v1.1' | 'v2.0';
  journeyIds: string[];
  scopeSignal: 'keep' | 'challenge' | 'cut';
  riskScores?: {                        // S4
    value: number;
    usability: number;
    feasibility: number;
    viability: number;
  };
};

type Stage712CandidatesDraft = {
  processStep: string;                  // pathway-specific + edit_*
  pathwayId: ScopingPathwayId;
  features: FeatureCandidate[];
  journeys: UserJourney[];              // recommend 2; max 4
  ratCoverage?: Array<{ ratId: string; featIds: string[] }>; // S3
  executiveMemoMarkdown?: string;
};
```

### 5.4 Scope reduction + master

```ts
type Stage713ScopeReductionDraft = {
  processStep: 'moscow' | 'effort_meter' | 'crack_check' | 'approve_cuts';
  pathwayId: ScopingPathwayId;
  features: FeatureCandidate[];
  mustHaveSoftwareDays: number;
  mustHaveSoftwareCredits: number;
  mustHaveConciergeDays: number;
  effectiveCapDays: number;
  effectiveCreditBudget: number;
  withinCap: boolean;
  crackChecks: CrackCheckScenario[];
  cutRationaleByFeatId: Record<string, string>;
};

type Phase71Master = {
  status: 'COMPLETED & LOCKED';
  pathwayId: ScopingPathwayId;
  releaseName: string;
  beachheadIcpIds: string[];
  creditBudget: number;
  buildTimeBoxDays: number;
  activationGoals: string[];
  retentionGoals: string[];
  explicitNonGoals: string[];
  journeys: UserJourney[];
  features: FeatureCandidate[];
  nfr: {
    accuracyNotes?: string;
    unitEconomicsCeiling?: string;
    securityNotes?: string;
    telemetryEvents: Array<{ event: string; purpose: string }>;
  };
  phase72Gateway: { status: 'UNLOCKED'; nextPhase: 'soft_launch' };
  lockIdeTabRemainsActive: boolean;
  lockedAt: string;
  executiveMemoMarkdown?: string;
  prdMarkdown?: string;
};
```

---

## 6. Pathway process contracts

| Pathway | 7.1.2 process emphasis | Provider hook |
| --- | --- | --- |
| **S1** (default) | Wedge → landing Musts → FEAT draft → attach UJs → pre-prune | `generateCandidates({ pathway: 'S1' })` |
| **S2** | UJs first → FEAT per step → glue fill → prune | journeys generated before/alongside features |
| **S3** | RAT×FEAT matrix → drop non-learning → UJs | requires `top3Rats` in ingest |
| **S4** | Score 4 risks → keep high feasible → MoSCoW seed | fills `riskScores` |

```ts
interface MvpScopingProvider {
  generateBoundary(input: {
    ingest: Phase67IngestPack;
    pathwayId?: ScopingPathwayId;
  }): Promise<ProviderResult<Stage711BoundaryDraft>>;

  generateCandidates(input: {
    ingest: Phase67IngestPack;
    boundary: Stage711BoundaryDraft;   // includes pathwayId
  }): Promise<ProviderResult<Pick<Stage712CandidatesDraft, 'features' | 'journeys' | 'ratCoverage'>>>;

  generateCrackChecks(input: {
    features: FeatureCandidate[];
    journeys: UserJourney[];
  }): Promise<ProviderResult<CrackCheckScenario[]>>;

  derivePrdMarkdown(input: {
    boundary: Stage711BoundaryDraft;
    features: FeatureCandidate[];
    journeys: UserJourney[];
    nfr: Phase71Master['nfr'];
  }): Promise<ProviderResult<string>>;
}
```

Default pathway selection: `selectDefaultPathway(ingest) → 'S1'` (override heuristics later if RATs dominate → suggest S3).

---

## 7. Cap / effort sum

```ts
function engDaysTowardBudget(f: FeatureCandidate): number {
  if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return 0;
  if (f.deliveryMode === 'concierge') return 0;
  if (f.deliveryMode === 'hybrid') return Math.ceil(f.effortDays * 0.5);
  return f.effortDays;
}

function sumMustHaveSoftwareDays(features: FeatureCandidate[]): number {
  return features.reduce((sum, f) => sum + engDaysTowardBudget(f), 0);
}

function sumMustHaveSoftwareCredits(features: FeatureCandidate[]): number {
  return daysToCredits(sumMustHaveSoftwareDays(features));
}
```

On every feature save: recompute `effortCredits` from `effortDays`.

---

## 8. API contracts (summary)

| Method | Path | Notes |
| --- | --- | --- |
| GET/PUT/POST | `/api/mvp/steps/boundary` | Includes `pathwayId`; POST locks |
| GET | `/api/mvp/steps/candidates?pathway=` | Generate for selected pathway |
| PUT/POST | `/api/mvp/steps/candidates` | Save / lock |
| GET/PUT/POST | `/api/mvp/steps/ruthless-editor` | Shared; crack-check sub-route |
| GET/PUT/POST | `/api/mvp/steps/prd` | Validate days+credits; lock master |
| GET | `/api/mvp/state` | Progress + meter snapshot |

Changing `pathwayId` after candidates exist: require confirm → regenerate (keep founder edits only if merge policy added later; MVP = regenerate).

---

## 9. UI composition notes

- **`FrameworkExplainerTable`**: renders CMS five-framework rows in 7.1.1 explainer (required).  
- **`PathwayPicker`**: four cards; S1 marked Recommended.  
- **`FeatureCandidateTable` / PRD table**: columns include **Pri** and **Sev** separately (never combined).  
- **`BudgetMeterChip`**: `{mustDays}d / {capDays}d · {mustCredits} / {creditBudget} credits`.

---

## 10. Testing strategy

| Layer | Cases |
| --- | --- |
| Unit `credits.ts` | 45d → 100 credits; 1d → ≈2.22; hybrid 50%; concierge 0 |
| Unit schemas | `pri`/`sev` required; `effortCredits` matches days |
| Unit pathways | Default S1; each pathway stub returns valid FEAT/UJ |
| Scripted path | S1: boundary → candidates → cut ≤ budget → PRD lock |
| Integration | API S1 generate → ruthless → lock; over-budget lock 400 |

---

## 11. Resolved build decisions

| Topic | Decision |
| --- | --- |
| Pathways | **S1–S4**; default **S1** |
| Estimation | **Days** (`effortDays`) |
| Budget | **100 credits ≈ 45 days**; internal `effortCredits` |
| Pri / Sev | **Separate columns** |
| Framework table | **7.1.1 explainer** |
| Soft Launch | Out of 7.1 |
| CRE samples | Docs/fixtures only |

---

## 12. Open points (remaining)

| # | Question | Default |
| --- | --- | --- |
| O1 | IDE unlock | Explicit “Start build” after PRD lock |
| O2 | Require CR_High pass? | Any Phase 6 lock; warn |
| O3 | Gemini first ship? | Stub first |
| O4 | Persist `prdMarkdown` on lock? | Yes |

---

## 13. References

- [Mvp-Scoping-Scope-Build-Plan.md](./Mvp-Scoping-Scope-Build-Plan.md)  
- [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md) (pathway UX)  
- [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md)  
- [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
