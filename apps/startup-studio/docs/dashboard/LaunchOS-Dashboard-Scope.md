# LaunchOS Dashboard — Product Scope

**App:** `apps/startup-studio` (LaunchOS)  
**Audience:** Founders validating Day 0 → MVP with an agent-native co-founder workspace  
**Status:** Draft for MVP planning  
**Related:** [Founder Fit Assessment — Scope & Build Plan](./Founder-Fit-Assessment-Scope-Build-Plan.md) · [MVP Technical Design](./LaunchOS-Dashboard-MVP-Design.md) · [Ideation — Scope & Build Plan](./Ideation-Scope-Build-Plan.md) · [Ideation — Technical Design](./Ideation-Technical-Design.md) · [Market Research — Scope & Build Plan](./Market-Research-Scope-Build-Plan.md) · [Market Research — Technical Design](./Market-Research-Technical-Design.md) · [Problem Validation — Scope & Build Plan](./Problem-Validation-Scope-Build-Plan.md) · [Problem Validation — Technical Design](./Problem-Validation-Technical-Design.md) · [Hypothesis — Scope & Build Plan](./Hypothesis-Scope-Build-Plan.md) · [Hypothesis — Technical Design](./Hypothesis-Technical-Design.md) · [Pretotyping — Scope & Build Plan](./Pretotyping-Scope-Build-Plan.md) · [Pretotyping — Technical Design](./Pretotyping-Technical-Design.md) · [MVP Scoping — Scope & Build Plan](./Mvp-Scoping-Scope-Build-Plan.md) · [MVP Scoping — Technical Design](./Mvp-Scoping-Technical-Design.md) · [At-Rest Encryption — Scope & Build Plan](./At-Rest-Encryption-Scope-Build-Plan.md) · [At-Rest Encryption — Technical Design](./At-Rest-Encryption-Technical-Design.md) · [At-Rest Encryption — Ops README](./At-Rest-Encryption-README.md)

---

## 1. Product intent

LaunchOS dashboard is an **agent-native execution workspace** that guides a founder from zero to MVP through locked stage gates. Each stage is a side-nav tab. A tab unlocks only after prerequisite stages are complete and their locked artifacts are written to workspace memory.

The public landing page (`/`) remains the waitlist / demand-validation surface. The authenticated dashboard is the post-signup execution product.

**Primary user:** first-time / early-stage founders with relatively low venture experience. UI must teach *why* a step matters before asking for data — never assume prior knowledge of lean startup, FMF, JTBD, etc.

Core promise:

> Systematic risk reduction — stage gates block premature build until founder leverage and market demand are quantitatively verified.

---

## 2. UX shell (MVP)

Mirror **gentic-studio** chrome and **gentic-starter** auth patterns.

| Surface | Pattern | Reference |
| --- | --- | --- |
| Login | Simple card: tenant id + email + password, tenant-scoped session | `apps/gentic-starter` login |
| App shell | Grey side menu + grey/light AppBar + white focused body | `StudioShell` / `packages/ui` `DashboardLayout` |
| Copy / nav labels | CMS-driven (`src/cms/*`) — no hard-coded product strings in components | Existing LaunchOS CMS convention |
| Spacing / density | MUI theme + `compact` / `dense` / `standard` support via shared UI | `packages/ui` theming |

### 2.1 Login

- Fields: `tenantId`, `email`, `password` (gentic-starter style; schema-scoped)
- Session cookie scoped by `tenantId` + `userId`
- Seed demo: **`demo@gentic.in` / `demo-password`** on app tenant (`NEXT_PUBLIC_APP_TENANT_ID`)
- Redirect `?next=` into protected dashboard routes
- All DB rows keyed by `tenantId` + `userId`

### 2.2 Shell layout

