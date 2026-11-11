# Ideation (Phase 2) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Ideation-Scope-Build-Plan.md](./Ideation-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Founder Fit foundation:** [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md)  
**Status:** MVP implemented — see build plan for remaining polish/E2E

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit, don’t re-ask | Ideation reads locked Phase 1 artifacts + workspace facts; never re-collect Profile/Mindset/Capability |
| Same UX spine | Reuse `SectionFlow` patterns: explainer → form/tasks → diagnosis/report |
| Pure scoring | Triage + framework recommendation are pure TS (no I/O); golden unit tests |
| Hide calibration | Weights/cutoffs live in `lib/ideation/scoring/*`; UI shows ranks/bands/outcomes only |
| Persist everything | Drafts + locked artifacts + research job outputs in Postgres (`gentic_startup_studio`) |
| Agent-readable memory | Project ideation facts into `FounderWorkspaceFact` namespaces (`ideation.*`, `gate.*`) |
| Tenant isolation | All rows/APIs keyed by `tenantId` + `userId` |
| CMS copy | `src/cms/ideation.ts` owns founder-visible strings + DOM id maps |
| Model-agnostic research | Stage 3 talks to a **ResearchProvider** interface (plan → run → report → extract). Default implementation is Gemini Deep Research; stubs/other vendors plug in without UI changes |

---

## 2. System context

```
Phase 1 lock (FMF route)
  → FounderStageProgress.ideation = active
  → workspace facts: fmf.*, gate.*, phase1.*
        │
        ▼
 /ideation  →  IdeationSectionFlow (5 sections)
        │
        ├── artifacts: boundary → framework → backlog → triage → phase2_master
        ├── research jobs (optional) → backlog items
        └── unlock Validation when phase2_master locked
```

### 2.1 Unlock gate

```ts
canEnterIdeation =
  phase1Artifact.status === 'locked' &&
  phase1.master.unlockIdeation === true; // gate !== 'red'
```

Server pages and APIs must re-check this; client nav alone is insufficient.

### 2.2 Progress model

Reuse `FounderStageProgress`:

| Field | Ideation usage |
| --- | --- |
| `stageId` | `ideation` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `boundary` \| `framework` \| `discovery` \| `triage` \| `hypotheses` |
| `currentScreen` | `explainer` \| `form` \| `tasks` \| `diagnosis` \| `report` \| page cursors |

Sub-page cursors (probes, matrix index) may piggyback on `currentScreen` string enums or a JSON column if needed — prefer explicit screen enums matching Founder Fit until complexity forces a `cursorJson` field.

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/ideation.ts
  components/ideation/
    IdeationSectionFlow.tsx          # orchestrator (mirror SectionFlow)
    BoundaryConfirmForm.tsx
    BoundaryReport.tsx
    FrameworkLibrary.tsx
    FrameworkSelectForm.tsx
    DiscoveryProbesForm.tsx
    FieldTasksForm.tsx
    ResearchAgentTaskConfig.tsx
    ProblemBacklogReport.tsx
    TriageRankChart.tsx
    TriageTable.tsx
    ShortlistSelect.tsx
    HypothesisMatrixForm.tsx
    Phase2GatewayReport.tsx
  lib/ideation/
    artifacts/
      boundary-schema.ts
      framework-schema.ts
      backlog-schema.ts
      triage-schema.ts
      phase2-master-schema.ts
      keys.ts                      # artifactKey constants
    scoring/
      framework-recommend.ts
      triage.ts
      acv-floor.ts
    phase1-ingest.ts               # map Phase1Master → boundary draft
    project.ts                     # fact projection
    research/
      types.ts                     # ResearchProvider interface + job DTOs
      prompt-builder.ts            # task configs → provider-agnostic research brief
      extract-backlog.ts           # report text → zod problemIdea[] (any LLM)
      resolve-provider.ts          # factory from env/config
      providers/stub.ts
      providers/gemini-deep-research.ts  # default live provider
      run-suite.ts
  app/api/ideation/
    state/route.ts
    steps/boundary/route.ts
    steps/framework/route.ts
    steps/discovery/route.ts
    steps/triage/route.ts
    steps/hypotheses/route.ts
    research/run/route.ts
    research/[jobId]/route.ts
