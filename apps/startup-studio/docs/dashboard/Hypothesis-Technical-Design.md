# Problem/Solution Hypothesis & Business Model (Phase 5) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream:** [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
**Status:** MVP implemented — provider + APIs + clickable canvas UI; polish remaining  
**Last status update:** 2026-11-14

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit Phase 1–4 | Prefill from locked masters + facts; never hard-code CRE sample copy |
| Pathway engines | Recommend A1/B1 from founder track; persist overrides |
| Traceability | VPC 1:1 pain/anxiety → reliever (3–5 rows); server rejects orphans |
| XYZ for Phase 6 | Numerical conversion gates as typed fields |
| Clickable Lean Canvas | Maurya 9-block visual; card click → detail editor |
| Falsify before build | Top 3 RATs required |
| Dual-layer artifacts | Typed JSON + derived memo |
| Server gates | Client cannot lock Phase 5 if thresholds fail |
| IDE stays locked | `LOCK_IDE_TAB` projected true |
| CMS | `src/cms/hypothesis.ts` |
| Encrypt at rest | Artifacts go through existing store (encryption when enabled) |

---

## 2. System context

```
Phase 4 lock
  → FounderStageProgress.hypothesis = active
  → pretotyping locked until Phase 5 complete
        │
        ▼
 /hypothesis  →  HypothesisSectionFlow (3 sections)
        │
        ├── stage_5_1_hypothesis_formulation
        ├── stage_5_2_lean_canvas_business_model
        ├── phase_5_hypothesis_business_model (master + RATs)
        └── unlock pretotyping when master locked
```

### 2.1 Unlock gates

```ts
canEnterHypothesis =
  phase4.status === 'locked' &&
  phase4.master.phase5Gateway.status === 'UNLOCKED';

canEnterPretotyping =
  phase5.status === 'locked' &&
  phase5.master.phase6Gateway.status === 'UNLOCKED';
```

### 2.2 Progress model

| Field | Values |
| --- | --- |
| `stageId` | `hypothesis` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `formulation` \| `canvas` \| `rat` |
| `currentScreen` | `explainer` \| `form` \| `report` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/hypothesis.ts
  components/hypothesis/
    HypothesisSectionFlow.tsx
    FormulationSection.tsx          # pathways + matrix + XYZ
    PainFeatureMatrixTable.tsx
    XyzHypothesisEditor.tsx
    VariantExperimentsTable.tsx
    LeanCanvasSection.tsx
    LeanCanvasBoard.tsx             # Maurya visual grid
    LeanCanvasBlockCard.tsx         # clickable teaser card
    LeanCanvasBlockDetail.tsx       # drawer / sheet editor
    MoatPanels.tsx                  # immediate vs long-run
    RatSection.tsx
    RatLedgerTables.tsx             # SOL + PRC tables
    ExitGateReport.tsx
  lib/hypothesis/
    artifacts/
      keys.ts
      formulation-schema.ts
      lean-canvas-schema.ts
      rat-schema.ts                 # extend existing
      phase5-master-schema.ts
    ingest/phase4-ingest.ts
    pathways/
      select-hypothesis-pathway.ts  # A1–A4 recommendation
      select-business-pathway.ts    # B1–B4 recommendation
    formulation/
      generate-pain-feature-matrix.ts
      generate-xyz-hypothesis.ts
    canvas/
      generate-lean-canvas.ts
      maurya-layout.ts              # block order + grid areas
    moat/generate-moats.ts
    rat/extract-assumptions.ts
    rat/rank.ts
    gate/exit-gate.ts
    project.ts
    prerequisites.ts
    sync-unlock.ts
  app/(dashboard)/hypothesis/page.tsx
  app/api/hypothesis/
    state/route.ts
    steps/formulation/route.ts
    steps/canvas/route.ts
    steps/rat/route.ts
```

---

## 4. Artifact schemas (Zod)

### 4.1 Keys

```ts
export const HYPOTHESIS_STAGE_ID = 'hypothesis' as const;

export const HYPOTHESIS_ARTIFACT_KEYS = {
  formulation: 'stage_5_1_hypothesis_formulation',
  canvas: 'stage_5_2_lean_canvas_business_model',
  phase5Master: 'phase_5_hypothesis_business_model',
} as const;
```

> Note: Existing scaffold used `stage_5_1_lean_canvas` / `stage_5_2_rat_prioritization`. **Rename** to the keys above when implementing (or migrate aliases). Prefer new keys for Module 5.1/5.2 clarity.

### 4.2 Pathways

```ts
hypothesisPathwayIdSchema = z.enum(['A1_strategyzer_xyz', 'A2_yc_hair_on_fire', 'A3_hbs_switching', 'A4_sequoia_future_back']);
businessPathwayIdSchema = z.enum(['B1_lean_canvas_nfx', 'B2_osterwalder_bmc', 'B3_sequoia_unit_econ', 'B4_yc_default_alive']);
```

### 4.3 Stage 1 — Hypothesis Formulation

```ts
painFeatureRowSchema = z.object({
  frictionId: z.string(),                 // Phase 4 ID
  frictionLabel: z.string(),
  quantifiedStatusQuo: z.string(),
  mvpReliever: z.string().min(1),
  featureId: z.string(),
  v2Exclusion: z.string().default(''),
});

