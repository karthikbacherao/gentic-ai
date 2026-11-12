# LaunchOS Dashboard — Product Scope

**App:** `apps/startup-studio` (LaunchOS)  
**Audience:** Founders validating Day 0 → MVP with an agent-native co-founder workspace  
**Status:** Draft for MVP planning  
**Related:** [Founder Fit Assessment — Scope & Build Plan](./Founder-Fit-Assessment-Scope-Build-Plan.md) · [MVP Technical Design](./LaunchOS-Dashboard-MVP-Design.md) · [Ideation — Scope & Build Plan](./Ideation-Scope-Build-Plan.md) · [Ideation — Technical Design](./Ideation-Technical-Design.md) · [Market Research — Scope & Build Plan](./Market-Research-Scope-Build-Plan.md) · [Market Research — Technical Design](./Market-Research-Technical-Design.md)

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
| 3 | Problem Validation | Mom Test / I-Corps interviews + JTBD | Market Research complete | Interview corpus + JTBD map |
| 4 | Problem/Solution Hypothesis | Lean Canvas + Value Prop Canvas | Validation complete | Ranked assumptions + VPC matrix |
| 5 | Prototyping & Pre-GTM | Smoke test + concierge/WoZ | Hypothesis complete | Demand + retention evidence |
| 6 | MVP Build & Launch | Scope cut + soft launch | Pre-GTM gates passed | MVP ship + activation/retention baseline |

> **Build focus:** Tab 0 (Founder Fit) and Tab 1 (Ideation) shipped/MVP. Tab 2 (Market Research) is next — see [Market Research Scope & Build Plan](./Market-Research-Scope-Build-Plan.md). Later tabs remain deferred placeholders.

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

### Phase B — Problem Validation *(dashboard tab 2)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **2.1 Customer Discovery Interviews** | Prove problem exists without pitching | NSF I-Corps / *The Mom Test* | 30–50 structured interviews; extract pain language | **>60%** organically raise the problem unprompted |
| **2.2 JTBD Mapping** | Understand functional + emotional job | Christensen JTBD (HBS) | Document current alternatives (incl. spreadsheets / ignore) | **≥3** critical friction points universally hated |

Stage gates from Founder Fit may raise interview minimums (e.g. 15 → 35) or mandate out-of-network share.

### Phase C — Problem/Solution Hypothesis *(dashboard tab 3)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **3.1 Lean Canvas** | Expose riskiest assumptions on one page | Ash Maurya Lean Canvas / Techstars | Draft canvas; rank assumptions high→low risk | Strict falsifiable hypothesis for **top 3** risks |
| **3.2 Value Proposition Design** | Map solution to pains/gains | Strategyzer VPC | Matrix: top 3 pains → 3 lightweight features | **100%** feature traceability to validated pain |

### Phase D — Prototyping & Pre-GTM *(dashboard tab 4)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **4.1 Painted Door / Smoke Test** | Test demand & WTP before building | Pretotyping (Savoia) / YC fake-it | Landing + pricing/access CTA; ads or warm outbound | **>10%** targeted visitor → waitlist/deposit (or higher-intent gate if GTM archetype) |
| **4.2 Concierge / Wizard of Oz** | Validate solution mechanics manually | Lean Startup | Manual fulfillment for small cohort | **>80%** retention/satisfaction over 2–4 week trial |

### Phase E — MVP Build & Launch *(dashboard tab 5)*

| Step | Objective | Framework | Action | Success metric |
| --- | --- | --- | --- | --- |
| **5.1 Scope Reduction** | Absolute minimum to prove core hypothesis | YC “do things that don’t scale” | Ruthlessly cut to single “Aha!” moment | Time-to-launch **30–45 days** from eng start (or tighter runway override) |
| **5.2 Soft Launch & Iteration** | Measure real engagement | Build–Measure–Learn | Hand-hold first 10–50 users; track DAU/WAU | Baseline activation + **>40% WAU** retention on core feature (14-day) |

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
… Phase B–E artifacts (deferred) …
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
| Later stages | `/ideation`, `/validation`, `/hypothesis`, `/pretotyping`, `/mvp` (locked until prerequisites) |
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
