# Pretotyping / Customer Validation (Phase 6) — Scope & Build Plan

**Stage:** Dashboard Tab — Pretotyping (Landing / Fake-Door Customer Validation)  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md)  
**Studio landing API:** [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md)  
**Prerequisite:** Locked `Phase_5_Hypothesis_Business_Model_Artifact`  
**Status:** MVP — **6.1 + 6.2 + 6.3 Painted Door** shipped (copy → Studio `/api/experiments-landing` dry-run → measure charts → Phase 6 lock)  
**Last status update:** 2026-11-16  
**UI pattern:** Explainer → Process → Outcome (report) per section; breadcrumbs under stepper  
**Tables:** Format A ICP matrix · Format B Final ICPs · Final ICP Hypotheses · Experiment methodology · Landing copy · Measurement funnel  
**Audience:** First-time founders — converge on 2–3 beachhead ICPs and falsifiable landing experiments before smoke-test deploy

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

**Illustrative domain note:** Aspiring-founder / DevTools examples in this doc are **samples**. Runtime drafts must be **domain-agnostic** from the founder’s Phase 1–5 locked artifacts.

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline** | After Phase 5 Hypothesis → before Phase 7 MVP. Phase 5 lock → Pretotyping active; Phase 6 lock → MVP unlocks. |
| 2 | **Nav** | `Pretotyping` → `/pretotyping` (`stageId: pretotyping`). Product title: **Pretotyping** (Customer Validation). |
| 3 | **Modules (3 sections)** | (6.1) **ICP Refinement & Final Hypothesis** → (6.2) **Landing Page Experimentation** → (6.3) **Painted Door Test** (copy → publish → measure → gate). **6.1–6.2 shipped; 6.3 next.** |
| 4 | **Section screens** | Every section: **explainer → process → outcome/report**. Breadcrumbs under the section stepper (same Hypothesis pattern). |
| 5 | **Explainer content** | Each explainer surfaces **why** the process works using the **Accelerator Frameworks & High-Signal ICP Design** table (YC, HXC/PMF, Aulet, Blank/I-Corps, Mom Test slicing, Moore/Dunford/Savoia). |
| 6 | **ICP portfolio sizing** | Agent drafts **4–6 macro** profiles → slices into **6–9** hierarchical sub-segment rows (Format A). Founder interactively converges to **K = 2–3** Final ICP candidates (Format B). |
| 7 | **K = 2–3 ceiling** | Statistical gate: Pass ≥12% signup vs Fail &lt;6% needs ~93–123 unique visitors/arm at 80% power. Cap parallel arms at 3 unless traffic budget ≥ 123 × K. |
| 8 | **Interactive refinement** | Not a static dump. Multi-step wizard: (1) Initial matrix → (2) Refine → (3) Beachhead scoring → (4) Final K lock. Tables for all matrices. |
| 9 | **One-line SDR definition** | Every row uses the **5-part formula**: Role/Tenure + Firmographic/Stage + Observable Stack/Spend + Trigger + Exclusion. Ban psychographics. |
| 10 | **Final hypothesis** | After Format B lock, generate **Final ICP Hypothesis** table (XYZ / H1–H0, messaging, IV/DV, N, Pass/Iterate/Fail) — one row per finalist. |
| 11 | **Section 6.2 scope** | Draft experiment pack → founder refine → lock **final experiment** (testable hypothesis + methodology + traffic plan). **No live page deploy or ad spend in 6.2.** |
| 12 | **Section 6.3 shape** | **Copy first** (generate → refine → approve), then **build/publish** experiment landing(s) with measurement events, then **track CR_High** and Pass/Iterate/Fail → Phase 6 master lock. |
| 21 | **Landing host architecture** | **Thin Studio Experiment Landing API** in `apps/gentic-studio` at **`/api/experiments-landing`** (not full product pipeline). LaunchOS owns copy + brief + measurement; Studio scaffolds, agent-builds, and publishes. Design + API spec: `apps/gentic-studio/docs/design-docs/Experiment-Landing-API.md`. |
| 22 | **Isolation** | **Path + UTM isolation** on a single published landing app is sufficient for MVP (1 Final ICP = 1 path/UTM arm). Block multi-ICP blend onto one undifferentiated page. Dedicated Vercel projects per ICP are out of scope for MVP. |
| 23 | **Anti-vanity measurement** | Instrument `page_view`, `cta_click`, `email_submit`, `survey_start`, `survey_complete` (+ ICP/HYP/EXP ids). CR_High = survey completes / unique visitors. Clicks alone never unlock MVP. |
| 24 | **Published app quality** | Each landing is a **published web app** with SEO (title/meta/OG/sitemap/robots), GEO (locale/hreflang when geo-bound), and AEO-friendly plain-language FAQ/answer blocks — still labeled Beta Waitlist / Concierge (no vaporware). |
| 25 | **Scaffold template** | Use monorepo package **`packages/mvp-app-template`** (lightweight Next landing template) — not full `gentic-starter` product surface. Studio Experiment Landing API scaffolds from this package. |
| 26 | **MVP delivery order** | Build **Studio `/api/experiments-landing` + publish path** in the same phase as LaunchOS copy/measure (no long-lived LaunchOS-direct agent bypass as the primary path). |
| 27 | **Event ingest auth** | Per-deploy **ingest token**; landings POST events to LaunchOS with `Authorization: Bearer <ingestToken>`. |
| 28 | **Sample-size gate** | **Hard gate** on playbook N (unique visitors) before Pass/Iterate/Fail unlock; **test bypass** flag allowed (demo/QA only, audited). |
| 29 | **Waitlist email PII** | Store **reversible encrypted** emails (LaunchOS at-rest encryption + blind index for lookup); decrypt only for founder follow-up. |
| 30 | **Qualitative follow-ups** | Phase 6 lock requires founder-logged **N ≥ 3** 48h follow-ups (manual MVP), unless test bypass. |
| 31 | **Measurement UI** | Measure step shows results with **charts + tables** (funnel chart per arm, CR_High/signup comparison chart across arms, sortable results table, qualitative follow-up table). Prefer MUI X Charts + table patterns already used in `packages/ui`. |
| 13 | **Page isolation rule** | 1 Final ICP ID = 1 isolated **path + UTM** arm on the published experiment app. Block multi-ICP blend onto one generic page. |
| 14 | **Upstream inheritance** | Ingest Phase 1–5: runway/guardrails, problem space, TAM/WTP, Mom Test + JTBD, Lean Canvas + Top 3 RATs + XYZ. Halt if missing. |
| 15 | **CMS** | `src/cms/pretotyping.ts` (+ questionnaires/copy maps) for all founder-visible strings. |
| 16 | **Dual-layer** | Typed JSON source of truth; `executiveMemoMarkdown` derived. |
| 17 | **Immutability** | Block Hypothesis revise once Pretotyping started. **Lock-forward only** in MVP (reuse wipe script for demos). |
| 18 | **IDE lock** | `LOCK_IDE_TAB` remains true through 6.1–6.2 (and 6.3 until product says otherwise). |
| 19 | **Generation** | Model-backed, model-agnostic provider (stub + Gemini). Prefill from prior phases; founder edits win. |
| 20 | **Traceability IDs** | Immutable `ICP-[01..06][A..C].[1..3]` → `HYP-…` → future page/UTM/PostHog keys. |

