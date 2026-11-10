# LaunchOS Dashboard MVP — Technical Design

**App:** `apps/startup-studio`  
**Scope docs:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) · [Founder-Fit-Assessment-Scope-Build-Plan.md](./Founder-Fit-Assessment-Scope-Build-Plan.md)  
**MVP focus:** Auth shell + Founder Fit Assessment (Tab 0, Steps 1–4). Later tabs: locked placeholders only.

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| First-time founder UX | Single column: explainer → Next → questionnaire; simple sequential stepper; no jargon without definition |
| Responsive | Desktop + mobile web; temporary drawer nav below `md`; touch-friendly targets |
| Forms a11y / testability | Stable CMS ids, visible labels, `name`, error association; Testing Library by role/label |
| Tenant isolation | Every row and API call keyed by `tenantId` + `userId` |
| Persist everything | Drafts, locked artifacts, and agent-derived facts all land in Postgres — never LLM-only memory |
| Agent-readable memory | Typed fact projections + context packs; agents do not re-scan full history blobs by default |
| Artifact gates | Mutations require prerequisite locked artifacts |
| Pure scoring | Scorers are pure TS (no I/O); unit-test with golden fixtures |
| CMS copy | All founder-visible strings (explainer + questions) in `src/cms/*` |
| Starter/studio reuse | Auth ≈ gentic-starter (tenant + schema-scoped); shell ≈ gentic-studio `StudioShell` |
| Storage | Supabase Storage for founder uploads (Askable/knowledge-source blob pattern) |
| Doc extract | Gemini Files quick-extract (Askable ingest pattern) → structured zod profile |
| Schema isolation | Prisma models in `gentic_startup_studio` only |
| Scale by projection | Hot path reads indexed facts / latest artifacts; cold path is version history |

---

## 2. Shared foundation (all stages)

### 2.0 Sequential section UI (explainer → questionnaire)

Default stage body: **single column**. A simple stepper lists all sections in order. Each section has two screens:

```
components/dashboard/SectionFlow.tsx
  screen: 'explainer' | 'form' | 'diagnosis'
  ├── SectionExplainer   // CMS teaching + visual → [Next]
  ├── SectionForm        // questionnaire / upload → score/save → [Continue to diagnosis]
  └── DiagnosisLayout    // live visual + structured panels → [Continue / Lock]
```

| Concern | Design |
| --- | --- |
| Layout | One column; readable `maxWidth` on desktop; full-bleed usable width on mobile |
| Stepper | All sections sequential; current highlighted; no skip-ahead; compact “N of M” under `md` |
| Shell | `md+` permanent side nav; `&lt; md` `Drawer` variant temporary + AppBar menu button |
| Explainer CTA | Primary **Next** only (optional Back to previous section); stable id |
| Form CTA | Back · Save draft · Continue (to diagnosis) — stable ids |
| Diagnosis CTA | Back (to form) · Continue / Lock Phase 1 — acknowledge required where specified |
| State | Persist `{ sectionId, screen: 'explainer' \| 'form' \| 'diagnosis' }` with drafts |
| Touch | Min ~44px tap targets; avoid hover-only affordances |
| Accessibility | Form controls fully labeled on the form screen (not reliant on explainer) |

#### Form id / label convention (mirror landing `launchOsIds`)

```ts
// cms/dashboard.ts + cms/founder-fit.ts (illustrative)
export const dashboardIds = {
  shell: { root, nav, navToggle, appBar, userMenu, logout },
  login: { page, form, tenant, email, password, submit, error },
  stepper: { root, step: (id: string) => `…-step-${id}` },
} as const;

export const founderFitIds = {
  section: (id: string) => ({
    root: `launchos-ff-${id}`,
    explainer: `launchos-ff-${id}-explainer`,
    next: `launchos-ff-${id}-next`,
    form: `launchos-ff-${id}-form`,
    error: `launchos-ff-${id}-error`,
    field: (fieldId: string) => `launchos-ff-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-ff-${id}-${fieldId}-label`,
    option: (fieldId: string, option: string) => `…`,
  }),
  // upload, mirror, lock, etc.
} as const;
```

| Control type | Required attributes |
| --- | --- |
| Text / number / URL | `id`, `name`, associated `<label htmlFor>`, optional `aria-describedby` for help/error |
| Radio / checkbox group | `fieldset`+`legend` (or group label); each option `id` + label |
| Select / slider | Labeled; `id`/`name`; value announced |
| File upload | Label + `id` on input (visually hidden ok if dropzone `aria-labelledby`) |
| Buttons | Discernible text (not icon-only without `aria-label`); stable `id` |
| Alerts / errors | `role="alert"` or live region; stable `id`; field `aria-invalid` |

