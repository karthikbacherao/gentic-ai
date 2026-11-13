# Problem/Solution Hypothesis (Phase 5) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream contracts:** [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
**Status:** Draft — not started  
**Last status update:** 2026-11-13

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit Phase 4 evidence | Prefill canvas/VPC from beachheads, frictions, guardrails |
| Same UX spine | Explainer → form → report |
| Falsify before build | RAT Top 3 required; no pretotype unlock without them |
| Traceability | Every MVP feature maps to a validated pain |
| Dual-layer artifacts | Typed JSON source of truth |
| Server-enforced gates | Client cannot lock Phase 5 if thresholds fail |
| IDE stays locked | `LOCK_IDE_TAB` projected true |
| CMS copy | `src/cms/hypothesis.ts` |
| Hide internals | Ranking / coverage math in `lib/hypothesis/*` |

---

## 2. System context

```
Phase 4 lock (Problem Validation)
  → FounderStageProgress.hypothesis = active
  → pretotyping remains locked until Phase 5 complete
        │
        ▼
 /hypothesis  →  HypothesisSectionFlow (3 sections)
        │
        ├── artifacts: lean_canvas → rat_prioritization → phase5_master
        └── unlock Pretotyping when phase5_master locked
```

### 2.1 Unlock gate

```ts
canEnterHypothesis =
  phase4Artifact.status === 'locked' &&
  phase4.master.phase5Gateway.status === 'UNLOCKED';

canEnterPretotyping =
  phase5Artifact.status === 'locked' &&
  phase5.master.phase6Gateway.status === 'UNLOCKED';
```

Extend `syncValidationUnlock` (or add `syncHypothesisUnlock`) so Phase 5-locked sessions activate `pretotyping` and complete `hypothesis`.

### 2.2 Progress model

| Field | Hypothesis usage |
| --- | --- |
| `stageId` | `hypothesis` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `canvas` \| `rat` \| `vpc` |
| `currentScreen` | `explainer` \| `form` \| `report` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/hypothesis.ts
  components/hypothesis/
    HypothesisSectionFlow.tsx
    LeanCanvasSection.tsx
    RatPrioritizationSection.tsx
    VpcSection.tsx
    ExitGateReport.tsx
    charts/
      RatRiskChart.tsx
      VpcCoverageChart.tsx
  lib/hypothesis/
    artifacts/
      keys.ts
      lean-canvas-schema.ts
      rat-schema.ts
      phase5-master-schema.ts
    ingest/phase4-ingest.ts
    canvas/generate-lean-canvas.ts      # stub + LLM
    rat/extract-assumptions.ts
    rat/rank.ts
    vpc/build-vpc.ts
    vpc/coverage.ts                    # pure: pain→feature coverage
    gate/exit-gate.ts
    project.ts
    prerequisites.ts
    sync-unlock.ts
  app/(dashboard)/hypothesis/page.tsx
  app/api/hypothesis/
    state/route.ts
    steps/canvas/route.ts
    steps/rat/route.ts
    steps/vpc/route.ts
```

---

## 4. Artifact schemas (Zod contracts)

### 4.1 Keys

```ts
export const HYPOTHESIS_STAGE_ID = 'hypothesis' as const;

export const HYPOTHESIS_ARTIFACT_KEYS = {
  canvas: 'stage_5_1_lean_canvas',
  rat: 'stage_5_2_rat_prioritization',
  phase5Master: 'phase_5_problem_solution_hypothesis_master',
} as const;
```

### 4.2 Stage 1 — Lean Canvas

```ts
leanCanvasBlocksSchema = z.object({
  problem: z.string().min(1),
  customerSegments: z.string().min(1),
  uniqueValueProposition: z.string().min(1),
  solution: z.string().min(1),
  channels: z.string().min(1),
  revenueStreams: z.string().min(1),
  costStructure: z.string().min(1),
  keyMetrics: z.string().min(1),
  unfairAdvantage: z.string().min(1),
});

stage51LeanCanvasSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  phase4Ref: z.string(),
  blocks: leanCanvasBlocksSchema,
  beachheadSegmentIds: z.array(z.string()).min(1),
  solutionGuardrails: z.array(z.string()).default([]),
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.3 Stage 2 — RAT