---

## 1. Goal

Translate locked Phase 5 hypothesis + RATs into **experiment-ready beachheads**:

1. Interactively refine ICPs from macro → sub-segment → **2–3 Final ICPs** (Format B tables).  
2. Lock **Final ICP Hypotheses** wired to isolated landing experiments.  
3. Draft → refine → lock a **Landing Page Experiment Playbook** (methodology, messaging goals, sample size, gates) — without deploying yet.  
4. **Painted Door (6.3):** approve experiment copy → publish measurement-ready landing(s) → track CR_High → lock Phase 6 → unlock MVP.

```
[INGESTED PHASE 1–5 LOCKED CONTEXT]
  Guardrails · Beachheads · Mom Test · JTBD · XYZ · Lean Canvas · Top 3 RATs
                                      │
          ┌───────────────────────────┴───────────────────────────┐
          ▼                                                       ▼
┌─────────────────────────────┐                 ┌─────────────────────────────┐
│ MODULE 6.1 ICP REFINEMENT   │                 │ MODULE 6.2 LP EXPERIMENT    │
│ Format A → interactive      │ ──────────────► │ Draft → refine → final      │
│ refine → Format B (K=2–3)   │                 │ hypothesis + methodology    │
│ + Final ICP Hypotheses      │                 │ (no deploy yet)             │
└──────────────┬──────────────┘                 └──────────────┬──────────────┘
               └──────────────────────┬────────────────────────┘
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ MODULE 6.3 PAINTED DOOR                                                     │
│ Copy approve → Studio Experiment Landing build+publish → measure CR_High    │
│ → Phase 6 master → MVP gateway                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell

- Same LaunchOS grey nav + AppBar.  
- Progress chip: `Pretotyping · Section N of 3`.  
- MVP remains locked until Phase 6 complete (section 6.3).

### 2.2 Sequential stepper

```
[ 1 ICP Refinement & Final Hypothesis ] → [ 2 Landing Page Experimentation ] → [ 3 Painted Door ]
         │                                         │                                  │
   Explainer→Process→Outcome                Explainer→Process→Outcome          Deferred
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; tables scroll horizontally when dense (~960–1100px content width) |
| Ahead lock | Section N+1 requires Section N lock |
| Tables | Dense MUI tables for Format A/B, hypotheses, experiment plans |
| Interactive ICP | Multi-step process screens with agent challenges + founder answers (not one giant form) |