```

Reuse shared dashboard primitives: `SectionExplainer`, `StageStepFooter`, `DiagnosisLayout`, `ScoreBars`, `KeyValueList`, `Callout`, form `Labeled*`.

---

## 4. Artifact contracts

All artifacts stored via existing `FounderStageArtifact` (or equivalent) with `tenantId`, `userId`, `artifactKey`, `status: draft|locked`, `payload`, `version`.

### 4.1 Keys

```ts
export const IDEATION_ARTIFACT_KEYS = {
  boundary: 'ideation_boundary_spec',
  framework: 'ideation_framework_selection',
  backlog: 'ideation_raw_problem_backlog',
  triage: 'ideation_problem_triage',
  phase2Master: 'phase_2_master_memory',
} as const;
```

### 4.2 Boundary (`Ideation_Boundary_Spec`)

```ts
opportunityGridSpecSchema = z.object({
  targetVertical: z.string().min(1),
  targetBuyerClass: z.string().min(1),
  acvFloorUsd: z.number().int().positive(),
  allowedModels: z.array(z.string()).min(1),
  technicalStackWedge: z.array(z.string()).default([]),
  maxMvpBuildDays: z.number().int().positive(),
  disqualifiedCategories: z.array(z.string()),
  primaryValueVector: z.string().optional(),
  ventureArchetype: z.string().optional(),
  mitigationsAttached: z.boolean().default(false),
});

boundaryArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  ingestedPhase1Ref: z.string(),
  opportunityGridSpec: opportunityGridSpecSchema,
  searchBoundaryUnlocked: z.literal(true),
  founderConfirmedAt: z.string().datetime(),
});
```

**Ingest mapping** (`phase1-ingest.ts`):

| Grid field | Source |
| --- | --- |
| `targetVertical` | Stage 4 `broadIndustry` label / Phase1 `phase2.searchBoundary` industry segment |
| `targetBuyerClass` | Stage 4 `buyerClass` label |
| `acvFloorUsd` | `resolveAcvFloor(buyerClass, ventureArchetype)` |
| `allowedModels` | Phase1 `phase2.allowedBusinessModels` |
| `maxMvpBuildDays` | Phase1 `phase2.maxBuildDays` (fallback 45) |
| `disqualifiedCategories` | Phase1 `phase2.disqualifiedPaths` + category defaults (B2C, hardware, low-ACV ads) |
| `technicalStackWedge` | Stage 1 functional superpower + mirror techStack hints |
| `mitigationsAttached` | Phase1 `phase2.mitigationsAttached` |

### 4.3 Framework selection

```ts
ideationFrameworkIdSchema = z.enum([
  'unbundling_jtbd',
  'schlep_blindness',
  'tech_shift',
  'regulatory_shift',
  'value_chain_friction',
]);

frameworkArtifactSchema = z.object({
  selectedFramework: ideationFrameworkIdSchema,
  agentRecommendedFramework: ideationFrameworkIdSchema,
  secondaryRecommended: ideationFrameworkIdSchema.optional(),
  recommendationAccepted: z.boolean(),
  rationale: z.string().min(1),
  activatedExplainerRef: z.string(),
  activatedPromptEngine: z.string(),
});
```

CMS maps each id → title, thesis, mental model, benchmark, prompt engine id.

### 4.4 Raw problem backlog

```ts
problemSourceSchema = z.enum([
  'founder_field_audit',
  'founder_peer_interview',
  'founder_freeform', // capped manual add outside agent/field tracks
  'probe_answer',
  'g2_capterra',
  'reddit_forum',
  'regulatory_monitor',
  'custom_research',
  'agent_synthesis',
]);

problemIdeaSchema = z.object({
  id: z.string(), // ulid
  title: z.string().min(1),
  painSummary: z.string().min(1),
  sources: z.array(problemSourceSchema).min(1),
  sourceNotes: z.string().optional(),
  evidenceRefs: z.array(z.string()).default([]), // review urls, job ids
  tags: z.array(z.string()).default([]),
});

backlogArtifactSchema = z.object({
  ideas: z.array(problemIdeaSchema).min(1),
  scrapedReviewCount: z.number().int().nonnegative().default(0),
  fieldAuditCount: z.number().int().nonnegative().default(0),
  researchJobIds: z.array(z.string()).default([]),
});
```

### 4.5 Triage

```ts
triageVectorScoresSchema = z.object({
  painSeverity: z.number().min(1).max(10),
  frequency: z.number().min(1).max(10),
  wtpAcv: z.number().min(1).max(10),
  founderFit: z.number().min(1).max(10),
});

