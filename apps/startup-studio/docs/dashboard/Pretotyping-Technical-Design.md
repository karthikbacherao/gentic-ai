# Pretotyping / Customer Validation (Phase 6) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream:** [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
**Status:** MVP implemented for **6.1 + 6.2**; **6.3** stub only  
**Last status update:** 2026-11-15

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit Phase 1–5 | Prefill from locked masters + facts; never hard-code sample founder ICPs |
| Interactive refine | Multi-step state machine; not one static table dump |
| K = 2–3 ceiling | Server enforces finalist count unless traffic exception |
| SDR one-line | 5-part formula validated before Format B lock |
| Observable-only | Reject psychographic language in strict definitions / prior behaviors |
| 1 ICP = 1 arm | Experiment playbook isolation rules on lock |
| Dual-layer artifacts | Typed JSON + derived memo |
| No deploy in 6.2 | Playbook lock ≠ page host / ads / analytics |
| IDE stays locked | `LOCK_IDE_TAB` projected true |
| CMS | `src/cms/pretotyping.ts` |
| Encrypt at rest | Artifacts go through existing store (encryption when enabled) |

---

## 2. System context

```
Phase 5 lock
  → FounderStageProgress.pretotyping = active
  → mvp locked until Phase 6 complete (via 6.3 later)
        │
        ▼
 /pretotyping  →  PretotypingSectionFlow (3 sections; 6.3 stub)
        │
        ├── stage_6_1_final_icp_hypothesis
        ├── stage_6_2_landing_experiment_playbook
        ├── phase_6_pretotyping_master          (deferred — 6.3)
        └── unlock mvp when master locked       (deferred)
```

### 2.1 Unlock gates

```ts
canEnterPretotyping =
  phase5.status === 'locked' &&
  phase5.master.phase6Gateway.status === 'UNLOCKED';

canEnterSection62 =
  stage61.status === 'locked';

canEnterSection63 =
  stage62.status === 'locked'; // UI reachable as stub; APIs no-op until built

canEnterMvp =
  phase6.status === 'locked' &&
  phase6.master.phase7Gateway.status === 'UNLOCKED'; // after 6.3
```

### 2.2 Progress model

| Field | Values |
| --- | --- |
| `stageId` | `pretotyping` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `icp_refinement` \| `landing_experiment` \| `painted_door` |
| `currentScreen` | `explainer` \| `process` \| `report` |

**Process sub-steps (6.1 only, stored on artifact draft, not progress row):**  
`matrix` → `audit` → `scoring` → `final_select` → `hypotheses`

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/pretotyping.ts
  cms/pretotyping-questionnaires.ts          # audit challenges, refine prompts
  components/pretotyping/
    PretotypingSectionFlow.tsx
    PretotypingBreadcrumbs.tsx
    IcpRefinementSection.tsx                 # 6.1 orchestrator
    IcpExplainer.tsx                         # accelerator frameworks table
    IcpMatrixTable.tsx                       # Format A (scrollable)
    IcpAuditWizard.tsx                       # per-row challenges
    IcpScoringPanel.tsx                      # Aulet 8 + ranking
    IcpFinalSelect.tsx                       # K=2–3 picker
    FinalIcpTable.tsx                        # Format B comparison
    FinalIcpHypothesisTable.tsx
    IcpRefinementReport.tsx
    LandingExperimentSection.tsx             # 6.2 orchestrator
    LandingExperimentExplainer.tsx
    ExperimentDraftEditor.tsx
    ExperimentPlaybookTable.tsx
    LandingExperimentReport.tsx
    PaintedDoorStubSection.tsx               # 6.3 placeholder
  lib/pretotyping/
    artifacts/
      keys.ts
      icp-format-a-schema.ts
      icp-format-b-schema.ts
      final-icp-hypothesis-schema.ts
      landing-experiment-schema.ts
      stage61-schema.ts
      stage62-schema.ts
      phase6-master-schema.ts                # stub fields for later
    ingest/phase5-ingest.ts                  # + phase1–4 as needed
    refine/
      generate-format-a.ts
      audit-row.ts
      score-aulet.ts
      select-final-k.ts
      generate-final-hypotheses.ts
    experiment/
      generate-playbook.ts
      validate-isolation.ts
    gate/section-gates.ts
    provider/
      types.ts
      stub-provider.ts
      gemini-provider.ts
      resolve-provider.ts
    sync-unlock.ts
    prerequisites.ts
  app/api/pretotyping/
    state/route.ts
    steps/
      icp-refinement/route.ts                # GET generate / PUT draft / POST lock
      landing-experiment/route.ts
```

---

## 4. Artifact keys & contracts

### 4.1 Keys

```ts
export const PRETOTYPING_STAGE_ID = 'pretotyping' as const;