### 2.3 Section summary

| # | Section | Explainer focus | Process | Outcome / artifact |
| --- | --- | --- | --- | --- |
| **1** | ICP Refinement & Final Hypothesis | Accelerator ICP principles + why K=2–3 | Interactive 4-step refine → lock Format B + hypotheses | `Stage_6_1_Final_Icp_Hypothesis_Artifact` |
| **2** | Landing Page Experimentation | Dedicated pages vs DTR; power/N; anti-vanity | Draft experiment → refine → lock final methodology | `Stage_6_2_Landing_Experiment_Playbook_Artifact` |
| **3** | Painted Door Test | Why smoke tests + anti-vanity measurement | Copy → approve → build/publish → measure | `Phase_6_Pretotyping_Master_Artifact` |

---

## 3. Module 6.1 — ICP Refinement & Final Hypothesis

### 3.1 Explainer — Accelerator frameworks (founder-facing)

Show this table in the **explainer** so founders understand *why* the interactive process exists (not marketing personas — risk filters):

| Accelerator / Methodology | Core ICP & Segmentation Principle | What LaunchOS will force you to do |
| --- | --- | --- |
| **Y Combinator** (Graham, Seibel, Migicovsky, Alstromer) | Launch for a small number of users with “hair on fire” pain; prioritize active buyers already spending $ or hours on workarounds | Reject ICP rows lacking documented status-quo spend or verifiable workaround failures |
| **High-Expectation Customer / PMF Engine** (Supan & Vohra) | Target the most discerning buyer who feels the core benefit and influences peers | Build around discerning champions whose daily workflow matches the core benefit; track non-fit feedback separately |
| **Disciplined Entrepreneurship** (Aulet, MIT) | Narrow brainstormed segments to a homogeneous beachhead (Same Product, Same Sales Process, Word of Mouth); score on 8 criteria | Audit every sub-segment for homogeneity; score Aulet’s 8 before Final 2–3 selection |
| **Customer Archetype & Buying Center** (Blank / I-Corps) | Separate End User, Influencer, Recommender, Decision Maker, Economic Buyer, Saboteur | Require EB / Daily User / Influencer / Blocker tags on every ICP row |
| **Customer Slicing** (Fitzpatrick, Mom Test) | Slice until you know specifically who they are and where to find them | Block umbrella labels (“SMBs”, “early founders”) until watering holes + outbound filters are locked |
| **Positioning & Pretotyping** (Moore, Dunford, Savoia) | Dominate a beachhead; shared positioning; falsifiable XYZ + fake-door | Enforce SDR-ready one-line definition; bind every ICP to XYZ with pre-committed kill thresholds |

**Explainer callouts (short):**

- **Why 2–3 finals:** At ~500 visitors, K=3 keeps ~92%+ power on 12% vs 6%; K=6/9 underpowers and can kill good ICPs via noise.  
- **Granular &gt; broad pages:** Persona-targeted, plain-language pages outperform generic industry/jargon pages (vendor benchmarks — directional, not academic RCTs).  
- **Caveat:** Sean Ellis ~40% / HXC PMF scores are directional diagnostics — pair with retention and unit economics later.

