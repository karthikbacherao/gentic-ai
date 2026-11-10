# Founder Fit Assessment — Scope & Build Plan

**Stage:** Dashboard Tab 0 — first unlocked stage  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md)  
**Status:** MVP Tab 0 implemented (P0–P6 Done)  
**UI pattern:** Simple sequential stepper; each section = explainer → Next → questionnaire (single column)  
**Audience:** First-time / early founders — teach before asking

**Status legend:** `Not started` · `In progress` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Auth** | Tenant-scoped login, **gentic-starter style**; schema-scoped Postgres (`gentic_startup_studio`). Demo tenant + session cookie; not Platform API for MVP. |
| 2 | **File storage** | **Real Supabase Storage** (same pattern as Askable/knowledge-source `blob-storage.ts`: `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`, dedicated bucket e.g. `launchos-founder-uploads`). |
| 3 | **Resume/doc parse** | Reuse Askable-platform-style **quick-extract**: upload bytes → **Gemini Files API** extract → zod-structured founder profile (mirror Askable/knowledge-source `gemini-quick-extract` / ingest extract path). Editable mirror always; parse failure never blocks. |
| 4 | **Diagnosis UX** | **Third screen** after the form: `explainer` → `form` → **`diagnosis`** → Continue/Lock. |
| 5 | **Seed credentials** | `demo@gentic.in` / `demo-password` (tenant id e.g. `gentic-startup-studio` / `NEXT_PUBLIC_APP_TENANT_ID`). |
| 6 | **Scoring configs** | **Static CMS/config** weights and framework benchmarks (no live tuning UI in MVP). |

---

## 1. Goal

Ship the **Founder Fit Assessment** so a founder can:

1. Sign in (tenant-scoped).
2. Complete a 4-step horizontal stepper.
3. Produce locked stage artifacts culminating in **`Phase_1_Master_Artifact`**.
4. Unlock the next dashboard tab (Ideation), even if Ideation is a placeholder.

This stage covers dual profile ingestion, unscrapable baselines, HBS Rich vs King / venture scope, agent mode calibration, mindset anchors + dynamic probes, capability/Ikigai audit, and automated NFX FMF synthesis.

---

## 2. UX scope

### 2.1 Shell (shared)

- Grey side nav + AppBar, white body (gentic-studio pattern).
- Side nav lists all stages; only Founder Fit active; others locked.
- AppBar: brand, progress chip, user/tenant menu, logout.
- Login: gentic-starter style (`tenantId` + email + password).

### 2.2 Simple sequential stepper

All Founder Fit sections appear in one stepper, in order. Within each section: **explainer screen → Next → questionnaire**.