CMS shape (per section):

```ts
explainer: {
  title, whyItMatters, methodName, methodBlurb,
  example, pitfalls: string[], successMetric?
}
questions: { id, label, help, options? }[]  // question.id feeds DOM ids
```

Reuse `SectionFlow` + id maps for later Ideation → MVP tabs.

#### 2.0.1 Explainer visuals

Teaching diagrams for Stage 1 (Founder Fit) explainers. Prefer **inline SVG/CSS React components** driven by CMS props over raster images (crisp on mobile, themeable, no extra asset pipeline).

| `visual.type` | Component | Used in |
| --- | --- | --- |
| `matrix_2x2` | `ExplainerMatrix2x2` | Profile (Rich vs King); FMF (Market × Fit) |
| `radar_5` | `ExplainerRadar` | Mindset (static on explainer; `values[]` optional for summary) |
| `ikigai` | `ExplainerIkigai` | Capability |
| `flow_horizontal` | `ExplainerFlow` | FMF optional secondary (Stage1→…→NFX composite) |
| `none` | — | Fallback text-only |

CMS shape:

```ts
explainer: {
  title, whyItMatters, methodName, methodBlurb,
  example, pitfalls: string[], successMetric?,
  visual?: {
    type: 'matrix_2x2' | 'radar_5' | 'ikigai' | 'flow_horizontal' | 'none';
    id: string;              // DOM id for the figure
    ariaLabel: string;       // accessible name
    caption?: string;        // visible caption under diagram
    // type-specific:
    quadrants?: { id, title, blurb }[];      // matrix_2x2
    axes?: { id, label }[];                  // radar_5
    nodes?: { id, label }[];                 // flow_horizontal
    highlightQuadrantId?: string;            // post-score only
    values?: number[];                       // radar fill 0–1, summary only
  }
}
```

| Screen | Visual behavior |
| --- | --- |
| Explainer | Static teaching version (`highlight` / `values` unset) |
| Diagnosis / results | Same diagram family with live data props from scorers / facts |
| Mobile | Stack diagram full-width; caption wraps; no horizontal overflow |

#### 2.0.2 Diagnosis / results display formats

After each Founder Fit questionnaire (and before Continue/Lock), render a **diagnosis view**: live visual + structured panels. Shared under `components/dashboard/diagnosis/`.

| Component | Props (concept) | Section usage |
| --- | --- | --- |
| `DiagnosisLayout` | `visual`, `banner?`, `panels[]`, `footer` | All result screens |
| `ExplainerMatrix2x2` | `highlightQuadrantId` | Profile orientation (optional); **FMF quadrant** |
| `ExplainerRadar` | `values: number[5]`, `primaryAxisId?` | Mindset result |
| `ScoreBars` | `{ id, label, value, max, band }[]` | Capability competencies |
| `NfxScoreRow` | 4 vectors + composite | FMF |
| `StatBanner` | `tone: success \| warning \| danger \| info`, title, body | FMF tier / gate |
| `KeyValueList` | `{ id, label, value }[]` | Profile baselines; Phase 2 params |
| `BulletMirror` | `{ id, label, value }[]` editable? | Profile mirror |
| `ScoreTable` | rows + optional weights | Mindset vectors; NFX detail |
| `GroupedList` | `{ title, items[] }[]` | Superpowers / gaps / biases |
| `ChipRow` | `{ id, label, tone? }[]` | Guardrails; agent modes |
| `PlaybookTable` | `{ gap, channel, action }[]` | Capability mitigations |
| `Callout` | `tone`, title, body | Red-light remediation |

CMS / view-model shape:

```ts
diagnosis: {
  id: string;                    // DOM root id
  title: string;
  visual: ExplainerVisualProps;  // same union as explainer.visual, with data filled
  banner?: { tone, title, body, id };
  panels: Array<
    | { type: 'key_value'; id, title, items: { id, label, value }[] }
    | { type: 'bullet_mirror'; id, title, items: { id, label, value }[]; editable?: boolean }
    | { type: 'score_table'; id, title, columns, rows }
    | { type: 'score_bars'; id, title, items }
    | { type: 'grouped_list'; id, title, groups }
    | { type: 'chip_row'; id, title, chips }
    | { type: 'playbook_table'; id, title, rows }
    | { type: 'callout'; id, tone, title, body }
  >;
}
```

| Section | Builder | Inputs |
| --- | --- | --- |
| Profile | `buildProfileDiagnosis(draft)` | Mirror bullets, baselines, governance, agent mode |
| Mindset | `buildMindsetDiagnosis(stage2Artifact)` | Radar values, vector table, biases, guardrails |
| Capability | `buildCapabilityDiagnosis(stage3Artifact)` | Score bars, grouped lists, playbook, Ikigai excerpts |
| FMF | `buildFmfDiagnosis(phase1Preview)` | 2×2 highlight, NFX row, tier banner, gate + Phase 2 params |