### 3.2 Process — Interactive four-step refinement

| Step | Actor | Agent action | Founder input | Exit gate |
| --- | --- | --- | --- | --- |
| **1. Initial matrix** | Agent | Ingest Phases 1–5; draft Format A (4–6 macros → 6–9 sub-rows, 18 columns, hierarchical IDs) | Review rows; add overlooked niche; confirm domain-specific qualifier column | All required Format A cells populated |
| **2. Interactive refine** | Agent + Founder | Stress-test each row: (a) 30s SDR one-line, (b) zero psychographics, (c) EB/User/Inf/Blocker, (d) exact watering holes, (e) optional Selection / Elimination Criteria (mutually exclusive) | Answer challenges with Phase 4 evidence; edit Selection/Elimination Criteria | Rows marked refined |
| **3. Beachhead scoring** | Agent | Score 1–5 on Aulet’s 8 + Phase 4 pain confirmation %; show ranked shortlist | Adjust weights (fast cash vs adjacency) if needed | Ranked shortlist ready |
| **4. Final K = 2–3** | Founder (agent gated) | Enforce 2 ≤ K ≤ 3; check traffic N ≥ 93–123/arm; verify page isolation | Select 2–3 finalists; log elimination notes on dropped rows | **Format B locked** |

Then auto-advance (still in 6.1 process or immediate outcome draft):

| Step | Actor | Output |
| --- | --- | --- |
| **5. Final ICP Hypotheses** | Agent → Founder review | One hypothesis row per finalist (assumptions, H1/H0, messaging/CTA, IV/DV, N, Pass/Iterate/Fail, fatal risks) |

### 3.3 Format A — Initial Candidate ICP Matrix (18 columns)

| # | Column | Rule |
| --- | --- | --- |
| 1 | ICP Segment | Macro group + persona label |
| 2 | ICP ID | `ICP-[01..06][A..C].[1..3]` immutable |
| 3 | One-Line Strict ICP Definition | ≤45 words; 5-part SDR formula |
| 4 | Model | B2B \| B2C \| B2B2C \| Marketplace (one per row) |
| 5 | Industry / Vertical | Narrow enough for ads/directories |
| 6 | Geo | Match Phase 3 jurisdiction |
| 7 | Firmographic & Demographic Filters | Numeric/searchable bounds |
| 8 | Domain-Specific Qualifiers | Dynamic by vertical (not hardcoded founder-tooling) |
| 9 | Observable Prior Behavior | ≥2 verifiable actions (no psychographics) |
| 10 | Trigger Pain & Event | Quantified $ / hrs; separate from persona |
| 11 | Buying Center Mapping | EB, User, Inf, Blocker |
| 12 | Primary Channels & Sourcing Hooks | ≥2 exact named channels |
| 13 | Selection Criteria | ≥3 INCLUDE rules |
| 14 | Elimination Criteria | ≥3 EXCLUDE gates (mutually exclusive vs Include) |
| 15 | HXC & Aulet 8-Factor Score | 1.0–5.0 + rationale |
| 16 | Phase 4 Empirical Signal | Pain %, n, artifacts (or Unvalidated Slice) |
| 17 | Status | `CANDIDATE` \| `REFINED` \| `SELECTED_FINAL` \| `ELIMINATED` |
| 18 | Elimination / Merge Note | Required when dropped/merged |

### 3.4 Format B — Final Refined ICP Table (2–3 candidates)

Locked outcome table (11 attributes per finalist), shown as a **readable comparison table** (and optional transposed detail cards on mobile):

1. Locked ICP ID  
2. Segment + Sub-Segment  
3. One-Line Strict ICP Definition (SDR-ready)  
4. Model / Industry / Geo  
5. Firmographics & Domain Qualifiers  
6. Observable Prior Behavior  
7. Trigger Pain & Quantified Loss  
8. Buying Center Mapping  
9. Channels & Sourcing Hooks  
10. Selection Criteria  
11. Elimination Criteria

### 3.5 Final ICP Hypothesis Table (per finalist)