scoredIdeaSchema = z.object({
  ideaId: z.string(),
  title: z.string(),
  vectors: triageVectorScoresSchema,
  composite: z.number(), // 1–10
  status: z.enum(['shortlisted_eligible', 'disqualified']),
  disqualifyReason: z.string().optional(),
  insights: z.array(z.string()).default([]),
  acvEstimateUsd: z.number().optional(),
});

triageArtifactSchema = z.object({
  ranked: z.array(scoredIdeaSchema),
  shortlistedIdeaIds: z.array(z.string()).min(1).max(3),
  totalEvaluated: z.number().int(),
  disqualifiedCount: z.number().int(),
});
```

**Internal composite (never render equation in UI):**

\[
\text{Score} = 0.35 P + 0.25 F + 0.25 A + 0.15 Fit
\]

Disqualify heuristics (server): e.g. `wtpAcv` band too low vs boundary `acvFloorUsd`; frequency too low for continuous ops products. Exact cutoffs stay in `lib/ideation/scoring/triage.ts`.

### 4.6 Phase 2 master

```ts
hypothesisMatrixSchema = z.object({
  hypothesisId: z.string(), // HYP-…
  title: z.string(),
  targetIcp: z.string(),
  quantifiedPain: z.string(),
  statusQuo: z.string(),
  proposedMechanism: z.string(),
  uvp: z.string(),
  estimatedAcvUsd: z.number().positive(),
  /** Quantitative pass/fail threshold required before Validation interviews. */
  falsificationGate: z.string().min(1),
  pricingModelNotes: z.string().optional(),
  tamSanity: z
    .object({
      reachableCustomers: z.number().optional(),
      impliedArr: z.number().optional(),
      notes: z.string().optional(),
    })
    .optional(),
  phase3Ready: z.literal(true),
});

phase2MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  selectedFramework: ideationFrameworkIdSchema,
  validatedSearchBoundary: z.string(),
  finalProblemHypotheses: z.array(hypothesisMatrixSchema).min(1),
  phase3Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.string(),
    /** Default 3 for this phase; may be raised from Founder Fit gate/GTM signals. */
    interviewTargetCount: z.number().int().positive(),
    unlockedWorkspaceTools: z.array(z.string()),
  }),
});
```

**Interview target resolution:** baseline **3** interviews for Phase 2 → Validation handoff. Override upward when Phase 1 / Founder Fit results warrant more (e.g. yellow gate, GTM gaps) via a pure function `resolveInterviewTargetCount(phase1Master)` — CMS can define bump rules; founder does not free-edit the count in MVP.

---

## 5. Scoring & recommendation engines

### 5.1 Framework recommender (`framework-recommend.ts`)

**Inputs:** Phase 1 master + Stage 1–3 drafts (archetype primary, competency gaps, tech superpower, domain tenure signals).

**Rules (illustrative — implement as scored table, unit-tested):**

| Signal | Prefer |
| --- | --- |
| Strong domain + ops/spreadsheet pain | `unbundling_jtbd` |
| High tech build velocity + tech_driven archetype | `tech_shift` (primary or secondary) |
| Compliance / risk value vector | `regulatory_shift` |
| Multi-stakeholder / marketplace buyer | `value_chain_friction` |
| Heavy “messy ops / agency spend” language in mirror | `schlep_blindness` |

Output: `{ primary, secondary?, rationaleMarkdown }`. Rationale uses CMS templates with interpolated founder labels — no weight disclosure.

### 5.2 Triage scorer (`triage.ts`)

**Inputs:** backlog ideas + boundary + Phase 1 competency/archetype + optional LLM assist scores.

**MVP scoring path:**

1. Deterministic heuristics from text features (hours/week, $ leakage, daily/weekly, ACV keywords, domain keyword overlap).
2. Optional Gemini assist: propose 1–10 vector scores with evidence quotes; clamp + blend with heuristics.
3. Compute composite; attach insights strings; mark disqualified.

**UI rendering:** bars + table of vector **scores** (optional) without weight column; composite as single outcome; status chip.

### 5.3 ACV floor (`acv-floor.ts`)

Map buyer class → floor USD (e.g. enterprise 50k, mid_market 10k, smb 5k, prosumer block/disqualify B2C). Align with Phase 1 disqualified paths.

---

## 6. Research agent (model-agnostic)

Stage 3’s automated track is a **provider-swappable research pipeline**. Product UX and artifacts never depend on a specific vendor model. The **default live provider** is Gemini Deep Research via the Interactions API ([docs](https://aistudio.google.com/docs/deep-research?codelanguage=javascript)); stubs and alternate vendors implement the same interface.

### 6.1 Pipeline (vendor-neutral)

```
Founder task cards
  → prompt-builder (boundary + framework + tasks)
  → ResearchProvider.plan? (optional)
  → founder approve / refine / skip
  → ResearchProvider.run (async job)
  → ResearchReport { markdown, citations[], providerMeta }
  → extract-backlog (LLM-agnostic structured extract)
  → merge into Raw Problem Backlog draft