**Responsive:** under `md`, `ScoreTable` / `PlaybookTable` stack into labeled cards; chips wrap; banners full-width.  
**A11y / test:** panel `id`s from `founderFitIds.section(id).diagnosis.*`; scores always include numeric text; color is secondary.

**Locked:** `SectionFlow` always uses three screens: `explainer` → `form` → `diagnosis`.

---

### 2.1 App structure

```
apps/startup-studio/src/
  app/login/page.tsx
  app/(dashboard)/layout.tsx
  app/(dashboard)/page.tsx                 # redirect → active stage
  app/(dashboard)/founder-fit/page.tsx
  app/(dashboard)/ideation/page.tsx        # locked placeholder
  app/(dashboard)/validation/page.tsx
  app/(dashboard)/hypothesis/page.tsx
  app/(dashboard)/pretotyping/page.tsx
  app/(dashboard)/mvp/page.tsx
  app/api/auth/login/route.ts
  app/api/auth/logout/route.ts
  app/api/founder-fit/state/route.ts
  app/api/founder-fit/steps/[step]/route.ts
  app/api/founder-fit/uploads/route.ts
  app/api/founder-fit/parse-resume/route.ts
  app/api/founder-fit/lock-phase-1/route.ts
  cms/dashboard.ts                         # nav copy + dashboardIds
  cms/founder-fit.ts                       # explainers, questions, founderFitIds
  components/dashboard/LaunchOsShell.tsx   # responsive Drawer + AppBar
  components/dashboard/SectionFlow.tsx     # explainer → form → diagnosis
  components/dashboard/SectionExplainer.tsx
  components/dashboard/SectionForm.tsx     # enforces label/id wiring from CMS
  components/dashboard/StageStepFooter.tsx
  components/dashboard/form/               # shared labeled Field, RadioGroup, etc.
  components/dashboard/diagnosis/          # DiagnosisLayout, ScoreBars, StatBanner, …
  components/dashboard/visuals/            # Matrix2x2, Radar, Ikigai, Flow
  components/founder-fit/...
  lib/auth/...
  lib/workspace-memory/facts.ts          # typed fact read/write
  lib/workspace-memory/context-pack.ts   # stage-scoped agent context
  lib/workspace-memory/project.ts        # artifact → fact projection
  lib/founder-fit/artifacts/schemas.ts
  lib/founder-fit/scoring/...
  lib/founder-fit/probes/rule-engine.ts
  lib/founder-fit/storage/...
```

### 2.2 Routes

| Route | Auth | Notes |
| --- | --- | --- |
| `/login` | Public | Tenant + email + password |
| `/(dashboard)/*` | Required | Studio-style shell |
| `/founder-fit` | Required | Horizontal stepper |
| `/ideation` … `/mvp` | Required | Locked until prerequisites; placeholder UI in MVP |
| `/`, `/api/waitlist`, `/api/events` | Public | Existing landing waitlist (unchanged) |

### 2.3 Auth

| Concern | Design |
| --- | --- |
| Pattern | **gentic-starter style**: tenant-scoped login; schema-scoped data in `gentic_startup_studio` |
| Fields | `tenantId`, `email`, `password` |
| Session | httpOnly cookie `{ tenantId, userId, email, role? }` |
| Seed | Tenant from `NEXT_PUBLIC_APP_TENANT_ID` (e.g. `gentic-startup-studio`); user **`demo@gentic.in`** / **`demo-password`** |
| Guard | Dashboard layout + API helpers reject missing/invalid session |
| MVP boundary | Local/starter auth only — Platform API login deferred |

### 2.4 Data model (shared)