| Attribute | Required content |
| --- | --- |
| Hypothesis ID & hook | `HYP-…` tied to ICP ID |
| Assumptions A & B | Core behavioral / economic assumptions |
| Testable XYZ + H1 / H0 | Signup % + CR_High; null kill thresholds |
| Messaging goals, tone, CTA | Plain language; 5th–7th grade where appropriate |
| Methodology, IV & DV | Dedicated route or DTR; independent/dependent vars |
| Traffic & min N | Channels + 93–123 unique visitors/arm guidance |
| Pass / Iterate / Fail | Pass ≥12% signup & ≥7% CR_High; Iterate 6–11%; Fail &lt;6% |
| Fatal risks & qualitative guardrail | Anti-vanity: 3-question survey + 48h follow-ups |

**North Star (for later 6.3 measurement):**

\[
\mathrm{CR}_{High} = \frac{\text{Completed 3-question onboarding surveys}}{\text{Total unique landing page visitors}}
\]

### 3.6 Section 6.1 lock criteria

| Criterion | Threshold |
| --- | --- |
| Format A drafted | 6–9 rows with hierarchical IDs |
| Interactive audit | Surviving rows pass 5 checks |
| Final K | 2 ≤ K ≤ 3 Format B rows locked |
| Elimination notes | Present on all non-selected rows |
| Hypotheses | 1 complete row per finalist |
| Traffic sanity | Founder acknowledges N/arm guidance |
| IDE lock | Remains true |

Artifact: **`Stage_6_1_Final_Icp_Hypothesis_Artifact`**.

---

## 4. Module 6.2 — Landing Page Experimentation

### 4.1 Explainer — Experiment design principles

Founder-facing explainer should cover:

| Theme | Teaching point |
| --- | --- |
| **Dedicated page vs DTR** | UTM/DTR OK when same product, price, CTA (only nouns/hooks differ). **Separate routes** when model, proof artifact, or gate diverges. |
| **1 ICP = 1 experiment arm** | Prevents mixed traffic and fake-negative smoke tests. |
| **Anti-vanity** | Clicks alone are not truth (Savoia). Require CR_High survey + qualitative follow-up plan. |
| **Power & budget** | Show the K vs visitors/power table (1 / 2 / 3 / 6 / 9) so founders don’t over-split. |
| **Copy quality** | Concrete $/hr pain beats jargon; cite vendor readability correlation as directional. |

Reuse accelerator cues where useful (YC hair-on-fire buyers; Aulet same sales process; Dunford positioning clarity).

### 4.2 Process — Draft → refine → final experiment

| Step | Screen | What happens |
| --- | --- | --- |
| **1. Draft experiment pack** | Process | Agent generates per-finalist experiment draft from Format B + Final Hypotheses + Top 3 RATs: routes/UTMs, messaging outline, IV/DV, traffic mix, sample size, Pass/Iterate/Fail, risks |
| **2. Founder refine** | Process | Interactive edit: tone, CTA, channels, N targets, gate tweaks; agent challenges underpowered K or blended pages |
| **3. Lock final experiment** | Outcome | Readable **experiment methodology tables** (one section per ICP / HYP id); lock playbook artifact |

### 4.3 Experiment playbook table (per finalist)

| Column | Content |
| --- | --- |
| Experiment ID | e.g. `EXP-01A.1` ↔ `HYP-01A.1` / `ICP-01A.1` |
| Landing route / UTM plan | Dedicated path or approved DTR variant |
| Messaging outline | Hook, proof, CTA (not full page copy yet — that’s 6.3) |
| IV / DV | What varies; what is measured |
| Traffic acquisition | Named channels + rough mix |
| Min sample N | Per-arm target (93 / 123 guidance) |
| Pass / Iterate / Fail | Numeric gates aligned to hypothesis |
| RAT linkage | Which Top-3 RAT this arm primarily stresses |
| Risks & guardrails | Vaporware labeling, survey + 48h calls |

### 4.4 Section 6.2 lock criteria

| Criterion | Threshold |
| --- | --- |
| Coverage | Every Format B ICP has one experiment row |
| Isolation | No blended multi-ICP generic page plans |
| Falsifiability | H1/H0 + Pass/Iterate/Fail present |
| Anti-vanity | CR_High survey planned; qualitative follow-up noted |
| Power | K ≤ 3 or traffic commitment documented |
| Deploy | Explicitly **not** required for 6.2 lock |