```
[ 1 Profile & Ambition ] → [ 2 Mindset & Archetype ] → [ 3 Capability & Passion ] → [ 4 FMF Synthesis ]
         │                         │                            │                         │
    Explainer→Form            Explainer→Form              Explainer→Form            Explainer→Form/Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column — no side-by-side panes |
| Section order | Strict sequential; no skipping ahead |
| Explainer | Teach first; only CTA is **Next** (optional Back to prior section) |
| Questionnaire | Shown after Next; validate before Continue to next section |
| Forward | Only when current questionnaire validation passes |
| Back | Allowed; edits invalidate downstream sections until re-confirmed |
| Resume | Persist section + screen (`explainer` \| `form` \| `diagnosis`); reload restores |
| Complete | Section 4 “Lock Phase 1” writes master artifact + unlocks Ideation (unless red-light) |

| Section | Explainer focus | Questionnaire focus |
| --- | --- | --- |
| 1 Profile | Why profile ingest + Rich vs King matters | Upload/links → mirror → baselines → governance → agent mode |
| 2 Mindset | Archetypes/biases in plain language | 5 anchors → dynamic probes |
| 3 Capability | Why verified scores + Ikigai matter | 6 self-evals → narratives → report acknowledge |
| 4 FMF | How NFX / 2×2 gates the next phase | 3 domain anchors → summary → Lock Phase 1 |

### 2.3 Explainer visuals (Stage 1)

Explainers are **text-first** for first-time founders, with **one teaching visual per section** (optional second on long explainers). No decorative stock art. Visuals are CMS-configured and rendered by shared components (see [MVP Design §2.0.1](./LaunchOS-Dashboard-MVP-Design.md#201-explainer-visuals)).

| Section | Primary visual | Purpose | MVP implementation |
| --- | --- | --- | --- |
| **1 Profile & Ambition** | **Rich vs King 2×2** (Control/Autonomy × Scale/Valuation) | Make governance tradeoff concrete before the forced-choice questions | Static CMS diagram component (`ExplainerDiagram` type `matrix_2x2`) with 4 labeled quadrants + short captions |
| **2 Mindset & Archetype** | **Archetype radar** (5 vectors: Tech / Domain / GTM / Trend / Mission) | Show what will be scored; reduce “personality test” confusion | Static outline radar (empty/equal axes) on explainer; **live filled radar** reappears on post-form summary using scores |
| **3 Capability & Passion** | **Venture Ikigai** (4 overlapping circles / simplified 4-box) | Frame why self-eval + passion narratives matter | Static CMS diagram (`ikigai`); optional small “score bands” legend (Superpower / Core / Gap) as secondary visual |
| **4 FMF Synthesis** | **Market × FMF 2×2** + compact **NFX 4-vector flow** | Preview how answers become a gate (Green/Yellow/Red) | Static empty 2×2 on explainer; after scoring, **same diagram with founder’s quadrant highlighted** on the form/summary screen |

**Explainer display rules**

| Rule | Detail |
| --- | --- |
| Placement | Below title / why-copy, above pitfalls + **Next** |
| Responsive | Full width of content column; SVG/CSS diagrams scale |
| A11y | Informative diagrams: `role="img"` + CMS `ariaLabel` / caption |
| Ids | e.g. `launchos-ff-profile-explainer-visual` |
| Non-goals (MVP) | Video, Lottie, photo heroes, interactive chart builders on the explainer screen |

### 2.3b Results / diagnosis displays (after questionnaires)

Each section ends with a **diagnosis screen** (or inline result block before Continue/Lock): same single-column layout, combining a **live visual** + **structured data panels**. Founder reviews → acknowledges / edits where allowed → Continue.

| Section | Result visual | Structured data panels | Actions |
| --- | --- | --- | --- |
| **1 Profile** | Optional mini Rich vs King mark showing chosen orientation | **Profile mirror** (3 editable bullets) · **Baseline summary** dl/key-value · **Governance chip row** (archetype, King/Rich, dilution) · **Agent mode chips** | Confirm mirror; Continue locks section |
| **2 Mindset** | **Filled archetype radar** + primary/secondary labels | **Vector score table** (5 rows, %) · **Bias callouts** (list) · **Guardrail chips** (attached constraints) | Acknowledge; Continue |
| **3 Capability** | **Horizontal score bars** (6 competencies) + band legend; small Ikigai reminder | **Superpowers / Core / Gaps** grouped lists · **Mitigation playbook** table (gap → channel) · **Ikigai synthesis** quotes (3 fields, truncated + expand) | Acknowledge report; Continue |
| **4 FMF** | **Highlighted Market × FMF 2×2** + **NFX bar/score row** (4 vectors + composite) | **FMF tier banner** (Strong/Moderate/Weak + color) · **Gate protocol** (Green/Yellow/Red copy) · **Phase 2 params** key-value (search boundary, disqualified paths, max build days) | Lock Phase 1 / remediation if Red |

**Structured panel formats (shared primitives)**

| Format | Use | Notes |
| --- | --- | --- |
| `StatBanner` | FMF tier, gate color | One headline + short blurb; stable id |
| `KeyValueList` | Baselines, governance, Phase 2 params | `<dl>` semantics; label/value ids |
| `BulletMirror` | Profile mirror | Editable text fields with labels |
| `ScoreTable` | Archetype vectors, NFX vectors | Columns: name · score · weight (optional) |
| `ScoreBars` | Competency 1–10 | Bar + numeric; band color |
| `GroupedList` | Superpowers / gaps / biases | Section headings + items |
| `ChipRow` | Guardrails, agent superpowers | Removable? No — read-only in MVP |
| `PlaybookTable` | Gap → mitigation channel | Responsive: stack rows on mobile |
| `Callout` | Red-light remediation | `role="alert"` when blocking |

**Result display rules**

| Rule | Detail |
| --- | --- |
| Order | Visual → StatBanner (if any) → structured panels → footer actions |
| Data source | Scorer output + committed/draft workspace facts — never hard-coded demos in prod |
| Responsive | Diagrams full-width; tables become stacked cards/`ScoreBars` under `md` |
| A11y | Every panel root has id; scores exposed as text not color-alone; tables have headers |
| Testability | Assert on labels (“Primary archetype”), roles, and stable ids (`…-diagnosis`, `…-score-tech`) |
| Print/share | Out of MVP |

CMS owns explainer + question copy + visual descriptors + diagnosis panel titles, plus **stable DOM id maps** for every control (same pattern as landing `launchOsIds`).

### 2.4 Responsive + form quality

| Area | Requirement |
| --- | --- |
| Desktop | Side nav + stepper + single-column section flow |
| Mobile | Drawer nav; compact stepper (“N of M”); full-width forms; large tap targets |
| Labels | Every control has a visible label (or aria-label for icon-only) |
| Ids | `founderFitIds` / `dashboardIds` in CMS — form, fields, errors, Next/Back/Continue/Lock, upload dropzone |
| Errors | Stable error ids + `aria-describedby` |
| Tests | Unit/component tests query by label/role/id — not CSS class or DOM order alone |

### 2.5 Persistence (product)

All collected answers and agent-derived fields persist to DB and feed **workspace memory** so later steps never re-ask resolved facts. See [MVP Design §9](./LaunchOS-Dashboard-MVP-Design.md#9-agent-workspace-memory--scale).

---

## 3. Product scope by step

### Step 1 — Profile & Ambition Engine

**Objective:** Dual profile signals, unscrapable baselines, Rich vs King, agent mode.

| Area | Scope |
| --- | --- |
| Orientation | CMS welcome script; dismissible after first view |
| Ingestion | Resume PDF/DOCX ≤10MB **and/or** LinkedIn / GitHub / Portfolio / X URLs |
| Requirement | Resume **or** ≥1 professional link |
| Mirror | 3-bullet Instant Profile Mirror; founder verifies/edits |
| Baselines (5) | Superpower · warm wedge · runway+commitment · validation budget · 24-mo execution log |
| Governance | Venture archetype · Rich vs King · dilution openness → `king_score` |
| Agent mode | Up to 2 superpowers · pushback intensity · derived workspace rules |
| Diagnosis | Profile result: mirror + key-value baselines + governance/agent chips (see §2.3b) |
| Output | Locked `Stage_1_Profile_Ambition_Artifact` |

### Step 2 — Mindset & Archetype Engine

**Objective:** Classify archetype; attach cognitive-bias guardrails.

| Area | Scope |
| --- | --- |
| Anchors (5) | Spark · pivot/persist · speed/perfection · $50k allocation · defensibility locus |
| Dynamic probes (5) | Generated from Stage 1 (tech/domain/commitment/pushback); always include zero-income resilience |
| Scoring | Tech / Domain / GTM / Trend / Mission vectors; primary + secondary archetype |
| Guardrails | e.g. `LOCK_IDE_TAB`, `MANDATE_OUT_OF_NETWORK`, `HIGH_INTENT_GATE`, … |
| Diagnosis | Filled radar + vector score table + bias list + guardrail chips (§2.3b) |
| Output | Locked `Stage_2_Mindset_Archetype_Artifact` |

### Step 3 — Capability & Passion Audit Engine

**Objective:** Verified competencies, Ikigai synthesis, gap mitigation report.

| Area | Scope |
| --- | --- |
| Self-eval (6) | Tech · GTM · Domain · Product/UX · Ops · Capital (1–5 each) |
| Verified score | Combine self + resume signals + framework benchmark → 1–10 |
| Bands | Superpower ≥8.5 · Core 6.5–8.4 · Gap &lt;6.5 |
| Ikigai (3) | Zero-capital problem · zero-income resilience · effortless work |
| Diagnosis | Score bars + Superpowers/Core/Gaps lists + mitigation playbook table + Ikigai excerpts (§2.3b) |
| Output | Locked `Stage_3_Capability_Passion_Artifact` |

### Step 4 — Automated FMF Synthesis & Gateway

**Objective:** Minimal new input; inherit Steps 1–3; lock Phase 1; unlock Ideation.

| Area | Scope |
| --- | --- |
| New inputs (3) | Broad industry · buyer class · primary value vector |
| Auto | NFX 4-vector · FMF % tier · 2×2 quadrant · Phase 2 search params |
| Diagnosis | Highlighted 2×2 + NFX scores + tier banner + gate copy + Phase 2 key-values (§2.3b) |
| Gates | Green/Yellow unlock Ideation (+ mitigations); Red blocks with remediation Callout |
| Output | Locked `Phase_1_Master_Artifact` |

Technical schemas, APIs, scorers, and Prisma models: see [MVP Design](./LaunchOS-Dashboard-MVP-Design.md) §§2–6.

---

## 4. Build plan

Estimated total: **~8–12 engineering days** (starter auth + studio shell reuse).

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **P0.1** | Tenant login / logout (starter-style) + protected `(dashboard)` layout; seed `demo@gentic.in` / `demo-password` | Auth | — | 0.5–1d | Done | Login works for demo tenant; unauth redirected |
| **P0.2** | `LaunchOsShell` grey nav/app bar; CMS nav with locked placeholders | Shell | P0.1 | 0.5d | Done | Studio-like chrome; locked tabs non-navigable |
| **P0.3** | Prisma progress/artifact/upload models + migration + demo seed | Data | — | 0.5–1d | Done | Tables in `gentic_startup_studio`; demo user can log in |
| **P0.4** | Bootstrap `FounderStageProgress` (`founder_fit=active`, others locked) | Data | P0.3 | 0.25d | Done | First login creates progress rows |
| **P0.5** | Empty Founder Fit page + stepper chrome (no step logic) | UI | P0.2 | 0.25d | Done | `/founder-fit` renders 4-step header |
| **P0.6** | Single-column `SectionFlow`: explainer→Next→form→diagnosis; responsive shell | UI | P0.2 | 0.5d | Done | Desktop + mobile (&lt; md drawer); sequential screens |
| **P0.6b** | CMS id maps (`dashboardIds`, `founderFitIds`) + labeled form primitives | UI / a11y | P0.6 | 0.5d | Done | All controls have id + label; sample test finds by label |
| **P0.6c** | Shared visuals + diagnosis primitives (`Matrix2x2`, `Radar`, `ScoreBars`, `StatBanner`, `KeyValueList`, …) | UI | P0.6 | 0.5–1d | Done | Story/fixture renders each panel type; responsive stack |
| **P0.7** | Workspace fact + event Prisma models; `project` / `context-pack` helpers | Memory | P0.3 | 0.5–1d | Done | Upsert fact by key; pack fetch by namespace indexed |
| **P1.1** | Stepper state machine + draft save/load API (projects draft facts) | Founder Fit | P0.4, P0.5, P0.7 | 0.5–1d | Done | Reload restores step + draft; draft facts readable |
| **P1.2** | Resume upload UI + **Supabase Storage** adapter (real bucket) | Step 1 | P1.1 | 0.5–1d | Done | File in Supabase; metadata in `FounderUpload` |
| **P1.3** | Baseline + Rich vs King + agent mode forms (CMS options) | Step 1 | P1.1 | 0.5–1d | Done | All required fields validate |
| **P1.4** | Profile diagnosis UI (mirror + KV + chips; manual-first) | Step 1 | P1.1, P0.6c | 0.5d | Done | Structured diagnosis before Continue; editable mirror |
| **P1.5** | Lock `stage_1_profile_ambition` on Step 1 complete + commit facts | Step 1 | P1.2–P1.4, P0.7 | 0.25d | Done | Artifact locked; `profile.*` / `agent.*` facts `committed` |
| **P2.1** | Gemini Files **quick-extract** (Askable/knowledge-source pattern) from Supabase blob | Step 1 | P1.2 | 0.5–1d | Done | Markdown/text extract on sample PDF/DOCX |
| **P2.2** | Structured profile JSON via LLM + zod; failure → editable empty mirror | Step 1 | P2.1 | 0.5–1d | Done | Parse never blocks progression |
| **P2.3** | Auto-fill Input 5 + mirror bullets from parse | Step 1 | P2.2 | 0.25d | Done | Verified fields pre-populate draft |
| **P3.1** | Five standard mindset anchors UI | Step 2 | P1.5 | 0.5d | Done | All anchors required to continue |
| **P3.2** | Dynamic probe rule engine + answer capture | Step 2 | P1.5 | 0.5–1d | Done | Probe set matches Stage 1 fixtures |
| **P3.3** | Archetype scorer + guardrail attachment | Step 2 | P3.1, P3.2 | 0.5d | Done | Unit tests pass on golden fixtures |
| **P3.4** | Mindset diagnosis UI (radar + score table + chips) + lock artifact | Step 2 | P3.3, P0.6c | 0.5d | Done | Diagnosis matches scorer output; artifact locked |
| **P4.1** | Six competency self-eval controls | Step 3 | P3.4 | 0.5d | Done | 1–5 captured per domain |
| **P4.2** | Resume signal heuristics + verified score formula | Step 3 | P4.1 | 0.5d | Done | Scores match documented formula in tests |
| **P4.3** | Capability diagnosis (score bars + grouped lists + playbook table) + Ikigai | Step 3 | P4.2, P0.6c | 0.5–1d | Done | Structured report + visual bars; acknowledge gated |
| **P4.4** | Lock `stage_3_capability_passion` | Step 3 | P4.3 | 0.25d | Done | Locked artifact written |
| **P5.1** | Domain anchor form (3 inputs) | Step 4 | P4.4 | 0.25d | Done | Only new inputs on Step 4 |
| **P5.2** | NFX + 2×2 + FMF tier modules | Step 4 | P5.1 | 0.5–1d | Done | Green/Yellow/Red paths covered by unit tests |
| **P5.2b** | FMF diagnosis UI (highlighted 2×2, NFX row, StatBanner, Phase 2 KV) | Step 4 | P5.2, P0.6c | 0.5d | Done | Live visual + structured panels before Lock |
| **P5.3** | Lock `phase_1_master` + unlock Ideation (or red-light block) | Step 4 | P5.2b | 0.5d | Done | Ideation `active` only on non-red; placeholder page reachable |
| **P5.4** | Red-light remediation Callout UX (domain revisit messaging) | Step 4 | P5.3 | 0.25d | Done | `role=alert` callout; Ideation stays locked |
| **P6.1** | Prerequisite enforcement on all founder-fit APIs | Hardening | P5.3 | 0.5d | Done | Out-of-order / locked-stage calls return 403/409 |
| **P6.2** | Unit tests: scorers, probe engine, artifact zod, fact projection, context pack | Hardening | P5.2, P0.7 | 0.5d | Done | CI-green fixture suite |
| **P6.3** | Component tests: explainer→form, stepper, login; queries by label/id | Hardening | P1.1, P0.1, P0.6, P0.6b | 0.5d | Done | Desktop + narrow viewport smoke; a11y-friendly selectors |
| **P6.4** | Env samples + README dashboard section | Docs | P5.3 | 0.25d | Done | Dev can run login → complete Tab 0 from README |

### Build plan rollup

| Phase | Theme | Items | Status |
| --- | --- | --- | --- |
| P0 | Foundations (auth, shell, sequential UI, a11y ids, visuals/diagnosis, memory) | P0.1–P0.7 (+ P0.6b/c) | Done |
| P1 | Stepper + Step 1 forms (manual-first) | P1.1–P1.5 | Done |
| P2 | Resume parse + mirror enrichment | P2.1–P2.3 | Done |
| P3 | Step 2 mindset & archetype | P3.1–P3.4 | Done |
| P4 | Step 3 capability & passion | P4.1–P4.4 | Done |
| P5 | Step 4 FMF + unlock | P5.1–P5.4 | Done |
| P6 | Hardening & docs | P6.1–P6.4 | Done |

Suggested order: **P0 → P1 → P2 → P3 → P4 → P5 → P6**.

---

## 5. Acceptance criteria (Tab 0)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Tenant login required for all founder-fit routes/APIs | Done |
| AC2 | Stepper cannot advance with invalid/incomplete step | Done |
| AC3 | Resume **or** links required for Step 1 | Done |
| AC4 | Each step writes draft; complete writes locked artifact **and** commits workspace facts | Done |
| AC4b | Later steps read prior answers via context pack / facts (no re-ask) | Done |
| AC4c | Each section: explainer → questionnaire → diagnosis (visual + structured panels) | Done |
| AC4d | Responsive: usable at desktop and mobile widths (drawer nav &lt; md) | Done |
| AC4e | All dashboard/login forms have stable ids + accessible labels; tests use label/role | Done |
| AC5 | Stage 2 probes depend on Stage 1 (rule engine tested) | Done |
| AC6 | Stage 3 scores use documented formula | Done |
| AC7 | Stage 4 inherits prior artifacts; only 3 new domain inputs | Done |
| AC8 | `Phase_1_Master_Artifact` locked once per completion cycle | Done |
| AC9 | Ideation unlocks only when master locked and gate ≠ red | Done |
| AC10 | Weak FMF / Graveyard shows remediation; Ideation stays locked | Done |
| AC11 | All founder-visible strings live in CMS | Done |

---

## 6. Risks & mitigations

| Risk | Mitigation | Status |
| --- | --- | --- |
| Resume parse quality | Always editable mirror; never block on parse failure | Done |
| LinkedIn scrape ToS / fragility | Capture URL only in MVP | Done |
| Over-scoped agent chat | Explicitly deferred | Done (scoped out) |
| Scoring feel “wrong” | Pure functions + golden fixtures; weights in CMS/config | Done |
| Auth divergence from Platform API | MVP locked to starter-style tenant auth; Platform adapter later if needed | Done (decided) |

---

## 7. Non-goals (this stage)

- Ideation → MVP tab functionality beyond unlock + placeholder  
- Live IDE lock enforcement (persist `LOCK_IDE_TAB` flag only)  
- Paid billing / multi-seat orgs  
- Native iOS/Android apps (responsive MUI web only)  

---

## 8. Document map

| Doc | Role |
| --- | --- |
| [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) | Product scope for full dashboard |
| **This file** | Founder Fit product scope + tabular build/acceptance tracker |
| [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md) | Technical design (APIs, Prisma, scorers) per stage/step |