```prisma
/// Tenant-scoped founder workspace progress across dashboard stages.
model FounderStageProgress {
  id          String   @id @default(cuid())
  tenantId    String
  userId      String
  stageId     String   // founder_fit | ideation | validation | hypothesis | pretotyping | mvp
  status      String   // locked | active | complete
  currentStep String?  // founder_fit steps: profile | mindset | capability | fmf
  updatedAt   DateTime @updatedAt
  createdAt   DateTime @default(now())

  @@unique([tenantId, userId, stageId])
  @@index([tenantId, userId])
  @@map("founder_stage_progress")
  @@schema("gentic_startup_studio")
}

/// Versioned draft/locked JSON artifacts for stage gates.
model FounderStageArtifact {
  id          String    @id @default(cuid())
  tenantId    String
  userId      String
  stageId     String
  artifactKey String    // stage_1_profile_ambition | stage_2_... | phase_1_master | ...
  version     Int
  status      String    // draft | locked
  payload     Json
  createdAt   DateTime  @default(now())
  lockedAt    DateTime?

  @@index([tenantId, userId, artifactKey])
  @@index([tenantId, userId, stageId, status])
  @@map("founder_stage_artifact")
  @@schema("gentic_startup_studio")
}

/// Uploaded resume/CV for dual profile ingestion.
model FounderUpload {
  id          String   @id @default(cuid())
  tenantId    String
  userId      String
  filename    String
  mimeType    String
  sizeBytes   Int
  storageKey  String
  parseStatus String   // pending | ready | failed
  parseJson   Json?
  createdAt   DateTime @default(now())

  @@index([tenantId, userId])
  @@map("founder_upload")
  @@schema("gentic_startup_studio")
}

/// Typed, agent-readable workspace facts projected from drafts/artifacts.
/// Hot path for future steps and agent decisions — not a substitute for versioned artifacts.
model FounderWorkspaceFact {
  id         String   @id @default(cuid())
  tenantId   String
  userId     String
  /// Stable key, e.g. profile.king_score | fmf.tier | guardrail.LOCK_IDE_TAB
  factKey    String
  /// Optional namespace for bulk fetch: profile | mindset | capability | fmf | guardrail | agent
  namespace   String
  /// Scalar or small structured value (JSON). Keep small; large blobs stay on artifacts/uploads.
  value      Json
  /// draft | committed — drafts update in place; committed facts flip on artifact lock
  status     String   @default("draft")
  sourceArtifactKey String?
  sourceVersion     Int?
  updatedAt  DateTime @updatedAt
  createdAt  DateTime @default(now())

  @@unique([tenantId, userId, factKey])
  @@index([tenantId, userId, namespace])
  @@index([tenantId, userId, status])
  @@map("founder_workspace_fact")
  @@schema("gentic_startup_studio")
}

/// Optional append-only event log for agent/system writes (auditing, replay, debugging).
model FounderWorkspaceEvent {
  id        String   @id @default(cuid())
  tenantId  String
  userId    String
  eventType String   // fact_upsert | artifact_locked | parse_completed | gate_evaluated
  payload   Json
  createdAt DateTime @default(now())

  @@index([tenantId, userId, createdAt])
  @@index([tenantId, userId, eventType])
  @@map("founder_workspace_event")
  @@schema("gentic_startup_studio")
}
```

Bootstrap on first login:

| `stageId` | Initial `status` |
| --- | --- |
| `founder_fit` | `active` |
| `ideation` … `mvp` | `locked` |

### 2.5 Shared APIs

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Create session |
| POST | `/api/auth/logout` | Clear session |
| GET | `/api/founder-fit/state` | Progress, drafts, locked artifacts, unlock flags, relevant committed facts |
| GET | `/api/workspace/memory` | Optional debug/agent: facts by `namespaces` / `keys` (tenant-scoped) |

All founder-fit mutations: verify session → verify stage active → verify prerequisite artifacts → upsert draft/commit facts on save/lock.

### 2.6 Storage adapter (Supabase — locked)

Mirror Askable/knowledge-source ingest blob storage:

| Concern | Design |
| --- | --- |
| Client | `@supabase/supabase-js` with `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` (server-only) |
| Bucket | `LAUNCHOS_UPLOAD_BUCKET` (default e.g. `launchos-founder-uploads`) |
| Keys | `{tenantId}/{userId}/{uploadId}/{filename}` |
| API | `uploadFounderBlob` / `downloadFounderBlob` (same shape as `uploadIngestBlob`) |
| DB | `FounderUpload.storageKey` + `parseStatus` / `parseJson` |

No local-tmp production path — use Supabase in all non-test envs. Tests may mock the adapter.

### 2.7 AI / parse policy (Askable-style quick-extract — locked)

| Feature | Approach |
| --- | --- |
| Binary → text | **Gemini Files API quick-extract** (port/adapt `apps/knowledge-source/.../gemini-quick-extract.ts`) |
| Text → profile | LLM structured JSON + **zod** (`stage1` extract schema) |
| Profile mirror | Template from structured fields; founder must verify |
| Failure | Editable empty mirror; never block Continue |
| Dynamic probes | Rule templates + interpolation (no free-form LLM authoring) |
| Link scrape | Store URLs only |
| Scoring weights | **Static config/CMS** (locked) |
| Chat co-pilot | Out of MVP |

---

## 3. Stage: Founder Fit — Step 1 (Profile & Ambition)

### 3.1 Responsibilities

Dual ingestion (resume + links), profile mirror verification, 5 baselines, Rich vs King, agent mode → lock `stage_1_profile_ambition`.