Artifact: **`Stage_6_2_Landing_Experiment_Playbook_Artifact`**.

---

## 5. Module 6.3 — Painted Door Test

### 5.1 Architecture decision — Studio API vs LaunchOS-only agent

| Option | Verdict | Why |
| --- | --- | --- |
| **A. Full gentic-studio product pipeline** (intake → PRD → arch → implement → publish) | **No** | Overkill for smoke tests: multi-day stages, full `gentic-starter` product surface, platform login/migrations unrelated to CR_High experiments |
| **B. LaunchOS-only: prompt a Cursor agent ad hoc** | **No (MVP)** | Duplicates Studio glue; rejected in favor of shipping Studio API in-phase |
| **C. Thin Studio `/api/experiments-landing`** | **Yes — locked** | Reuse Cloud Agent + GitHub + Vercel; scaffold from **`packages/mvp-app-template`**; single create → build → publish contract |

**Locked decision:** LaunchOS owns **copy + brief + measurement**. Gentic Studio ships **`/api/experiments-landing`** that: (1) scaffolds from **`packages/mvp-app-template`**, (2) launches Cursor Cloud Agent with approved copy + event/ingest-token contract, (3) publishes to Vercel (path/UTM arms), (4) returns `appUrl` + status. Spec: [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md).

### 5.2 Explainer (founder-facing)

| Theme | Teaching point |
| --- | --- |
| **Painted door / fake door** | Test demand before building the product (Savoia / YC fake-it) |
| **Copy before code** | Approve hooks/CTA/survey before spending agent/build cycles |
| **Measurement &gt; vanity** | CR_High (3-question survey completes / unique visitors); 48h qualitative follow-ups |
| **Published experiment app** | Real URL with SEO basics; still labeled Beta Waitlist / Concierge |

### 5.3 Process — three process substeps (+ outcome)

```
explainer
  → process: copy          (generate → refine → approve per ICP/EXP)
  → process: build_publish (call Experiment Landing API / agent; wait for URL)
  → process: measure       (ingest events; show funnel; Pass/Iterate/Fail)
  → report                 (Phase 6 master + MVP unlock)
```

#### 5.3.1 Copy (generate → refine → approve)

| Step | Actor | Output |
| --- | --- | --- |
| Generate | Agent | Per Final ICP / EXP: hero, subhead, proof bullets, CTA, waitlist framing, 3-question CR_High survey copy, FAQ/AEO snippets, meta title/description |
| Refine | Founder | Edit tone/CTA; enforce plain language; keep Beta Waitlist / Concierge labeling |
| Approve | Founder | Lock `Stage_6_3_Landing_Copy_Artifact` (required before build) |

Copy must inherit 6.2 messaging outline + Format B one-liners + XYZ gates. **No deploy until copy approved.**

#### 5.3.2 Build & publish (measurement-ready page)

| Requirement | Spec |
| --- | --- |
| Input brief | Approved copy + EXP routes/UTMs + ICP/HYP ids + event schema + Pass/Iterate/Fail |
| Builder | Studio **`POST /api/experiments-landing`** → Cloud Agent → Vercel publish |
| Template | Monorepo **`packages/mvp-app-template`** (SEO/GEO/AEO + event client + waitlist form) |
| Events | `page_view`, `cta_click`, `email_submit`, `survey_start`, `survey_complete` with `tenantId`, `userId` (founder), `icpId`, `hypId`, `expId`, UTM params, **ingest token** |
| Isolation | **Path + UTM** arms on one published app (1 Final ICP = 1 path/UTM) |
| Output | `appUrl`, `vercelProjectId`, `ingestToken` ref, deploy status on pretotyping artifacts |

#### 5.3.3 Measure & gate

| Metric | Definition |
| --- | --- |
| Unique visitors | Distinct `page_view` visitors per EXP arm |
| Email capture % | `email_submit` / unique visitors |
| CR_High | `survey_complete` / unique visitors |
| Pass / Iterate / Fail | From locked 6.2 gates (default Pass ≥12% signup & ≥7% CR_High; Iterate 6–11%; Fail &lt;6%) |
| Sample N | **Hard gate**: unique visitors ≥ playbook N before verdict unlocks (unless `sampleGateBypass` for testing) |
| Waitlist email | Reversible **encrypted at rest** + blind index; decrypt for 48h follow-up only |
| Qualitative | Founder logs **≥ 3** 48h follow-ups before Phase 6 lock (unless test bypass) |