```

| Stage | Contract | Notes |
| --- | --- | --- |
| Brief | `ResearchBrief` | Plain text (+ optional multimodal refs); built from CMS + boundary |
| Plan (optional) | `ResearchPlan { text }` | Providers that cannot plan return `supportsPlanning: false` |
| Run | async job id | Always treated as long-running by LaunchOS APIs |
| Report | `ResearchReport` | Markdown/text + citation URLs + opaque `providerMeta` |
| Extract | `problemIdea[]` | Separate step; never assume the research agent returns JSON |

### 6.2 `ResearchProvider` interface

```ts
type ResearchBrief = {
  prompt: string;
  attachments?: Array<{ type: 'document' | 'image'; uri: string; mimeType: string }>;
};

type ResearchReport = {
  markdown: string;
  citations: Array<{ title?: string; url?: string; note?: string }>;
  providerMeta?: Record<string, unknown>; // e.g. external interaction id
};

type ResearchProviderCapabilities = {
  supportsPlanning: boolean;
  supportsStreamingThoughts: boolean;
  supportsFollowUp: boolean;
  typicalDurationHintSec: number;
};

interface ResearchProvider {
  readonly id: string; // 'stub' | 'gemini_deep_research' | …
  capabilities(): ResearchProviderCapabilities;

  startPlan?(input: { jobId: string; brief: ResearchBrief }): Promise<{ externalId: string }>;
  refinePlan?(input: {
    jobId: string;
    externalId: string;
    feedback: string;
  }): Promise<{ planText: string }>;
  approveAndRun?(input: {
    jobId: string;
    externalId: string;
    approvalMessage?: string;
  }): Promise<void>;

  /** One-shot run when planning is skipped or unsupported. */
  startRun(input: { jobId: string; brief: ResearchBrief }): Promise<{ externalId: string }>;

  getStatus(input: { externalId: string }): Promise<{
    status: 'in_progress' | 'completed' | 'failed';
    planText?: string;
    report?: ResearchReport;
    error?: string;
  }>;

  /** Optional thought/text stream for UI; providers may no-op. */
  openEventStream?(input: {
    externalId: string;
    lastEventId?: string;
  }): AsyncIterable<{ type: 'thought' | 'text' | 'done' | 'error'; text?: string; eventId?: string }>;
}
```

`resolve-provider.ts` selects implementation from config (see §6.6). UI/APIs only call this interface + `extract-backlog`.

### 6.3 Founder task config → brief (agnostic)

```ts
researchTaskSchema = z.object({
  id: z.string(),
  type: z.enum(['g2_capterra', 'reddit_forum', 'regulatory_monitor', 'custom']),
  enabled: z.boolean(),
  params: z.object({
    competitors: z.array(z.string()).optional(),
    communities: z.array(z.string()).optional(),
    keywords: z.array(z.string()).optional(),
    urls: z.array(z.string().url()).optional(),
    focus: z.string().optional(),
  }),
});