### 3.2 Components / modules

| Area | Path / module |
| --- | --- |
| Layout | `SectionFlow` (explainer → Next → form) |
| UI | `components/founder-fit/steps/ProfileAmbitionStep.tsx` |
| Upload | `components/founder-fit/ResumeDropzone.tsx` |
| Mirror | `components/founder-fit/ProfileMirrorCard.tsx` |
| Schema | `lib/founder-fit/artifacts/schemas.ts` → `stage1ProfileAmbitionSchema` |
| Parse | `lib/founder-fit/parse/resume.ts` |
| Memory | Project `profile.*`, `network.*`, `tech.*`, `agent.*` on save/lock |

### 3.3 APIs

| Method | Path | Behavior |
| --- | --- | --- |
| PUT | `/api/founder-fit/steps/profile` | Save draft payload |
| POST | `/api/founder-fit/steps/profile/complete` | Validate → lock artifact → advance `currentStep` |
| POST | `/api/founder-fit/uploads` | Accept PDF/DOCX ≤10MB |
| POST | `/api/founder-fit/parse-resume` | Extract text → LLM JSON → update upload + draft mirror |

### 3.4 Validation rules

- Resume **or** ≥1 valid professional URL required.
- All 5 baselines required.
- Rich vs King trio required; derive `king_score` server-side.
- ≤2 agent superpowers; pushback required.
- `verified_by_founder === true` on mirror before complete.

### 3.5 Artifact key

`stage_1_profile_ambition`

Payload sections: `ingestion_metadata`, `unscrapable_baseline`, `scope_and_governance`, `agent_operating_mode`, `workspace_stage_gate_overrides` (initial defaults).

### 3.6 Derived fields (server)

| Field | Source |
| --- | --- |
| `king_score` | Rich vs King + dilution openness |
| `extracted_*` | Resume parse JSON |
| Initial stage-gate overrides | Runway, commitment, venture archetype heuristics |

---

## 4. Stage: Founder Fit — Step 2 (Mindset & Archetype)

### 4.1 Responsibilities

5 fixed anchors + 5 dynamic probes → archetype vectors + guardrails → lock `stage_2_mindset_archetype`.

### 4.2 Components / modules

| Area | Path / module |
| --- | --- |
| Layout | `SectionFlow` + non-judgmental archetype explainer |
| UI | `components/founder-fit/steps/MindsetArchetypeStep.tsx` |
| Probe engine | `lib/founder-fit/probes/rule-engine.ts` → reads context pack (`profile`, `tech`, `agent`) |
| Scoring | `lib/founder-fit/scoring/archetype.ts` → `scoreArchetype(...)` |
| Schema | `stage2MindsetArchetypeSchema` |
| Memory | Project `mindset.*`, `guardrail.*` on lock |

### 4.3 APIs

| Method | Path | Behavior |
| --- | --- | --- |
| GET | (via state) | Probes generated server-side from locked Stage 1 |
| PUT | `/api/founder-fit/steps/mindset` | Draft anchors + probe answers |
| POST | `/api/founder-fit/steps/mindset/complete` | Score → lock artifact |

Prerequisite: locked `stage_1_profile_ambition`.

### 4.4 Probe rule engine (MVP)

| Condition (from Stage 1) | Probe themes |
| --- | --- |
| Tech tier high | Solution-first bias; architecture-over-customer |
| Domain tenure ≥ 5 | N=1 employer bias; corporate vs startup speed |
| Part-time + high target | Scope compression / delegation |
| High pushback | Gatekeeper receptivity |
| Always | Canonical 1-year zero-income resilience |

Templates live in `cms/founder-fit.ts` with `{{variable}}` interpolation.

### 4.5 Scoring

- Vectors: `tech_driven`, `domain_driven`, `gtm_driven`, `trend_driven`, `mission_driven` (sum ≈ 1.0).
- Primary = max vector; secondary = second max.
- Guardrail map from primary archetype (CMS/config table).

### 4.6 Artifact key

`stage_2_mindset_archetype`

Payload: `archetype_scoring`, `diagnostic_summary`, `identified_cognitive_biases`, `workspace_guardrail_attachments`.

---

## 5. Stage: Founder Fit — Step 3 (Capability & Passion)

### 5.1 Responsibilities

6 self-evals + resume signals → verified scores; Ikigai narratives; mitigation report → lock `stage_3_capability_passion`.

### 5.2 Components / modules