xyzHypothesisSchema = z.object({
  id: z.string().default('HYP-MASTER-05'),
  targetIcp: z.string().min(1),
  triggerEvent: z.string().min(1),
  statusQuoProblem: z.string().min(1),
  solutionMechanism: z.string().min(1),
  pricingAnchor: z.string().min(1),
  xyzPrediction: z.object({
    visitorConversionPercent: z.number().positive(),      // e.g. 12
    qualifiedLeadDepositPercent: z.number().positive(),   // e.g. 20
    minPaidDepositsOrLois: z.number().int().positive(),   // e.g. 5
    depositAmountUsd: z.number().positive(),              // e.g. 1000
    narrativeMarkdown: z.string().optional(),
  }),
});

landingVariantSchema = z.object({
  id: z.string(),                         // HYP-VAR-A
  personaLabel: z.string(),
  sourceIcpIds: z.array(z.string()).default([]),
  heroHook: z.string().min(1),
  primaryCta: z.string().min(1),
  conversionGate: z.string().min(1),
  isPrimary: z.boolean().default(false),
});

stage51FormulationSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  hypothesisPathwayId: hypothesisPathwayIdSchema,
  pathwayOverrideReason: z.string().optional(),
  painFeatureMatrix: z.array(painFeatureRowSchema).min(1).max(5),
  masterHypothesis: xyzHypothesisSchema,
  variants: z.array(landingVariantSchema).min(1),
  phase4GuardrailsAcknowledged: z.array(z.string()).default([]),
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.4 Stage 2 — Lean Canvas + Moats

```ts
canvasBlockKeySchema = z.enum([
  'problem', 'customerSegments', 'uniqueValueProposition', 'solution',
  'channels', 'revenueStreams', 'costStructure', 'keyMetrics', 'unfairAdvantage',
]);

canvasBlockSchema = z.object({
  key: canvasBlockKeySchema,
  title: z.string(),
  teaserBullets: z.array(z.string()).max(3),
  bodyMarkdown: z.string().min(1),
  evidenceRefs: z.array(z.string()).default([]), // friction IDs, quote IDs
});

moatSchema = z.object({
  immediate: z.array(z.string()).min(1),
  longRun: z.array(z.string()).min(1),
});

stage52LeanCanvasSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  businessPathwayId: businessPathwayIdSchema,
  formulationRef: z.string(),
  blocks: z.array(canvasBlockSchema).length(9),
  moats: moatSchema,
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.5 Stage 3 — RAT + Phase 5 master

Extend existing `rat-schema.ts`:

```ts
ratCategorySchema = z.enum(['solution', 'pricing']);
ratRiskLevelSchema = z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

ratAssumptionSchema = z.object({
  id: z.string(),                         // RAT-SOL-01
  category: ratCategorySchema,
  statement: z.string().min(1),
  riskLevel: ratRiskLevelSchema,
  whyItMatters: z.string().min(1),
  sourceBlock: canvasBlockKeySchema.optional(),
  impactIfWrong: z.number().min(1).max(5),
  evidenceStrength: z.number().min(1).max(5),
  riskScore: z.number(),
  phase6Experiment: z.string().min(1),
  passFailCriterion: z.string().min(1),
  suggestedPhase6Instrument: z.enum([
    'smoke_landing', 'fake_door', 'concierge', 'pricing_cta', 'waitlist', 'wizard_of_oz', 'benchmark',
  ]),
});

phase5MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  selectedPathways: z.object({
    hypothesisPathwayId: hypothesisPathwayIdSchema,
    businessPathwayId: businessPathwayIdSchema,
  }),
  formulationRef: z.string(),
  canvasRef: z.string(),
  assumptions: z.array(ratAssumptionSchema).min(3),
  top3AssumptionIds: z.array(z.string()).length(3),
  backlogAssumptionIds: z.array(z.string()).default([]),
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(z.object({
      id: z.string(),
      label: z.string(),
      passed: z.boolean(),
    })),
  }),
  phase6Handoff: z.object({
    unlockedPhase: z.literal('PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR'),
    lockIdeTabRemainsActive: z.literal(true),
    xyz: xyzHypothesisSchema,
    primaryVariantId: z.string(),
    top3RatIds: z.array(z.string()).length(3),
    designPartnerPoolSize: z.number().int().nonnegative(),
  }),
  phase6Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('pretotyping'),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});