researchRunConfigSchema = z.object({
  /**
   * Default OFF. Founder enables via UI switch when provider.supportsPlanning.
   * Ignored (forced false) if provider.capabilities().supportsPlanning === false.
   */
  collaborativePlanning: z.boolean().default(false),
  /** Provider-specific depth hint mapped by adapter (e.g. standard vs max). */
  depth: z.enum(['standard', 'deep']).default('standard'),
  tasks: z.array(researchTaskSchema).min(1),
});
```

`prompt-builder.ts` emits a steered brief (boundary, pathway, tracks, required report sections, “do not invent numbers”). Adapters may wrap/annotate the brief for their API without changing the builder.

### 6.4 Job model (provider-agnostic)

```ts
IdeationResearchJob {
  id, tenantId, userId,
  status: queued | planning | awaiting_approval | running | extracting | succeeded | failed | cancelled,
  providerId: string,                    // ResearchProvider.id
  externalId?: string,                   // opaque vendor job/interaction id
  parentExternalId?: string,             // planning chain if any
  lastEventId?: string,                  // stream resume token if any
  taskSnapshot: ResearchRunConfig,
  researchBrief: string,
  planText?: string,
  reportText?: string,
  reportCitations?: unknown,
  providerMeta?: unknown,
  extractedIdeaIds: string[],
  error?: string,
  createdAt, updatedAt
}
```

**Ship Prisma `IdeationResearchJob` with the live `gemini_deep_research` adapter** so long-running jobs survive request boundaries. Stub may use the same table (instant completes) for parity. Follow the repo migration skill when adding it.

### 6.5 Report → backlog extraction (agnostic)

Always a **second step** after `ResearchReport`:

1. Persist report markdown + citations on the job.  
2. Call a configurable extract model (`LAUNCHOS_IDEATION_EXTRACT_MODEL` / shared Gemini client by default) with a zod-validated JSON schema → `problemIdea[]`.  
3. Merge via `run-suite.ts` (dedupe by normalized title).

Do not require the research provider to return structured JSON.

### 6.6 Default configuration

| Setting | Default | Override |
| --- | --- | --- |
| Provider | `gemini_deep_research` when API credentials exist; else `stub` | `LAUNCHOS_IDEATION_RESEARCH_PROVIDER` |
| Depth `standard` | Gemini agent `deep-research-preview-04-2026` | `LAUNCHOS_IDEATION_DEEP_RESEARCH_AGENT` |
| Depth `deep` | Gemini agent `deep-research-max-preview-04-2026` | `LAUNCHOS_IDEATION_DEEP_RESEARCH_MAX_AGENT` |
| Collaborative planning | **`false`** (one-shot run) | UI switch to enable when provider supports planning |
| Visualization | off | Provider adapter option |
| Extract model | Existing LaunchOS Gemini extract default | `LAUNCHOS_IDEATION_EXTRACT_MODEL` |

### 6.7 Default provider adapter — `gemini_deep_research`

Implements `ResearchProvider` using Google’s **Interactions API** (not `generateContent`). Reference: [Deep Research JS docs](https://aistudio.google.com/docs/deep-research?codelanguage=javascript).

| Provider capability | Gemini Deep Research mapping |
| --- | --- |
| Async run | `interactions.create({ background: true, agent })` |
| Planning | `agent_config.collaborative_planning` + `previous_interaction_id` refine/approve |
| Status | `interactions.get(id)` → `completed` \| `failed` \| `in_progress` |
| Thoughts stream | `stream: true` + `thinking_summaries: 'auto'`; reconnect with `last_event_id` |
| Tools | Defaults: Google Search, URL Context, Code Execution (adapter may restrict) |
| Structured report ideas | **Not available** from agent → always use §6.5 extract |
| Custom FC tools | Unsupported; MCP out of MVP |
| Max runtime | ~60 minutes (typical much less) |

Illustrative create call (adapter-internal only):

```ts
await client.interactions.create({
  agent: resolveAgentId(depth), // preview-04-2026 | max-preview-04-2026
  input: brief.prompt,
  background: true,
  agent_config: {
    type: 'deep-research',
    thinking_summaries: 'auto',
    collaborative_planning: wantsPlan,
    visualization: 'off',
  },
});
```

Cost note (preview estimates, subject to change): ~$1–3 standard / ~$3–7 max per task — enforce 1 concurrent job per user.

### 6.8 Other providers

| `providerId` | Role |
| --- | --- |
| `stub` | Deterministic fixtures for CI / no credentials |
| `gemini_deep_research` | **Default** live adapter (§6.7) |
| *(future)* | e.g. OpenAI deep research, Anthropic research, internal crawl service — same interface |

### 6.9 UX / safety (product-level, any provider)

- Banner: research may take several minutes.  
- Collaborative planning switch **off by default**; when on and supported, show plan before spend.  
- Show citations before backlog lock.  
- Keep boundary disqualifiers in the brief.  
- Only attach founder-owned / trusted documents.  
- Cap concurrency; never block the Next.js request thread on full research duration.  
- Freeform backlog adds allowed (source `founder_freeform`), capped (e.g. +5).

---

## 7. API design

All routes: `dynamic = 'force-dynamic'`, `runtime = 'nodejs'`, session via `getSessionUser`, prerequisite `requireIdeationWritable()`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/ideation/state` | Progress + latest artifacts + Phase 1 ingest preview + probes |
| PUT | `/api/ideation/steps/boundary` | Save draft / confirm screen |
| POST | `/api/ideation/steps/boundary` | Lock boundary artifact; project facts |
| PUT/POST | `/api/ideation/steps/framework` | Draft / lock selection |
| PUT | `/api/ideation/steps/discovery` | Save probes, field tasks, task configs, backlog draft |
| POST | `/api/ideation/research/run` | Start suite via resolved `ResearchProvider`; return `jobId` |
| POST | `/api/ideation/research/[jobId]/plan` | Refine plan feedback (no-op if provider lacks planning) |
| POST | `/api/ideation/research/[jobId]/approve` | Approve plan and execute (or start run if planning skipped) |
| GET | `/api/ideation/research/[jobId]` | Poll status / report (provider-agnostic DTO) |
| POST | `/api/ideation/steps/discovery/lock` | Lock backlog report |
| PUT/POST | `/api/ideation/steps/triage` | Score (server) + shortlist lock |
| PUT/POST | `/api/ideation/steps/hypotheses` | Matrices draft / lock Phase 2 master + unlock Validation |