```
┌──────────────────────────────────────────────────────────────┐
│ AppBar (grey chrome) — brand · stage progress · user menu    │
├────────────┬─────────────────────────────────────────────────┤
│ Side nav   │ Body (white) — single column                    │
│ (grey)     │  Simple stepper (all sections in order)         │
│ Locked 🔒  │  ┌────────────────────────────────────────────┐ │
│ Active ●   │  │ Explainer screen  →  [Next]                │ │
│ Done ✓     │  │        ↓                                   │ │
│            │  │ Questionnaire / upload / confirm / report  │ │
│            │  └────────────────────────────────────────────┘ │
│            │  Footer: Back · Save · Continue                 │
└────────────┴─────────────────────────────────────────────────┘
```

Side-nav rules:

- **Locked** — cannot navigate; tooltip explains prerequisite
- **Active** — current stage in progress
- **Complete** — artifact locked; re-entry is read-only unless explicit “revise” flow (post-MVP)

### 2.3 Stage content pattern — explainer then questionnaire

Default for most stages/sections (tuned for first-time founders): **one column, sequential screens**.

1. **Explainer** — plain-language why this section matters, method name, 1–2 examples, pitfalls, success metric. Primary CTA: **Next**.
2. **Questionnaire** — structured form (choices, uploads, short text). Footer: Back (to explainer or prior section) · Save draft · Continue.

| Rule | Behavior |
| --- | --- |
| Layout | Single column in the white body — no side-by-side panes |
| Stepper | Lists **all sections in sequential order**; founder moves forward one section at a time |
| Per section | Explainer first → Next → questionnaire (then Continue to next section) |
| Diagnosis / results | **Third screen** after questionnaire: live visual + structured panels → acknowledge / Continue |
| Report sections | Short interpretation explainer → Next → diagnosis summary / acknowledge |
| Copy | CMS-driven; forms stay self-labeled for a11y |

Applies to Founder Fit and later Ideation → MVP tabs unless a screen is report-only.

### 2.4 Responsive UX (desktop + mobile)

Dashboard must be usable on both desktop and mobile web (responsive MUI — not a native app).

| Breakpoint | Expectations |
| --- | --- |
| Desktop (≥ md) | Persistent grey side nav; stepper + single-column body; comfortable form width (readable max-width) |
| Tablet / mobile (&lt; md) | Side nav becomes temporary drawer (hamburger in AppBar); same sequential explainer → form flow; full-width forms; touch-friendly controls (≥ 44px targets) |
| Shared | No horizontal scroll for primary flows; sticky/footer actions remain reachable; stepper may collapse to “Step N of M · Section title” on narrow screens |

### 2.5 Forms — labels, ids, testability (all dashboard forms)

Follow the same discipline as the LaunchOS landing waitlist (`launchOsIds` + labeled controls). Every interactive control across login + dashboard must be:

| Requirement | Rule |
| --- | --- |
| Stable DOM `id` | From CMS id maps (e.g. `dashboardIds`, `founderFitIds`) — never random/generated per render |
| Visible `<label>` / `aria-label` | Every input, select, radio, checkbox, slider, file upload, and button has an accessible name |
| `htmlFor` / `id` pairing | Labels associate via `htmlFor` matching control `id` |
| `name` | Present on submit fields for semantics and tests |
| Errors | Linked with `aria-describedby` / `aria-invalid`; error nodes have stable ids |
| Groups | Radio/checkbox groups use `fieldset` + `legend` (or MUI FormLabel with group role) |
| Test hooks | Prefer stable `id`s for Testing Library (`getByLabelText`, `getByRole`); add `data-testid` only when role/label is insufficient |
| No placeholder-as-label | Placeholders are hints only |

Applies to login, every Founder Fit questionnaire, uploads, report acknowledges, and future stage forms.

### 2.6 Body rules

- One job per screen (either teaching or collecting — not both at once)
- Simple stepper shows every section in order inside a multi-section stage
- Sticky/footer actions for questionnaire screens only; explainer uses a clear **Next**
- Responsive shell + labeled/testable forms are non-negotiable for MVP acceptance

### 2.7 Workspace memory (product requirement)

Every answer the founder (or agent parse) produces must be:

1. **Persisted** in the database (drafts + locked artifacts — no “memory only in the LLM context”).
2. **Agent-readable** for all future steps/decisions without re-asking resolved questions.
3. **Queryable at scale** — agents load a **context pack** for the current decision, not the entire history blob every time.

Product implication: stage UIs write through a shared workspace-memory layer; later stages inherit prior facts automatically. Technical design: [MVP Design — Agent memory & scale](./LaunchOS-Dashboard-MVP-Design.md#9-agent-workspace-memory--scale).

---

## 3. Stage model (tabs)

Stages below are **side-nav tabs**. Unlock order is strict left-to-right (prerequisite chain).

| Order | Tab (Stage) | Objective | Unlock prerequisite | Primary output artifact |
| --- | --- | --- | --- | --- |
| **0** | **Founder Fit Assessment** | Profile, mindset, capability, FMF synthesis | Authenticated workspace | `Phase_1_Master_Artifact` |
| 1 | Ideation & Problem Discovery | Boundary-constrained search → framework → dual-track discovery → triage → hypotheses | Founder Fit complete (Green/Yellow) | `Phase_2_Master_Memory_Artifact` |
| 2 | **Market Research & Sizing** | Constrained secondary research → sufficiency gate → TAM/SAM/SOM + MVP decision report | Ideation complete | `Phase_3_Market_Sizing_Artifact` |
| 3 | **Problem Validation** | ICP experiments → discovery playbook → **Validation Board** (mandatory interview upload + extract) → JTBD exit gate | Market Research complete | `Phase_4_Problem_Validation_Master_Artifact` |
| 4 | **Problem/Solution Hypothesis** | Pathway A* + pain→feature + XYZ → clickable Lean Canvas + moats → RAT Top 3 + exit gate | Problem Validation complete | `Phase_5_Hypothesis_Business_Model_Artifact` |
| 5 | **Pretotyping** (Customer Validation) | ICP refine (K=2–3) → LP experiment playbook → Painted Door measure | Hypothesis complete | `Phase_6_Pretotyping_Master_Artifact` |
| 6 | MVP Scoping & PRD | Scope cut → locked PRD | Phase 6 Pretotyping complete | `Phase_7_1_Mvp_Scoping_Artifact` |
| 7 | **MVP Launch** | Homepage → agent build → soft launch measure | Phase 7.1 PRD locked | Soft-launch MVP + Day-14/30 retention baseline |

> **Build focus:** Tabs 0–5 shipped/MVP through Pretotyping **6.1–6.3** (copy → Studio `/api/experiments-landing` → measure → Phase 6 lock → MVP unlock). Live GitHub + Cloud Agent + Vercel when Studio credentials + `STUDIO_EXPERIMENT_LANDING_DRY_RUN=0`. Docs: [Pretotyping Scope](./Pretotyping-Scope-Build-Plan.md) · [Tech](./Pretotyping-Technical-Design.md) · [Experiment Landing API](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md).

Agent operating mode, pushback intensity, and stage-gate overrides set in Founder Fit govern all later tabs.

---

## 4. Day 0 → MVP execution framework (full product scope)

This is the founder methodology the dashboard operationalizes after Founder Fit.

### Phase A — Ideation & Foundation *(dashboard tabs 0–1)*

| Step | Objective | Framework | Data-driven action | Success metric |
| --- | --- | --- | --- | --- |
| **Founder Fit** (Tab 0) | Establish founder baseline, archetype, capabilities, FMF | HBS Rich vs King, NFX 4-vector, Venture Ikigai | Dual profile ingest + diagnostics + auto FMF | Locked `Phase_1_Master_Artifact`; FMF tier assigned |
| **1.1 Hair-on-Fire Problem** | Find deeply painful, frequent, or expensive inefficiency for a specific group | YC “Schlep Blindness” / PG live-in-the-future | Map target-user workflow; quantify time/money wasted | Problem costs user **>10% revenue** or **>5 hrs/week** |
| **1.2 Founder–Market Fit (market application)** | Confirm unfair advantage against the chosen problem | NFX defensibility / network effects | Audit domain expertise vs problem space | Can reach **first 50** target customers via warm channels |
| **1.3 Market Sizing (TAM/SAM/SOM)** | Ensure venture-scale (or cash-flow) math works | Sequoia bottom-up market matrix | Bottom-up TAM = customers × ACV; SOM first | Plausible path to **$100M+ ARR** in 7–10y *or* King-track SOM consistent with Stage 0 archetype |

> Note: Tab 0 already computes an FMF score and stage-gate overrides. Tab 1.2 applies that FMF to a **specific problem candidate** surfaced in 1.1 — it does not re-run the onboarding survey.

### Phase B — Problem Validation *(dashboard tab 3 / Phase 4)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **4.1 ICP Hypothesis Builder** | Lock Top 5 falsifiable ICP experiments | Observable-behavior ICPs | Rank 6 candidates; allocate quotas `E1`–`E5` | Top 5 locked with interview quotas |
| **4.2 Discovery Playbook** | Outreach + Mom Test scripts per segment | *The Mom Test* / I-Corps | Generate copy-paste cadences & interview rubrics | Playbook locked (manual execution) |
| **4.3 Validation Board** | Log funnel + interviews; mandatory notes/transcript upload; extract → Mom Test rows | Experiment telemetry | Manual funnel (no SaaS sync); upload/paste required; extract + HITL confirm | Passed interviews roll up to gate inputs |
| **4.4 JTBD + Exit Gate** | Status-quo map + unlock Phase 5 | Christensen JTBD | ≥3 frictions; hard thresholds | Locked `Phase_4_Problem_Validation_Master_Artifact` |

Stage gates from Founder Fit may raise interview minimums (e.g. 15 → 35) or mandate out-of-network share. SaaS tool connectors + diarization auditor remain **future**; interview upload + extract are **MVP** — see Problem Validation scope §6.1.

### Phase C — Problem/Solution Hypothesis *(dashboard tab 4 / Phase 5)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **5.1 Hypothesis Formulation** | Falsifiable XYZ + 1:1 pain→feature from Phase 4 | Pathway A* (default **A1** Strategyzer VPC + Savoia XYZ) | Select pathway; lock ≤3 features with friction IDs; lock XYZ + LP variants | Locked `Stage_5_1_Hypothesis_Formulation_Artifact` |
| **5.2 Lean Canvas + Moats** | Bootstrapped business model + defensibility | Pathway B* (default **B1** Ash Maurya Lean Canvas + NFX moats) | **Clickable** 9-block Maurya canvas (card → detail); immediate/long moats | Locked `Stage_5_2_Lean_Canvas_Business_Model_Artifact` |
| **5.3 RAT + Exit Gate** | Kill fatal unknowns before Phase 6 | Riskiest Assumption Test (SOL + PRC) | Rank ledger; lock Top 3 with Phase 6 instruments + pass criteria | Locked `Phase_5_Hypothesis_Business_Model_Artifact` → unlock Pretotyping |

Docs: [Hypothesis Scope & Build Plan](./Hypothesis-Scope-Build-Plan.md) · [Hypothesis Technical Design](./Hypothesis-Technical-Design.md).

### Phase D — Pretotyping / Customer Validation *(dashboard tab 5 / Phase 6)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **6.1 ICP Refinement & Final Hypothesis** | Converge to 2–3 beachhead ICPs + falsifiable hypotheses | YC / HXC / Aulet / Blank / Mom Test slicing / Savoia XYZ | Interactive Format A → refine → score → Format B (K=2–3) + Final ICP Hypotheses | Locked `Stage_6_1_Final_Icp_Hypothesis_Artifact` |
| **6.2 Landing Page Experimentation** | Lock testable experiment methodology (no deploy yet) | Dedicated page vs DTR; binomial power; anti-vanity CR_High | Draft → refine → lock playbook per finalist (IV/DV, N, Pass/Iterate/Fail) | Locked `Stage_6_2_Landing_Experiment_Playbook_Artifact` |
| **6.3 Painted Door Test** | Run smoke/fake door + measure + stage gate | Pretotyping (Savoia) / YC fake-it | Copy approve → Studio `/api/experiments-landing` (`mvp-app-template`, path/UTM) → ingest-token CR_High | Hard N gate (+ test bypass); ≥3 follow-ups; encrypted emails → Phase 6 lock → MVP |

Docs: [Pretotyping Scope & Build Plan](./Pretotyping-Scope-Build-Plan.md) · [Pretotyping Technical Design](./Pretotyping-Technical-Design.md) · Studio [Experiment Landing API](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md).

### Phase E — MVP Build & Launch *(dashboard tabs 6–7 / Phase 7)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **7.1 MVP Scoping & Scope Reduction** | Absolute minimum cohesive product for the core “Aha!” | Pathways **S1–S4** (default S1 YC wedge) · Kniberg · Ries · MoSCoW · Cagan | Boundary + pathway → pathway-driven candidates/journeys → ruthless editor → editable MVP PRD | Must-Have ≤ **100 credits ≈ 45 builder days** (estimate in days); PRD locked |
| **7.2 MVP Launch** (Soft Launch & Iteration) | Ship measurable MVP + hand-held cohort | Build–Measure–Learn | Approve homepage (5–9 sections) → Studio `/api/mvp-apps` (skip questionnaire, tenant schema) → founder progress → views/signups/logins + Day-14/30 retention | Live MVP URL; cohort 10–50; **>30–40%** Day-14 retention (stretch 40% WAU / Day-30 ≥30%) |

Docs (7.1): [MVP Scoping Scope & Build Plan](./Mvp-Scoping-Scope-Build-Plan.md) · [MVP Scoping Technical Design](./Mvp-Scoping-Technical-Design.md).  
Docs (7.2): [MVP Launch Scope & Build Plan](./Mvp-Launch-Scope-Build-Plan.md) · [MVP Launch Technical Design](./Mvp-Launch-Technical-Design.md) · Studio [MVP App Build API](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md).

---

## 5. Stage-gate & artifact model

### 5.1 Principles

1. **No skip** — locked tabs refuse navigation and API mutation for incomplete prerequisites.
2. **Artifact lock** — completing a stage writes a versioned JSON artifact (`tenantId`, `userId`, `stageId`, `version`, `lockedAt`).
3. **Agent inheritance** — later stages read prior artifacts; do not re-ask resolved questions.
4. **Overrides** — Founder Fit may attach guardrails (`LOCK_IDE_TAB`, `MANDATE_OUT_OF_NETWORK`, interview floors, MVP day caps, VC-track disqualification).

### 5.2 Artifact chain (high level)

```
Stage_1_Profile_Ambition_Artifact
        │
        ▼
Stage_2_Mindset_Archetype_Artifact
        │
        ▼
Stage_3_Capability_Passion_Artifact
        │
        ▼
Stage_4_FMF_Synthesis  ──►  Phase_1_Master_Artifact  ──► unlocks Ideation tab
        │
        ▼
Phase_2_Ideation_Master  ──► unlocks Market Research
        │
        ▼
Phase_3_Market_Sizing_Artifact  ──► unlocks Problem Validation
        │
        ▼
Phase_4_Problem_Validation_Master_Artifact  ──► unlocks Hypothesis (Phase 5)
        │
        ▼
Phase_5_Hypothesis_Business_Model_Artifact  ──► unlocks Pretotyping (Phase 6)
        │
        ▼
Stage_6_1_Final_Icp_Hypothesis_Artifact
        │
        ▼
Stage_6_2_Landing_Experiment_Playbook_Artifact
        │
        ▼
Phase_6_Pretotyping_Master_Artifact  ──► unlocks MVP (Phase 7)
        │
        ▼
Phase_7_1_Mvp_Scoping_Artifact  ──► unlocks MVP Launch (7.2)
        │
        ▼
Phase_7_2_Mvp_Launch_Artifact  ──► soft-launch baseline (URLs · cohort · retention)
```

### 5.3 Persistence (product view)

Workspace memory stores versioned stage artifacts and per-user stage progress (`locked` / `active` / `complete`), always scoped by `tenantId` + `userId`. Exact tables, APIs, and scorers live in the [MVP Technical Design](./LaunchOS-Dashboard-MVP-Design.md).

---

## 6. Agent-native experience (cross-cutting)

| Capability | MVP (Tab 0) | Later |
| --- | --- | --- |
| Scripted agent copy in UI | Yes (CMS) | Yes |
| Resume parse + profile mirror | Yes (editable; parse can stub first) | Full LLM extract |
| Link scrape (LinkedIn/GitHub/web) | Capture URLs + manual confirm | Automated scrape |
| Dynamic mindset probes | Rule engine from Stage 1 artifact | LLM-authored probes |
| Scoring engines (archetype, competency, NFX, 2×2) | Deterministic server functions | Tunable weights |
| Pushback / gate enforcement | Persist rules; enforce tab locks | Intercept premature IDE/build actions |
| Chat co-pilot | Out of MVP | Optional |

---

## 7. Information architecture (product view)

| Surface | Path intent |
| --- | --- |
| Login | `/login` |
| Dashboard home | Redirect to current active stage |
| Founder Fit | `/founder-fit` (horizontal stepper) |
| Later stages | `/ideation`, `/validation`, `/hypothesis`, `/pretotyping`, `/mvp`, `/mvp-launch` (locked until prerequisites) |
| Landing waitlist | `/`, `/api/waitlist`, `/api/events` (unchanged) |

Route groups, API map, and Prisma models: [MVP Technical Design](./LaunchOS-Dashboard-MVP-Design.md).

---

## 8. Non-goals (MVP)

- Building Ideation → MVP tabs beyond scaffold/locked placeholders
- Full LinkedIn/GitHub scraping reliability
- Real-time multiplayer / multi-founder workspaces
- Institutional VC CRM / fundraising workflows (may be explicitly disqualified by King track)
- Mobile-native app (responsive web only)
- Replacing waitlist analytics with dashboard analytics

---

## 9. Success criteria for dashboard MVP

1. Tenant-scoped login works; unauthorized users cannot hit dashboard APIs.
2. Shell matches studio pattern (grey nav/app bar, white body).
3. Founder Fit Assessment (4-step stepper) is completable end-to-end.
4. Completing Founder Fit locks `Phase_1_Master_Artifact` and unlocks Ideation tab (even if Ideation is placeholder).
5. Incomplete stages cannot be skipped via URL or API.
6. All visible copy configurable via CMS.
7. Responsive on desktop and mobile (drawer nav on small screens).
8. All forms use stable ids + accessible labels (testable with Testing Library).

---

## 10. Document map

| Doc | Purpose |
| --- | --- |
| **This file** | Full dashboard product scope + all stages |
| [Founder-Fit-Assessment-Scope-Build-Plan.md](./Founder-Fit-Assessment-Scope-Build-Plan.md) | Tab 0 product scope + tabular build/acceptance tracker |
| [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md) | Technical design: shared foundation + per-stage/step details |
| [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md) | Phase 6 product scope + build tracker |
| [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md) | Phase 6 APIs, schemas, UI modules |
| [Mvp-Scoping-Scope-Build-Plan.md](./Mvp-Scoping-Scope-Build-Plan.md) | Phase 7.1 scope + build tracker |
| [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md) | Phase 7.1 APIs, schemas, UI modules |
| [Mvp-Launch-Scope-Build-Plan.md](./Mvp-Launch-Scope-Build-Plan.md) | Phase 7.2 MVP Launch scope + build tracker |
| [Mvp-Launch-Technical-Design.md](./Mvp-Launch-Technical-Design.md) | Phase 7.2 APIs, Studio bridge, measurement |