| Area | Path / module |
| --- | --- |
| Layout | `SectionFlow`; report = explainer → Next → summary acknowledge |
| UI | `components/founder-fit/steps/CapabilityPassionStep.tsx` |
| Report | `components/founder-fit/CapabilityReport.tsx` |
| Scoring | `lib/founder-fit/scoring/competency.ts` |
| Signals | `lib/founder-fit/scoring/resume-signals.ts` (+ facts when present) |
| Mitigations | `lib/founder-fit/scoring/mitigation.ts` |
| Schema | `stage3CapabilityPassionSchema` |
| Memory | Project `capability.*` on lock |

### 5.3 APIs

| Method | Path | Behavior |
| --- | --- | --- |
| PUT | `/api/founder-fit/steps/capability` | Draft self-evals + Ikigai |
| POST | `/api/founder-fit/steps/capability/complete` | Compute scores/report → lock |

Prerequisite: locked Stage 1 + 2.

### 5.4 Verified score formula

\[
\text{Verified} = \big[(\text{Self}\times 0.3)+(\text{ResumeSignal}\times 0.4)+(\text{FrameworkBenchmark}\times 0.3)\big]\times 2
\]

| Band | Range |
| --- | --- |
| Superpower | ≥ 8.5 |
| Core strength | 6.5 – 8.4 |
| Execution gap | &lt; 6.5 |

`FrameworkBenchmark` MVP: static per-competency prior (config); later tunable.

### 5.5 Artifact key

`stage_3_capability_passion`

Payload: `verified_competencies`, `classified_capabilities`, `assigned_mitigation_playbook`, `ikigai_passion_synthesis`.

---

## 6. Stage: Founder Fit — Step 4 (FMF Synthesis & Gateway)

### 6.1 Responsibilities

3 domain anchors only; auto-inherit 1–3; NFX + 2×2 + FMF tier; lock `phase_1_master`; unlock Ideation (or red-light block).

### 6.2 Components / modules

| Area | Path / module |
| --- | --- |
| Layout | `SectionFlow`; gate meaning on explainer; scores/Lock on form screen |
| UI | `components/founder-fit/steps/FmfSynthesisStep.tsx` |
| Matrix | `components/founder-fit/FmfMatrixPanel.tsx` |
| NFX | `lib/founder-fit/scoring/nfx.ts` (inputs from context pack) |
| Matrix | `lib/founder-fit/scoring/matrix.ts` |
| Master | `lib/founder-fit/scoring/phase1-master.ts` → `buildPhase1Master(...)` |
| Schema | `phase1MasterArtifactSchema` |
| Memory | Project `fmf.*`, `gate.*`; commit pack used by Ideation unlock |

### 6.3 APIs

| Method | Path | Behavior |
| --- | --- | --- |
| PUT | `/api/founder-fit/steps/fmf` | Draft domain anchors |
| POST | `/api/founder-fit/steps/fmf/complete` | Preview scores (optional) |
| POST | `/api/founder-fit/lock-phase-1` | Lock master; set `founder_fit=complete`; set `ideation=active` **or** keep locked on red light |

Prerequisite: locked Stages 1–3.

### 6.4 NFX weights & bands

| Vector | Weight | Primary inputs |
| --- | --- | --- |
| Domain Expertise | 30% | Tenure + Stage 3 domain score |
| Network Wedge | 25% | Warm-call band + Stage 3 GTM |
| Tech Advantage | 25% | Tech tier + Stage 3 tech |
| Resilience & Passion | 20% | Probe 10 / Ikigai + commitment |

Band scores: **1 / 3 / 5** per product matrix.  
`fmf_composite_percentage = (nfx_composite / 5) * 100`.

| FMF tier | Range | Gate |
| --- | --- | --- |
| Strong | 85–100% | Green — unlock Ideation |
| Moderate | 60–84% | Yellow — unlock + attach mitigations |
| Weak | &lt; 60% | Red — block Ideation; remediation UX |

### 6.5 2×2 placement

Inputs: NFX composite + market-scale proxy (venture archetype + domain anchor; full TAM deferred to Ideation).

| Quadrant | Gate |
| --- | --- |
| Venture Sweet Spot | Green |
| Niche Cash-Flow | Green (King/bootstrap track rules) |
| Outbound Grind | Yellow — gap mitigation required |
| Graveyard Trap | Red — block Ideation in domain |

### 6.6 Artifact key

`phase_1_master`

Includes nested summaries of Stages 1–3, `stage_4_fmf_synthesis`, `phase_2_ideation_search_parameters`, `status: COMPLETED & LOCKED`.

---

## 7. Later stages (deferred design stubs)

Implementation deferred; nav placeholders only. Design hooks for future work:

| Stage ID | Unlock when | Planned artifact keys (TBD) | Technical notes |
| --- | --- | --- | --- |
| `ideation` | `phase_1_master` locked + non-red gate | `ideation_problem_map`, `market_sizing` | Read `phase_2_ideation_search_parameters`; enforce disqualified paths |
| `validation` | Ideation complete | `discovery_interviews`, `jtbd_map` | Interview floors / out-of-network % from guardrails |
| `hypothesis` | Validation complete | `lean_canvas`, `value_prop_canvas` | Assumption ranking + feature↔pain traceability |
| `pretotyping` | Hypothesis complete | `smoke_test_results`, `concierge_trial` | Intent gate may require deposits/LOIs |
| `mvp` | Pretotyping gates passed | `mvp_scope`, `soft_launch_metrics` | Honor `phase_5_max_build_days`; IDE lock until discovery N |

Do not implement APIs/scorers for these in MVP beyond progress status checks that keep them `locked`.

Later stages **must** consume `buildContextPack(stageId)` rather than re-querying raw form tables ad hoc — keeps agent decisions consistent and cheap.

---

## 8. Cross-cutting enforcement

| Check | Where |
| --- | --- |
| Session present | Layout + every API |
| Stage unlocked | Nav click handler + page server guard + API |
| Step order | Complete endpoint rejects if prior step artifact not locked |
| Artifact immutability | Locked rows are append-only new versions on explicit revise (revise post-MVP) |
| Fact projection | On draft save → upsert draft facts; on lock → commit facts + emit workspace event |
| Responsive shell | MUI breakpoints; permanent nav `md+`; temporary Drawer + AppBar toggle `&lt; md` |
| Form a11y | Shared field components require `id` + `label`; PR checklist |
| CMS | `dashboard.ts` (nav/shell/ids), `founder-fit.ts` (explainers, questions, probes, ids) |

---

## 9. Agent workspace memory & scale

### 9.1 Problem

Agents and later stages need prior answers for scoring, gates, and copy personalization. Naively loading every artifact JSON on each request does not scale (payload size, parse cost, cache churn) and makes “what does the agent know?” ambiguous.

### 9.2 Layered persistence model

| Layer | Store | Mutability | Purpose |
| --- | --- | --- | --- |
| **L0 Raw answers / drafts** | `FounderStageArtifact` `status=draft` | In-place upsert per step | Resume UX; autosave |
| **L1 Locked artifacts** | `FounderStageArtifact` `status=locked` + version | Append-only versions | Audit, stage gates, full replay |
| **L2 Workspace facts** | `FounderWorkspaceFact` | Upsert by `factKey` | **Hot path** for agent + UI inheritance |
| **L3 Event log** | `FounderWorkspaceEvent` | Append-only | Debug, analytics, optional replay |
| **L4 Blobs** | Object storage + `FounderUpload` | Immutable files | Resumes; never inline in facts |

**Rule:** LLM context is ephemeral. Durable truth is L0–L2 in Postgres. Every agent-derived field (parse, score, guardrail, gate) is written to L1 and projected to L2 before any downstream step runs.

### 9.3 Write path

```
Form / parse / scorer
        │
        ├─► validate (zod)
        ├─► upsert draft artifact (L0)
        ├─► projectDraftFacts(payload) → L2 status=draft
        │
 on complete/lock
        ├─► insert locked artifact version (L1)
        ├─► commitFacts(artifactKey, version) → L2 status=committed
        ├─► append FounderWorkspaceEvent
        └─► update FounderStageProgress
```

Projection is deterministic (`project.ts`): maps known JSON paths → `factKey`s. Unknown nested fields remain only on the artifact (cold path).

### 9.4 Fact key conventions

Stable, dot-namespaced keys (CMS/code share the catalog):

| Namespace | Example keys |
| --- | --- |
| `profile` | `profile.venture_archetype`, `profile.king_score`, `profile.runway_months`, `profile.superpower` |
| `network` | `network.warm_call_band`, `network.linkedin_url` |
| `tech` | `tech.tier`, `tech.stack` |
| `mindset` | `mindset.primary_archetype`, `mindset.vector.tech_driven` |
| `capability` | `capability.technical_architecture`, `capability.gap.outbound_gtm` |
| `fmf` | `fmf.nfx_composite`, `fmf.tier`, `fmf.quadrant` |
| `guardrail` | `guardrail.LOCK_IDE_TAB`, `guardrail.interview_floor` |
| `agent` | `agent.superpowers`, `agent.pushback` |
| `gate` | `gate.ideation_unlocked`, `gate.phase2_search_boundary` |

Values are scalars or small objects (≤ few KB). Large narratives (Ikigai text) may live as facts with size limits **or** stay on artifact with fact storing a pointer/`artifactRef`.

### 9.5 Read path — context packs