**Lock Phase 2 side effects:**

1. Validate all prerequisite artifacts locked.
2. Write `phase_2_master_memory` locked.
3. Set `FounderStageProgress` ideation=`complete`, validation=`active` (if model exists) or unlock `validation` stage id used by nav.
4. Append workspace event `phase2_locked`.
5. Project facts: `ideation.framework`, `ideation.hypotheses`, `gate.phase3.*`.

---

## 8. UI orchestration

### 8.1 `IdeationSectionFlow`

Mirror Founder Fit `SectionFlow`:

- Sections: `boundary | framework | discovery | triage | hypotheses`
- Screens per section as needed; scroll-to-top on navigation
- Clickable stage pills when `canVisitSection`
- Continue not disabled solely because prior section locked
- Quiet draft saves on Back (`trackSaving: false`)

### 8.2 Section screen map

| Section | Screens |
| --- | --- |
| boundary | explainer → form (confirm grid) → report |
| framework | explainer (library) → form (select) → diagnosis (confirmation) |
| discovery | explainer → form (probes) → tasks (field + agent config) → report (backlog) |
| triage | explainer → diagnosis (scores) → form (shortlist) |
| hypotheses | explainer → form (matrices, paged per candidate) → report (gateway) → Lock |

### 8.3 CMS shape (sketch)

```ts
export const ideationStepper = {
  title: 'Ideation & Problem Discovery',
  sections: [
    { id: 'boundary', label: 'Search Boundary' },
    { id: 'framework', label: 'Frameworks' },
    { id: 'discovery', label: 'Discovery' },
    { id: 'triage', label: 'Triage' },
    { id: 'hypotheses', label: 'Hypotheses' },
  ],
};

export const ideationFrameworks = [ /* five pathways with explainer fields */ ];
export const ideationIds = { section: (id) => ({ … }) };
```

---

## 9. Workspace memory projection

| Namespace / key | When written | Consumers |
| --- | --- | --- |
| `ideation.boundary.*` | Boundary lock | Discovery defaults, triage ACV filters |
| `ideation.framework` | Framework lock | Prompt engine, probe generation |
| `ideation.backlog.count` | Backlog lock | Triage |
| `ideation.shortlist` | Triage lock | Hypothesis forms |
| `ideation.hypotheses` | Phase 2 lock | Validation Mom Test scripts |
| `gate.phase3.interview_target` | Phase 2 lock | Validation stage |
| `gate.phase3.tools` | Phase 2 lock | Tool unlock UI |

Context pack for Validation: Phase 1 master summary + Phase 2 hypotheses only (not full research report corpus).

---

## 10. Data / migrations

Reuse existing Founder Fit tables where possible:

- `FounderStageProgress`
- `FounderStageArtifact`
- `FounderWorkspaceFact` / `FounderWorkspaceEvent`