```

---

## 5. Clickable Lean Canvas — UI/tech contract

### 5.1 Layout engine

`maurya-layout.ts` returns CSS grid template areas matching Ash Maurya:

| Block | Grid area |
| --- | --- |
| problem | `problem` (left col, top) |
| solution | `solution` |
| uniqueValueProposition | `uvp` (center, tall) |
| unfairAdvantage | `advantage` |
| customerSegments | `segments` |
| keyMetrics | `metrics` (under problem/solution) |
| channels | `channels` (under advantage/segments) |
| costStructure | `cost` (bottom left) |
| revenueStreams | `revenue` (bottom right) |

Desktop: CSS `grid-template-areas`. Mobile: stacked order `problem → segments → uvp → solution → channels → unfairAdvantage → metrics → revenue → cost`.

### 5.2 Card + detail interaction

```ts
type CanvasUiState = {
  selectedBlock: CanvasBlockKey | null;
  draft: Stage52LeanCanvasDraft;
};

// Click LeanCanvasBlockCard → setSelectedBlock(key)
// LeanCanvasBlockDetail reads draft.blocks[key], autosaves via PUT
```

| Requirement | Implementation |
| --- | --- |
| Clickable | `button` / `CardActionArea`; `aria-expanded` |
| Detail | MUI `Drawer` (right, ≥400px) desktop; `SwipeableDrawer`/`Dialog` mobile |
| Focus | Trap focus in drawer; Esc closes |
| Evidence chips | From `evidenceRefs` → Phase 4 friction labels |
| Teaser sync | On save, recompute `teaserBullets` = first 3 non-empty lines / bullets |
| Motion | 2–3 intentional: card hover lift, drawer slide, selected ring — no confetti |

### 5.3 Prefill mapping (from formulation + Phase 4)

| Canvas block | Primary source |
| --- | --- |
| problem | Top frictions + alternatives from Phase 4 |
| solution | Locked pain→feature `mvpReliever`s |
| uvp | Generated from XYZ solution + ICP |
| customerSegments | Beachhead ICPs + buying center |
| channels | Phase 3/4 GTM hints + warm DP count |
| revenueStreams | XYZ pricing anchor |
| costStructure | Bootstrapped defaults + COGS assumption |
| keyMetrics | XYZ conversion targets + AARRR stubs |
| unfairAdvantage | Moat generator (immediate from founder/guardrails) |

---

## 6. Engines (pure TS)

| Module | Responsibility |
| --- | --- |
| `select-hypothesis-pathway.ts` | Bootstrapped + pretotype track → A1; disqualify A4 |
| `select-business-pathway.ts` | Bootstrapped cash-flow → B1 |
| `generate-pain-feature-matrix.ts` | Phase 4 frictions + anxieties → 1:1 rows (provider) |
| `generate-xyz-hypothesis.ts` | ICP + pricing + conversion defaults |
| `generate-lean-canvas.ts` | Formulation + Phase 4 → 9 blocks |
| `generate-moats.ts` | Immediate/long from domain + guardrails |
| `extract-assumptions.ts` | Canvas + pricing → SOL/PRC RAT candidates |
| `rank.ts` | `riskScore = impactIfWrong * (6 - evidenceStrength)`; CRITICAL boost |
| `exit-gate.ts` | Pathways + matrix coverage + canvas + Top3 RATs + guardrails |

### 6.1 Exit gate defaults

```ts
const DEFAULTS = {
  maxMvpFeatures: 3,
  requirePainCoveragePercent: 100,
  minRats: 3,
  minMoatsImmediate: 1,
  minMoatsLongRun: 1,
  lockIdeTab: true,
};
```

---

## 7. APIs

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/hypothesis/state` | Progress + drafts/locks + ingest summary |
| GET/PUT/POST | `/api/hypothesis/steps/formulation` | Generate / save / lock Stage 5.1 |
| GET/PUT/POST | `/api/hypothesis/steps/canvas` | Generate / save / lock Stage 5.2 |
| GET/PUT/POST | `/api/hypothesis/steps/rat` | Extract / save / lock master + unlock Phase 6 |

Auth: session; `tenantId`+`userId`; re-validate Phase 4 unlock + prior section locks.

---

## 8. Tables (UI data contracts)

| Table | Columns | Component |
| --- | --- | --- |
| Pathway A* | Pathway, method, fit, status | Radio/select + CMS blurbs |
| Pain→Feature | Friction/anxiety ID, status quo, MVP reliever, v2 exclusion | Editable rows 1–5 (1:1 VPC) |
| XYZ variants | Variant ID, persona, hero, CTA | Editable; mark primary |
| Pathway B* | Framework, focus, fit, status | Radio/select |
| RAT SOL | ID, assumption, risk, why, experiment, pass | Sortable |
| RAT PRC | same | Sortable |
| Top 3 picker | Rank, ID, instrument | Drag or numbered select |

