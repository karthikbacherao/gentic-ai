# Pretotyping / Customer Validation (Phase 6) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream:** [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
**Status:** MVP implemented for **6.1 + 6.2 + 6.3 Painted Door** (Studio `/api/experiments-landing` dry-run + `mvp-app-template` + measure charts)  
**Studio API design:** [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md)  
**Last status update:** 2026-11-16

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
| Copy before build (6.3) | Approve landing copy artifact before agent/publish |
| Thin Studio landing API | `apps/gentic-studio` **`/api/experiments-landing`**; scaffold from **`packages/mvp-app-template`**; **not** full Studio product pipeline |
| Path/UTM isolation | One published app; 1 Final ICP = 1 path + UTM arm |
| Ingest token | Per-deploy bearer token on LaunchOS event ingest |
| Hard sample gate | Unique visitors ≥ playbook N; audited `sampleGateBypass` for testing |
| Encrypted waitlist email | Reversible at-rest encryption + blind index |
| Measurement-first pages | Required analytics events + CR_High; no click-only vanity |
| Charts + tables for results | Funnel + arm comparison charts; sortable results + follow-up tables (not raw event logs) |
| IDE stays locked | `LOCK_IDE_TAB` projected true through Phase 6 lock |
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
 /pretotyping  →  PretotypingSectionFlow (3 sections)
        │
        ├── stage_6_1_final_icp_hypothesis
        ├── stage_6_2_landing_experiment_playbook
        ├── stage_6_3_landing_copy
        ├── stage_6_3_landing_deploy
        ├── phase_6_pretotyping_master
        └── unlock mvp when master locked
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

**Process sub-steps (6.1, on artifact draft):**  
`matrix` → `refine` → `scoring` → `final_select` → `hypotheses`

**Process sub-steps (6.3, on artifact draft):**  
`copy` → `build_publish` → `measure`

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
  processStep: z.enum(['matrix', 'refine', 'scoring', 'final_select', 'hypotheses']), // legacy `audit` → `refine`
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
  → process (sub-stepper: matrix | refine | scoring | final_select | hypotheses)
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

### 6.3 Painted Door screens

```
explainer (smoke test + anti-vanity)
  → process: copy → build_publish → measure
  → report (charts + tables; Edit when unlocked)
```

**Measure / report UX (required):**

| Block | Component | Data |
| --- | --- | --- |
| Funnel | MUI X bar/funnel chart (per selected arm; arm tabs or select) | Stage counts: page_view → cta_click → email_submit → survey_start → survey_complete |
| Comparison | Grouped `BarChart` | Signup % + CR_High per arm; reference lines at Pass (≥12% / ≥7%) and Fail (&lt;6%) |
| Sample | Linear progress + chip | `visitors / playbookN`; `sampleGateBypass` chip when set |
| Results | Sortable table | expId, path, utm, visitors, ctaRate, signupRate, crHigh, sampleMet, verdict |
| Follow-ups | Editable table | decrypted email (founder only), contactedAt, notes; running count toward ≥3 |
| Outcome | Compact summary table + comparison chart | Locked `funnelSummary` + Pass/Iterate/Fail |

Empty state: CMS copy when no events yet (“Share your landing URL…”). Do **not** show raw event JSON to founders.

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
| Stage 6.3 copy approve | `pretotyping.copy.approved_exp_ids` |
| Stage 6.3 deploy | `pretotyping.deploy.app_urls`, `pretotyping.deploy.agent_run_ids` |
| Phase 6 lock | `gate.phase7.unlocked`, keep `gate.lock_ide_tab` |

---

## 9. Sync unlock

Extend Hypothesis sync pattern:

- Phase 5 locked → pretotyping `active` (if not complete)  
- Phase 6 master locked → pretotyping `complete`, mvp `active`  
- Locking 6.1 / 6.2 / 6.3 copy alone does **not** unlock MVP  

Demo wipe: `wipe-demo-pretotyping.ts` clears 6.1–6.3 keys + facts; resets to `icp_refinement` / explainer; keeps Phase 5 locked; re-locks MVP.

---

## 10. Testing plan

| Suite | Covers |
| --- | --- |
| Unit schemas | Format A/B, hypotheses, playbook parse + lock validators |
| Unit refine | K gate, isolation reject, psychographic token reject |
| Component | Format A table scroll; final select min/max; experiment report tables |
| Scripted path | Phase 5 locked → 6.1 refine→select→lock → 6.2 lock → 6.3 copy approve → deploy mock → measure → Phase 6 lock → MVP active |

---

## 11. Security & tenancy