Server evaluates gate → lock `Phase_6_Pretotyping_Master_Artifact` → unlock MVP; `LOCK_IDE_TAB` remains true unless product later changes.

#### 5.3.4 Measurement results UI (charts + tables)

Founder-facing measure / outcome views must make the experiment readable at a glance — **not** a raw event dump.

| Surface | Viz | Purpose |
| --- | --- | --- |
| **Funnel (per arm)** | Horizontal / vertical funnel or stepped bar chart | `page_view` → `cta_click` → `email_submit` → `survey_start` → `survey_complete` drop-off |
| **Arm comparison** | Grouped bar chart | Signup % and CR_High side-by-side per Final ICP / EXP (threshold lines at Pass/Iterate/Fail) |
| **Sample progress** | Progress bar or gauge + table cell | Unique visitors vs playbook N; bypass badge when audited override is on |
| **Results table** | Sortable table (one row per arm) | Path/UTM, visitors, CTA rate, signup %, CR_High, sample met?, verdict chip |
| **Qualitative follow-ups** | Editable table | Contact (decrypted for founder), date, notes; count toward ≥3 |
| **Outcome report** | Compact table + summary chart | Locked funnel summary + Pass/Iterate/Fail narrative |

**CMS:** Chart titles, axis labels, empty states, and threshold legends live in `src/cms/pretotyping.ts`.  
**Components:** Prefer reusable chart/table wrappers in `packages/ui` (MUI X Charts / DataGrid or existing LaunchOS table patterns); keep `/pretotyping` page thin.

### 5.4 Section 6.3 lock criteria

| Criterion | Threshold |
| --- | --- |
| Copy | Approved for every Final ICP / EXP |
| Publish | ≥1 live `appUrl` with path/UTM arms for each Final ICP |
| Events | Measurement client + ingest token shipping required event names |
| Sample | Unique visitors ≥ playbook N **or** audited test bypass; funnel visible |
| Qualitative | ≥ 3 follow-ups logged **or** audited test bypass |
| Gate | Pass/Iterate/Fail computed; at least one arm Pass **or** explicit Iterate/Fail decision logged |
| IDE | Remains locked |
| MVP | Unlocks only on Phase 6 master lock |

Artifacts:

- `Stage_6_3_Landing_Copy_Artifact`  
- `Stage_6_3_Landing_Deploy_Artifact` (URLs, agent run ids, event endpoint config)  
- `Phase_6_Pretotyping_Master_Artifact`

---

## 6. Build plan

### 6.1 Shipped (6.1 + 6.2)

| ID | Work item | Status |
| --- | --- | --- |
| **P0.*–P2.*** | CMS, flow, schemas, APIs, ICP interactive refine, experiment playbook | Done |
| **P3.1** | Unit + scripted path tests for 6.1→6.2 | Done (extended to 6.3) |

### 6.2 Next (6.3 Painted Door)