**Likely new (when live research ships):**

- `IdeationResearchJob` — `tenantId`, `userId`, status, params JSON, result JSON, timestamps

Follow repo Prisma migration skill (`apps/startup-studio` / shared `packages/database`) when adding tables; keep `tenantId` + `userId` on all rows.

---

## 11. Security & privacy

| Concern | Control |
| --- | --- |
| Scoring IP | Weights/cutoffs server-only; strip from API responses unless needed — prefer sending precomputed `composite` + optional vector scores without weight metadata |
| Research providers | Store only report text + citations + opaque provider meta; never persist API keys in jobs |
| Provider prompts | Bound research briefs to locked search boundary; only attach founder-owned / trusted docs |
| PII in field notes | Treat peer notes as founder-owned workspace data; no cross-tenant indexing |
| AuthZ | Every ideation API checks session + ideation unlock |

---

## 12. Testing strategy

| Layer | Coverage |
| --- | --- |
| Unit | `framework-recommend`, `triage`, `acv-floor`, `phase1-ingest`, zod schemas |
| Component | `IdeationSectionFlow` happy path boundary → framework (mocked fetch) |
| API | Lock routes require prerequisites; red Phase 1 rejected |
| Stub research | Deterministic `ResearchProvider` + backlog merge / dedupe |
| Provider contract | Fake provider exercises plan → run → extract without vendor SDK |
| E2E (later) | Demo login → Phase 1 lock → Ideation complete → `/validation` unlocked |

---

## 13. Feature flags / env

| Var | Purpose |
| --- | --- |
| `LAUNCHOS_IDEATION_RESEARCH_PROVIDER` | `stub` \| `gemini_deep_research` (default: deep research when credentials exist, else stub) |
| `LAUNCHOS_IDEATION_DEEP_RESEARCH_AGENT` | Override standard-depth agent id (default `deep-research-preview-04-2026`) |
| `LAUNCHOS_IDEATION_DEEP_RESEARCH_MAX_AGENT` | Override deep-depth agent id (default `deep-research-max-preview-04-2026`) |
| `LAUNCHOS_IDEATION_EXTRACT_MODEL` | Model for report → `problemIdea[]` extract (default: shared LaunchOS Gemini extract) |
| Gemini API keys | Existing `GOOGLE_AI_API_KEY` / aliases for default provider + extract |
| `NEXT_PUBLIC_APP_TENANT_ID` | Unchanged |

---

## 14. Implementation sequence (engineering)

1. CMS + empty `IdeationSectionFlow` behind unlock  
2. Boundary ingest + lock  
3. Framework library + recommender + lock  
4. Discovery forms + `ResearchProvider` interface + **stub** provider + backlog report  
5. Triage scorer + shortlist  
6. Hypothesis matrices + Phase 2 master + Validation unlock  
7. Default live adapter `gemini_deep_research` (Interactions API) **+ Prisma `IdeationResearchJob` table** + extract pass  

---

## 15. Decisions resolved (was open questions)

| # | Decision |
| --- | --- |
| 1 | Shortlist size **min 1, max 3** |
| 2 | Freeform backlog ideas **allowed**, capped (e.g. **+5**), source `founder_freeform` |
| 3 | Phase 1 edits **blocked** once Ideation started; later “reset Ideation” flow if needed |
| 4 | Interview target **default 3**; raise from Founder Fit / Phase 1 signals via `resolveInterviewTargetCount` |
| 5 | Prisma **`IdeationResearchJob` table ships with** the live `gemini_deep_research` adapter |
| 6 | Collaborative planning **default off**; UI switch to enable when provider supports it |

---

## 16. Traceability to product stages

| Product stage | Artifact | Primary modules |
| --- | --- | --- |
| Stage 1 Search Boundary | `ideation_boundary_spec` | `phase1-ingest`, Boundary\* UI, boundary API |
| Stage 2 Framework Selection | `ideation_framework_selection` | `framework-recommend`, Framework\* UI |
| Stage 3 Discovery | `ideation_raw_problem_backlog` | Discovery\* UI, research/\* |
| Stage 4 Triage | `ideation_problem_triage` | `scoring/triage`, Triage\* UI |
| Stage 5 Hypotheses / Gateway | `phase_2_master_memory` | Hypothesis\* UI, lock + Validation unlock |