- All reads/writes scoped `tenantId` + `userId`  
- Artifacts via encrypted store helpers  
- No public landing deploy endpoints in 6.1/6.2  
- 6.3 public landings collect visitor PII (email) — store via encrypted waitlist/event tables; founder-scoped ingest APIs only  

---

## 12. Open implementation choices (defaults)

| Topic | Default for MVP |
| --- | --- |
| Format A column density | Show teaser columns in grid; full 18 in row editor |
| Aulet scoring | Agent proposes; founder can override score 1–5 |
| Traffic exception for K&gt;3 | Not offered in MVP UI (server always rejects) |
| DTR vs dedicated | Agent recommends; founder picks; isolation validator applies |
| 6.3 publish path | Studio **`/api/experiments-landing`** (in-phase; no LaunchOS-direct primary path) |
| Landing template | Monorepo **`packages/mvp-app-template`** (not full `gentic-starter`) |
| Isolation | Path + UTM arms on one deploy |
| Analytics | First-party event POST to LaunchOS with **ingest token**; PostHog optional later |
| Sample gate | Hard N; `sampleGateBypass` for demo/QA (audited) |
| Waitlist email | Reversible encrypted + `emailHash` blind index ([At-Rest Encryption](./At-Rest-Encryption-Technical-Design.md)) |
| Qualitative | ≥ 3 follow-ups before Phase 6 lock (unless bypass) |

---

## 13. Module 6.3 — technical design

### 13.1 Architecture (preferred)

```
LaunchOS (/pretotyping · Painted Door)
  │  1) generate/refine/approve copy  → stage_6_3_landing_copy
  │  2) mint ingest token + POST Studio /api/experiments-landing
  ▼
Gentic Studio (thin API — NOT full product pipeline)
  │  scaffold from packages/mvp-app-template
  │  launchCloudAgent(prompt = copy + path/UTM arms + SEO/AEO + event contract)
  │  Vercel publish
  ▼
Published experiment app (appUrl) — path/UTM per Final ICP
  │  Authorization: Bearer <ingestToken>
  │  fires page_view / cta_click / email_submit / survey_*
  ▼
LaunchOS event ingest → encrypted email store → funnel UI
  → hard N gate (+ optional test bypass) → ≥3 follow-ups → Phase 6 lock → MVP unlock
```

**Why not full Studio pipeline:** painted doors need hours-to-a-day latency, fixed measurement contract, and no agent-native product surface. Full Studio intake→PRD→architecture→DB is the wrong abstraction.

**Why Studio API:** Studio already owns Cloud Agent launch, GitHub scaffold, Vercel publish, and status polling. Spec + API: [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md).

### 13.2 Artifact sketches

```ts
landingCopyArtifact = {
  processStep: 'copy' | 'build_publish' | 'measure',
  pages: Array<{
    expId: string;
    icpId: string;
    hypId: string;
    hero: string;
    subhead: string;
    proofBullets: string[];
    ctaLabel: string;
    waitlistFraming: string; // Beta Waitlist / Concierge
    surveyQuestions: [string, string, string];
    faqAeo: Array<{ q: string; a: string }>;
    seo: { title: string; description: string; ogImageHint?: string };
    approved: boolean;
  }>;
};

landingDeployArtifact = {
  studioExperimentLandingId: string;
  appUrl: string;
  vercelProjectId?: string;
  isolation: 'path_utm';
  arms: Array<{
    expId: string;
    icpId: string;
    path: string;       // e.g. /e/ICP-01A.1
    utmCampaign: string;
  }>;
  agentId?: string;
  runId?: string;
  status: 'queued' | 'building' | 'ready' | 'error';
  eventIngestUrl: string;
  ingestTokenId: string; // LaunchOS stores hashed token; plaintext issued once to landing env
};

phase6Master = {
  status: 'COMPLETED & LOCKED',
  copyRef: 'stage_6_3_landing_copy',
  deployRef: 'stage_6_3_landing_deploy',
  funnelSummary: Array<{
    expId: string;
    visitors: number;
    signupRate: number;
    crHigh: number;
    sampleMet: boolean;
    sampleGateBypass?: boolean;
    verdict: 'pass' | 'iterate' | 'fail';
  }>,
  qualitativeFollowUps: { count: number; minRequired: 3 },
  phase7Gateway: { status: 'UNLOCKED'; nextPhase: 'mvp' },
  lockIdeTabRemainsActive: true,
};
```

### 13.3 Event contract (required)