```ts
buildContextPack({
  tenantId, userId,
  stageId,           // consumer stage
  namespaces?,       // default from stage manifest
  factKeys?,         // explicit allowlist
  includeArtifacts?, // rare: full locked JSON for export/debug
})
```

| Consumer | Default pack |
| --- | --- |
| Step 2 probes | `profile`, `tech`, `network`, `agent` |
| Step 3 scoring | `profile`, `tech`, `network` + Stage 1 artifact signals if needed |
| Step 4 FMF | `profile`, `mindset`, `capability`, `agent` |
| Ideation (later) | `fmf`, `gate`, `guardrail`, `profile` |
| Gate middleware | `gate.*`, `guardrail.*` only |

Packs are assembled with **one indexed query**:

`WHERE tenantId=? AND userId=? AND namespace IN (…) AND status='committed'`

Optional Redis/edge cache: key `wm:{tenantId}:{userId}:v{progressUpdatedAt}` with short TTL; invalidate on fact commit.

### 9.6 Performance & scale guidelines

| Concern | Approach |
| --- | --- |
| Hot reads | Always facts/context pack — not full artifact tree |
| Indexes | `(tenantId, userId, factKey)` unique; `(tenantId, userId, namespace)`; progress/artifact composites already defined |
| Write amplification | Project only catalogued keys; don’t flatten entire JSON |
| Artifact growth | Cap draft to single row per key; locks are versions — UI/API default to `ORDER BY version DESC LIMIT 1` |
| Event log | Retain/partition by time later; not on request hot path |
| Multi-tenant | All queries must include `tenantId` first in index order |
| Memory mode | In-process maps mirroring L0–L2 for local demos; same APIs |
| Payload budgets | Context pack soft cap (e.g. 32–64KB); truncate narratives with refs |
| Concurrency | Upsert facts by unique key; locked artifacts insert-only to avoid lost updates |
| Agent batch jobs | Read packs, never `SELECT payload` on all artifacts for a tenant |

### 9.7 Agent access API (internal)

| Helper | Behavior |
| --- | --- |
| `getFacts(namespaces \| keys)` | Committed facts for user |
| `getFact(factKey)` | Single key |
| `buildContextPack(stageId)` | Manifest-driven pack |
| `projectFromArtifact(artifact)` | Used on save/lock |
| `assertGate(gateKey)` | Throws/returns block if guardrail unmet |

HTTP (optional MVP+): `GET /api/workspace/memory?namespaces=fmf,guardrail` for debugging — not required for v1 UI if server components call helpers directly.

### 9.8 Section flow ↔ memory

| UI action | Persistence |
| --- | --- |
| View explainer | No writes (CMS static); may persist `screen=explainer` for resume |
| Autosave form field | L0 draft + draft facts |
| Confirm profile mirror | Update draft facts `profile.*` |
| Complete section | L1 lock + commit facts |
| Next on explainer | Client state → `screen=form` only |

Agents never read React state; they only read L2 (+ L1 when pack explicitly includes artifacts).

---

## 10. Testing design

| Layer | Coverage |
| --- | --- |
| Unit | `scoreArchetype`, `scoreCompetencies`, `scoreNfx`, `placeMatrix`, `selectDynamicProbes`, zod schemas |
| Unit | `projectFromArtifact`, `buildContextPack`, gate helper |
| Unit | Gate helper: unlock / red-light decisions |
| Component | `SectionFlow` explainer→Next→form; stepper gating; login — query by **label / role / id** |
| Component | Responsive smoke: narrow viewport shows nav toggle; forms remain labeled |
| Integration (optional) | Complete Step 1→4; assert committed facts queryable by namespace |

Golden JSON fixtures under `src/__tests__/fixtures/founder-fit/`.  
Prefer Testing Library `getByLabelText` / `getByRole`; stable CMS ids as fallback (same pattern as landing waitlist tests).

---

## 11. Env / config (dashboard MVP)

| Variable | Purpose |
| --- | --- |
| Existing `DATABASE_URL` / `DIRECT_URL` | Prisma |
| `STARTUP_STUDIO_DB_MODE` | `prisma` \| `memory` |
| `NEXT_PUBLIC_APP_TENANT_ID` | Default/demo tenant id |
| `NEXT_PUBLIC_DEMO_USER_EMAIL` | Default `demo@gentic.in` |
| `STARTUP_STUDIO_DEMO_PASSWORD` | Default `demo-password` |
| Auth secrets (starter-parity) | Session signing |
| `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` | Founder upload storage |
| `LAUNCHOS_UPLOAD_BUCKET` | Supabase bucket name |
| Vertex/Gemini creds (ADC or project env) | Quick-extract (same posture as Askable ingest workers) |
| Optional cache (later) | Redis URL for context-pack cache |