export const PRETOTYPING_ARTIFACT_KEYS = {
  icpRefinement: 'stage_6_1_final_icp_hypothesis',
  landingExperiment: 'stage_6_2_landing_experiment_playbook',
  phase6Master: 'phase_6_pretotyping_master', // deferred
} as const;
```

### 4.2 Format A row (Zod sketch)

```ts
icpFormatARowSchema = z.object({
  segmentLabel: z.string().min(1),
  icpId: z.string().regex(/^ICP-\d{2}[A-C]\.\d$/),
  oneLineStrictDefinition: z.string().min(20).max(400),
  model: z.enum(['B2B', 'B2C', 'B2B2C', 'Marketplace']),
  industryVertical: z.string().min(1),
  geo: z.string().min(1),
  firmographicFilters: z.record(z.string()),
  domainQualifiers: z.record(z.string()),
  observablePriorBehaviors: z.array(z.string()).min(2),
  triggerPainAndEvent: z.string().min(1),
  buyingCenter: z.object({
    economicBuyer: z.string(),
    dailyUser: z.string(),
    influencer: z.string(),
    blocker: z.string(),
  }),
  primaryChannels: z.array(z.string()).min(2),
  selectionCriteria: z.array(z.string()).min(3),
  eliminationCriteria: z.array(z.string()).min(3),
  auletHxcScore: z.number().min(1).max(5),
  auletRationale: z.string().min(1),
  phase4Signal: z.object({
    painConfirmPercent: z.number().optional(),
    n: z.number().optional(),
    note: z.string().optional(),
  }),
  status: z.enum(['CANDIDATE', 'REFINED', 'SELECTED_FINAL', 'ELIMINATED']),
  eliminationNote: z.string().optional(),
});
```

### 4.3 Stage 6.1 locked payload

```ts
stage61ArtifactSchema = z.object({
  processStep: z.enum(['matrix', 'audit', 'scoring', 'final_select', 'hypotheses']),
  formatA: z.array(icpFormatARowSchema).min(6).max(9),
  formatB: z.array(icpFormatBRowSchema).min(2).max(3),
  hypotheses: z.array(finalIcpHypothesisSchema).min(2).max(3),
  trafficAcknowledgement: z.literal(true),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime().optional(),
});
```

**Lock server checks:**

- `formatB.length` ∈ {2, 3}  
- Each `formatB.icpId` exists in Format A as `SELECTED_FINAL`  
- Every non-selected Format A row has `ELIMINATED` + `eliminationNote`  
- Each hypothesis maps 1:1 to a Format B id  
- One-line definitions pass SDR heuristic (no banned psychographic tokens; contains role + exclusion cue)  
- Models not mixed inside a single row  

### 4.4 Stage 6.2 locked payload

```ts
stage62ArtifactSchema = z.object({
  experiments: z.array(landingExperimentRowSchema).min(2).max(3),
  isolationMode: z.enum(['dedicated_routes', 'dtr_same_model', 'mixed']),
  powerNotes: z.string().min(1),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime().optional(),
});

landingExperimentRowSchema = z.object({
  experimentId: z.string(), // EXP-…
  icpId: z.string(),
  hypothesisId: z.string(),
  routeOrUtmPlan: z.string().min(1),
  messagingOutline: z.object({
    hook: z.string(),
    proof: z.string(),
    cta: z.string(),
    tone: z.string(),
  }),
  independentVariable: z.string(),
  dependentVariables: z.array(z.string()).min(1),
  trafficChannels: z.array(z.string()).min(1),
  minSampleN: z.number().int().min(93),
  passGate: z.string(),
  iterateGate: z.string(),
  failGate: z.string(),
  linkedRatIds: z.array(z.string()).default([]),
  risksAndGuardrails: z.string().min(1),
  crHighSurveyPlanned: z.literal(true),
  qualitativeFollowUpPlanned: z.literal(true),
});
```

**Lock server checks:**

- `experiments.length === formatB.length` and id coverage complete  
- If `isolationMode === 'dedicated_routes'`, routes unique per ICP  
- Reject `isolationMode === 'mixed'` unless flagged `allowMixedIsolation` (default false → hard reject)  
- `minSampleN ≥ 93` per arm  
- Anti-vanity flags true  

---

## 5. APIs

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/pretotyping/state` | Progress + latest 6.1/6.2 drafts + ingest snapshot |
| GET | `/api/pretotyping/steps/icp-refinement` | Generate Format A (optional `?step=`) |
| PUT | `/api/pretotyping/steps/icp-refinement` | Save draft (matrix/audit/scoring/final/hypotheses) |
| POST | `/api/pretotyping/steps/icp-refinement` | Lock Stage 6.1 |
| GET | `/api/pretotyping/steps/landing-experiment` | Generate playbook draft from locked 6.1 |
| PUT | `/api/pretotyping/steps/landing-experiment` | Save playbook draft |
| POST | `/api/pretotyping/steps/landing-experiment` | Lock Stage 6.2 |

Auth: session required; `tenantId` + `userId` from session. Prerequisites middleware mirrors Hypothesis (`requirePhase5Locked`, `requireStage61Locked` for 6.2).

### 5.1 Provider interface (model-agnostic)