Estimated: **~12–16 engineering days** (LaunchOS + Studio landing API).

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **P4.0** | Decision lock: Studio `/api/experiments-landing` + `mvp-app-template` + measurement defaults | Arch | — | 0.5d | Done (this doc) | Written in scope/tech + Studio design doc |
| **P4.1** | CMS + explainer for Painted Door; process substeps copy/build/measure | CMS/UI | 6.2 lock | 1d | Done | Explainer→process works |
| **P4.2** | Zod: landing copy, deploy, phase6 master + event schema + ingest token | Data | P4.0 | 1–1.5d | Done | Fixtures parse |
| **P4.3** | Generate/refine/approve copy UI + APIs (per EXP) | UI/API | P4.2 | 2d | Done | Copy approve before build |
| **P4.4** | Create/extend **`packages/mvp-app-template`** (SEO/GEO/AEO + event client + waitlist) | Template | P4.0 | 2–3d | Done | Scaffoldable package |
| **P4.5** | Studio **`/api/experiments-landing`** (create → agent build → Vercel publish → status) + design doc | Studio | P4.4 | 3–4d | Done | Dry-run default; live GitHub/agent/Vercel when credentials + `STUDIO_EXPERIMENT_LANDING_DRY_RUN=0` |
| **P4.6** | LaunchOS “Build landing” calls Studio API; stores deploy + ingest token refs | LaunchOS | P4.3, P4.5 | 1.5d | Done | URL in UI |
| **P4.7** | Event ingest (token auth) + encrypted email store + hard N gate (+ bypass) + **funnel charts + results tables** | LaunchOS/UI | P4.6 | 2–2.5d | Done | CR_High charts + table visible |
| **P4.8** | Phase 6 master lock (≥3 follow-ups) + MVP unlock sync | Engine | P4.7 | 1d | Done | MVP active; IDE locked |
| **P4.9** | Agent prompt pack + dry-run tests; wipe-demo-pretotyping extends 6.3 keys | QA | P4.5–P4.8 | 1–1.5d | Done | Scripted 6.1→6.3 path + sync-unlock + Studio scaffold/prompt tests; wipe clears ingest index + events |

**MVP cut if timeboxed:** Single ICP path/UTM arm first; dry-run Studio publish; do **not** drop copy-approve, ingest token, CR_High survey, or encrypted email store.

---

## 7. Acceptance criteria

### 7.1 Shipped (6.1 + 6.2)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Pretotyping unreachable until Phase 5 locked | Done |
| AC2 | Explainer shows Accelerator Frameworks table + K=2–3 rationale | Done |
| AC3 | Interactive refinement produces Format A → Format B (K=2–3) with elimination notes | Done |
| AC4 | Every Final ICP has SDR one-line + Selection/Elimination Criteria + buying center | Done |
| AC5 | Final ICP Hypothesis table locked per finalist | Done |
| AC6 | Experiment playbook covers each finalist with IV/DV, N, Pass/Iterate/Fail | Done |
| AC7 | Server rejects K&gt;3 without traffic exception flag | Done |
| AC8 | Server rejects blended multi-ICP single-page plans | Done |
| AC9 | 6.2 lock does **not** deploy pages or unlock IDE | Done |
| AC10 | Runtime drafts use Phase 1–5 context — not hard-coded sample ICPs | Done |

### 7.2 Painted Door (6.3)

| ID | Criterion | Status |
| --- | --- | --- |
| AC11 | Copy generate/refine/approve required before build | Done |
| AC12 | Published landing(s) include SEO meta + AEO FAQ block + waitlist framing | Done (template + brief) |
| AC13 | Required analytics events fire with ICP/HYP/EXP ids via **ingest token** | Done |
| AC14 | Measure UI shows **funnel chart**, **arm comparison chart**, and **sortable results table** (CR_High + signup + verdict) per path/UTM arm | Done |
| AC14b | Qualitative follow-ups rendered as an editable table; count ≥3 enforced on lock | Done |
| AC15 | Sample N is a **hard gate** with audited test bypass; ≥3 qualitative follow-ups | Done |
| AC16 | Waitlist emails stored **reversible encrypted** (+ blind index) | Done (reuse waitlist service) |
| AC17 | Phase 6 lock unlocks MVP; IDE remains locked | Done |
| AC18 | Publish goes through Studio **`/api/experiments-landing`** scaffolded from **`packages/mvp-app-template`** (not full product pipeline) | Done |

---

## 8. Out of scope (6.3 MVP)

- Running painted doors through **full** Studio intake → research → architecture → DB contract pipeline  
- Paid ad network automation / budget spend inside LaunchOS  
- Live deposit/Stripe collection (may be CTA copy only)  
- Multi-founder collaborative editing  
- Unlocking IDE / coding workspace  
- Investor PDF export  

### 8.1 Future

| ID | Item |
| --- | --- |
| F1 | Auto-wire Top 3 RATs to live experiment instruments |
| F2 | Dedicated Vercel project per ICP (beyond path/UTM) · DTR template library |
| F3 | In-product wipe/reset for pretotyping |
| F4 | Programmatic ad campaign stubs once CR_High ingest is stable |

---

## 9. References

- Technical design: [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md)  
- Upstream: [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
- Source playbook: Final ICP Architecture and Experimentation Playbook (agent instruction package)