```ts
ratAssumptionSchema = z.object({
  id: z.string(),
  statement: z.string().min(1),
  sourceBlock: z.enum([
    'problem',
    'customerSegments',
    'uniqueValueProposition',
    'solution',
    'channels',
    'revenueStreams',
    'costStructure',
    'keyMetrics',
    'unfairAdvantage',
  ]),
  impactIfWrong: z.number().min(1).max(5),
  evidenceStrength: z.number().min(1).max(5), // 1=weak evidence → higher priority
  riskScore: z.number(), // derived: impact * (6 - evidenceStrength)
  falsifiableHypothesis: z.string().min(1),
  passFailCriterion: z.string().min(1),
  suggestedPhase6Instrument: z.enum([
    'smoke_landing',
    'fake_door',
    'concierge',
    'pricing_cta',
    'waitlist',
  ]),
});

stage52RatSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  canvasRef: z.string(),
  assumptions: z.array(ratAssumptionSchema).min(3),
  top3AssumptionIds: z.array(z.string()).length(3),
  backlogAssumptionIds: z.array(z.string()).default([]),
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.4 Stage 3 — Phase 5 master (includes VPC)

```ts
vpcPainSchema = z.object({
  id: z.string(),
  label: z.string(),
  sourceFrictionId: z.string().optional(),
});

vpcFeatureSchema = z.object({
  id: z.string(),
  label: z.string(),
  relievesPainIds: z.array(z.string()).min(1),
  createsGainIds: z.array(z.string()).default([]),
});

vpcSchema = z.object({
  jobs: z.array(z.string()).min(1),
  pains: z.array(vpcPainSchema).min(3),
  gains: z.array(z.string()).default([]),
  features: z.array(vpcFeatureSchema).min(1).max(3),
  painRelievers: z.array(z.string()).default([]),
  gainCreators: z.array(z.string()).default([]),
});

phase5MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  canvasRef: z.string(),
  ratRef: z.string(),
  vpc: vpcSchema,
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(exitGateCriterionSchema).min(5),
  }),
  phase6Handoff: z.object({
    unlockedPhase: z.literal('PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR'),
    lockIdeTabRemainsActive: z.literal(true),
    top3RatIds: z.array(z.string()).length(3),
    suggestedInstruments: z.array(z.string()).min(1),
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

## 5. Engines (pure TypeScript)

| Module | Responsibility |
| --- | --- |
| `canvas/generate-lean-canvas.ts` | Phase 4 context → draft 9 blocks (stub + LLM) |
| `rat/extract-assumptions.ts` | Canvas → assumption candidates |
| `rat/rank.ts` | `riskScore = impactIfWrong * (6 - evidenceStrength)` |
| `vpc/coverage.ts` | Top-3 pains all have ≥1 feature mapping; feature count ≤3 |
| `gate/exit-gate.ts` | Canvas + RAT + VPC coverage + guardrail ack |

### 5.1 Exit gate defaults

```ts
const DEFAULTS = {
  minRats: 3,
  maxMvpFeatures: 3,
  requirePainCoveragePercent: 100,
  lockIdeTab: true,
};
```

---

## 6. APIs

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/hypothesis/state` | Progress + drafts/locks |
| GET/PUT/POST | `/api/hypothesis/steps/canvas` | Generate / save / lock Lean Canvas |
| GET/PUT/POST | `/api/hypothesis/steps/rat` | Extract / save / lock RATs |
| GET/PUT/POST | `/api/hypothesis/steps/vpc` | Prefill VPC / save / lock Phase 5 master |

All routes: session auth, `tenantId`+`userId`, re-validate Phase 4 unlock + prior stage locks.

---

## 7. UI wiring

| Component | Data |
| --- | --- |
| Lean Canvas grid | 9 text areas + guardrail chips |
| RAT table | Sortable impact/evidence; Top 3 picker |
| VPC split panes | Profile ↔ value map + coverage checklist |
| Exit gate report | Criteria chips + handoff summary |

---

## 8. Workspace fact projection

On locks, project at least:

- `hypothesis.canvas.locked`
- `hypothesis.rat.top3_ids`
- `hypothesis.vpc.feature_ids`
- `gate.phase6.unlocked`
- `gate.lock_ide_tab` (true)

---

## 9. Env

No new required env vars. Optional:

| Var | Purpose |
| --- | --- |
| `LAUNCHOS_HYPOTHESIS_CANVAS_PROVIDER` | `stub` \| `gemini` |
| `LAUNCHOS_HYPOTHESIS_RAT_PROVIDER` | `stub` \| `gemini` |

Reuse existing Gemini keys.

---

## 10. Testing

| Layer | Cases |
| --- | --- |
| Unit | RAT riskScore ordering; VPC coverage 2/3 fail vs 3/3 pass; feature >3 fail |
| Unit | Zod fixtures for 5.1 / 5.2 / master |
| Scripted | Stub canvas → stub RAT → VPC pass → `phase6Gateway.UNLOCKED` |

---

## 11. Resolved build decisions

| Topic | Resolution |
| --- | --- |
| Sections | 3: Canvas → RAT → VPC+Gate |
| Tab id | Keep `hypothesis` / `/hypothesis` |
| IDE lock | Remains active |
| Next unlock | `pretotyping` |
| Nav label | Keep `Hypothesis` for now |

---

## 12. References

- Product scope / build: [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md)  
- Upstream: [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