```ts
interface PretotypingProvider {
  generateFormatA(ctx: Phase15IngestPack): Promise<FormatARow[]>;
  auditSuggestions(row: FormatARow, ctx: Phase15IngestPack): Promise<AuditChallenge[]>;
  scoreRows(rows: FormatARow[], ctx: Phase15IngestPack): Promise<ScoredRow[]>;
  generateHypotheses(finalists: FormatBRow[], ctx: Phase15IngestPack): Promise<FinalHypothesis[]>;
  generateExperimentPlaybook(
    locked61: Stage61Artifact,
    rats: RatAssumption[],
  ): Promise<LandingExperimentRow[]>;
}
```

Stub provider returns deterministic fixtures from ingest industry/model fields. Gemini provider maps the same contracts.

---

## 6. UI flow details

### 6.1 Section screens

```
explainer
  → process (sub-stepper: matrix | audit | scoring | final_select | hypotheses)
  → report (Format B + Hypothesis tables; Edit returns to process if unlocked)
```

**Explainer must render** the Accelerator Frameworks table from CMS (not hard-coded in JSX beyond structure).

**Process UX notes:**

- Format A: horizontal `TableContainer`; row click opens side/below editor (same Lean Canvas lesson — avoid overflow).  
- Audit: one card per row with challenge Q&A; “Mark refined” sets status.  
- Scoring: sortable table + score chips.  
- Final select: checkboxes with hard max 3 / min 2; require elimination notes when unchecking after shortlist.  
- Outcome: comparison tables (Format B + Hypotheses) with **Edit** when not locked.

### 6.2 Section screens

```
explainer (power table + dedicated vs DTR + anti-vanity)
  → process (draft playbook → refine fields)
  → report (readable experiment tables per ICP; Edit when unlocked)
```

After Save draft → prefer readable table view + Edit (reuse RAT pattern).

### 6.3 Stub

Explainer-only + “Coming next” outcome; primary CTA disabled; cannot lock Phase 6 yet.

---

## 7. Ingest pack (Phase 1–5)

```ts
type Phase15IngestPack = {
  founderTrack: string;
  guardrails: { lockIdeTab: boolean; interviewFloors?: unknown };
  phase3: { geo?: string; acvFloor?: number; beachheads?: unknown[] };
  phase4: {
    topIcps?: unknown[];
    frictions?: unknown[];
    jtbd?: unknown;
    designPartners?: unknown;
  };
  phase5: {
    hypothesisPathwayId: string;
    businessPathwayId: string;
    xyz?: unknown;
    leanCanvasSummary?: unknown;
    top3Rats: Array<{ id: string; statement: string; instrument: string }>;
  };
};
```

`AGENT-RULE-01`: refuse Format A generation if Phase 5 master or Phase 4 master missing.

---

## 8. Workspace facts (on locks)

| When | Facts |
| --- | --- |
| Stage 6.1 lock | `pretotyping.icp.final_ids`, `pretotyping.hypothesis.ids`, `pretotyping.k` |
| Stage 6.2 lock | `pretotyping.experiment.ids`, `pretotyping.isolation_mode` |
| Phase 6 lock (later) | `gate.phase7.unlocked`, keep `gate.lock_ide_tab` |

---

## 9. Sync unlock

Extend Hypothesis sync pattern:

- Phase 5 locked → pretotyping `active` (if not complete)  
- Phase 6 master locked (future) → pretotyping `complete`, mvp `active`  
- Until 6.3 exists: locking 6.2 does **not** unlock MVP  

Demo wipe: extend `wipe-demo-hypothesis` sibling `wipe-demo-pretotyping.ts` (6.1/6.2 keys + facts; reset step to `icp_refinement` / explainer; keep Phase 5 locked).

---

## 10. Testing plan

| Suite | Covers |
| --- | --- |
| Unit schemas | Format A/B, hypotheses, playbook parse + lock validators |
| Unit refine | K gate, isolation reject, psychographic token reject |
| Component | Format A table scroll; final select min/max; experiment report tables |
| Scripted path | Phase 5 locked → 6.1 generate→audit→select→lock → 6.2 generate→lock → 6.3 stub visible, MVP still locked |

---

## 11. Security & tenancy

- All reads/writes scoped `tenantId` + `userId`  
- Artifacts via encrypted store helpers  
- No public landing deploy endpoints in 6.1/6.2  

---

## 12. Open implementation choices (defaults)

| Topic | Default for MVP |
| --- | --- |
| Format A column density | Show teaser columns in grid; full 18 in row editor |
| Aulet scoring | Agent proposes; founder can override score 1–5 |
| Traffic exception for K&gt;3 | Not offered in MVP UI (server always rejects) |
| DTR vs dedicated | Agent recommends; founder picks; isolation validator applies |
| 6.3 stub copy | CMS only; no fake measurement UI |

---

## 13. References

- Scope: [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md)  
- Upstream: [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
- Playbook source: Final ICP Architecture and Experimentation Playbook