---

## 9. Workspace facts

On locks, project at least:

- `hypothesis.pathway.hypothesis_id`
- `hypothesis.pathway.business_id`
- `hypothesis.xyz.visitor_conversion_percent`
- `hypothesis.features.ids`
- `hypothesis.canvas.locked`
- `hypothesis.rat.top3_ids`
- `gate.phase6.unlocked`
- `gate.lock_ide_tab` = true

---

## 10. Env & model-agnostic provider

| Var | Purpose |
| --- | --- |
| `LAUNCHOS_HYPOTHESIS_PROVIDER` | `stub` \| `gemini` (default `gemini` when keys present, else `stub`) |
| Reuse existing Gemini / Vertex keys | Same as Founder Fit / Validation extract |

**Provider contract** (`lib/hypothesis/provider/`):

```ts
interface HypothesisGenerationProvider {
  id: string;
  generateFormulation(ctx: Phase4IngestPack, pathway: HypothesisPathwayId): Promise<FormulationDraft>;
  generateLeanCanvas(ctx: FormulationLocked + Phase4IngestPack, pathway: BusinessPathwayId): Promise<CanvasDraft>;
  extractRats(ctx: CanvasLocked + FormulationLocked): Promise<RatAssumption[]>;
}
```

Engines call the interface only — never import a concrete model SDK in UI or route handlers. Add future providers without schema changes.

---

## 11. Testing

| Layer | Cases | Status |
| --- | --- | --- |
| Unit | Pathway defaults: bootstrapped → A1/B1; A4 rejected | Done (`hypothesis-path.test.ts`) |
| Unit | Matrix: missing 1:1 / orphan / >5 rows / A2–A3 wedge refs | Done |
| Unit | RAT ranking + Top 3 length | Done |
| Unit | Exit gate (guardrails, Top 3, IDE lock) | Done |
| Unit | Provider stub + `LAUNCHOS_HYPOTHESIS_PROVIDER=stub` | Done |
| Unit | `syncHypothesisUnlock` pretotyping activate / re-lock | Done (`hypothesis-sync-unlock.test.ts`) |
| Component | LeanCanvasBoard: click→drawer, edit, locked no-op | Done (`LeanCanvasBoard.test.tsx`) |
| Scripted | Stub A1→B1→RAT→`phase6Gateway.UNLOCKED`; A2/B4; A3/B2/B3; guardrail fail | Done (`hypothesis-scripted-path.test.ts`) |

---

## 12. Resolved build decisions

| Topic | Resolution |
| --- | --- |
| Sections | 3: Formulation → Canvas+Moats → RAT+Gate |
| Canvas UX | Clickable Maurya cards + detail drawer |
| Default pathways | A1 + B1 |
| Scaffold | **Replace** old keys/CMS/schemas (no aliases) |
| Pathway UX | **Full alternate forms** per A1–A3 / B1–B4 |
| Traceability | Strategyzer VPC **1:1** friction/anxiety → reliever (3–5 rows) |
| Generation | Model from day 1 via **model-agnostic** provider; stub for CI |
| Reset | **Lock-forward only** (no Phase 5 reset in MVP) |
| Artifact keys | `stage_5_1_hypothesis_formulation`, `stage_5_2_lean_canvas_business_model`, `phase_5_hypothesis_business_model` |
| Next unlock | `pretotyping` |
| CRE samples | Docs/fixtures only |

---

## 13. Sample Phase 5 lock payload (shape)

```json
{
  "schema_version": "5.1.0",
  "artifact_id": "Phase_5_Hypothesis_Business_Model_Artifact",
  "status": "COMPLETED & LOCKED",
  "selected_pathways": {
    "hypothesis_pathway": "A1_strategyzer_xyz",
    "business_model_pathway": "B1_lean_canvas_nfx"
  },
  "standardized_hypothesis": {
    "id": "HYP-MASTER-05",
    "pricing_anchor": "$1,200/mo + $25/lease",
    "xyz_landing_page_target": ">=12% email, >=5 $1,000 deposits"
  },
  "top_riskiest_assumptions_to_test_in_phase_6": [
    "RAT-PRC-01",
    "RAT-SOL-01",
    "RAT-PRC-02"
  ],
  "phase_6_entry_gate": {
    "next_phase": "Phase 6: Customer Validation (Landing Page & Fake Door)",
    "ready_to_unlock": true
  }
}
```

---

## 14. References

- Scope: [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md)  
- Upstream: [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
- Existing scaffold: `src/lib/hypothesis/artifacts/*` (extend/rename)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