| Event | When | Required props |
| --- | --- | --- |
| `page_view` | Landing load | `expId`, `icpId`, `hypId`, UTMs, `anonId` |
| `cta_click` | Primary CTA | + `ctaLabel` |
| `email_submit` | Waitlist submit | + email (LaunchOS encrypts at rest; blind index for lookup) |
| `survey_start` | Survey opened | |
| `survey_complete` | All 3 questions done | + answers payload |

Auth: `Authorization: Bearer <ingestToken>` (per deploy). Reject missing/invalid tokens.

CR_High = `survey_complete` unique visitors / `page_view` unique visitors (per `expId`).

**Sample gate:** if `uniqueVisitors < playbook.N` and `sampleGateBypass !== true`, reject Pass/Iterate/Fail lock and Phase 6 master. Bypass is demo/QA only and must be persisted on the artifact for audit.

**Email storage:** plaintext only in transit to ingest; persist with LaunchOS at-rest `encryptString` + `emailHash` blind index (see At-Rest Encryption design). Decrypt for founder 48h follow-up UI only.

### 13.4 SEO / GEO / AEO checklist (agent must ship)

- Unique `<title>` + meta description per EXP from approved copy  
- Open Graph tags; canonical URL  
- `robots.txt` + basic `sitemap.xml`  
- Locale/GEO: `lang` + optional hreflang when Format B geo is single-jurisdiction  
- AEO: FAQ section with clear Q/A from approved `faqAeo` (plain language)  
- Explicit Beta Waitlist / Concierge disclosure (anti-vaporware)

### 13.5 LaunchOS APIs (add)

| Method | Path | Purpose |
| --- | --- | --- |
| GET/PUT/POST | `/api/pretotyping/steps/painted-door/copy` | Generate / save / approve copy |
| POST | `/api/pretotyping/steps/painted-door/build` | Proxy to Studio Experiment Landing API |
| GET | `/api/pretotyping/steps/painted-door/deploy-status` | Poll deploy readiness |
| POST | `/api/pretotyping/events` | Public/signed ingest from published landings |
| GET | `/api/pretotyping/steps/painted-door/funnel` | Aggregates shaped for charts + tables |
| POST | `/api/pretotyping/steps/painted-door/lock` | Phase 6 master + MVP unlock |

#### Funnel aggregate response (chart/table-ready)

```ts
type PaintedDoorFunnelResponse = {
  arms: Array<{
    expId: string;
    icpId: string;
    path: string;
    utmCampaign: string;
    stages: Array<{
      event: 'page_view' | 'cta_click' | 'email_submit' | 'survey_start' | 'survey_complete';
      uniqueCount: number;
    }>; // ordered for funnel chart
    visitors: number;
    ctaRate: number;
    signupRate: number;
    crHigh: number;
    playbookN: number;
    sampleMet: boolean;
    sampleGateBypass?: boolean;
    verdict: 'pass' | 'iterate' | 'fail' | 'pending';
    thresholds: { passSignup: number; passCrHigh: number; failBelow: number };
  }>;
  qualitative: { count: number; minRequired: 3 };
};
```

UI maps `stages` → funnel chart series; maps arm rows → comparison bars + results table. Thresholds drive chart reference lines and verdict chips.

### 13.6 Studio Experiment Landing API (`apps/gentic-studio`)

Canonical design + OpenAPI-style request/response: [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md).

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/experiments-landing` | Create landing project from `packages/mvp-app-template` + brief |
| POST | `/api/experiments-landing/:id/build` | Launch Cloud Agent with prompt pack |
| POST | `/api/experiments-landing/:id/publish` | Vercel publish |
| GET | `/api/experiments-landing/:id` | Status + `appUrl` |

Auth: service token from LaunchOS → Studio (tenant-scoped). Do **not** require Studio intake questionnaire for this path. Scaffold template: **`packages/mvp-app-template`** (not `gentic-starter`).

### 13.7 Agent prompt pack (high level)

Agent receives: approved copy JSON, path/UTM arm plan, event ingest URL + ingest token env wiring, SEO/AEO checklist, “do not invent product features beyond waitlist/concierge.” Quality gate: `npm run build` green before publish (without full platform migrate/seed unless template needs it).

---

## 14. References

- Scope: [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md)  
- Upstream: [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
- Studio Experiment Landing API: [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md)  
- At-rest encryption: [At-Rest-Encryption-Technical-Design.md](./At-Rest-Encryption-Technical-Design.md)  
- Studio pattern: `apps/gentic-studio` (`launchCloudAgent`, Vercel publish)  
- Template: `packages/mvp-app-template`  
- Playbook source: Final ICP Architecture and Experimentation Playbook
