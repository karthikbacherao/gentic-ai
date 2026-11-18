# MVP Scoping & Scope Reduction (Phase 7.1) — Scope & Build Plan

**Stage:** Dashboard Tab — MVP Launch (Phase 7) · Module **7.1 Scope Reduction**  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md)  
**Prerequisite:** Locked `Phase_6_Pretotyping_Master_Artifact` (Phase 7 gateway `UNLOCKED`)  
**Status:** In progress — M0–M8 stub ship  
**Last status update:** 2026-11-17  
**UI pattern:** Explainer → Process → Outcome (report) per section; breadcrumbs under stepper; **pathway picker** (Hypothesis-style)  
**Tables:** Framework explainer · Pathway cards · Feature candidate matrix (Pri + Sev columns) · User journey · MoSCoW / effort · Master MVP PRD  
**Audience:** First-time founders — translate validated demand into the smallest cohesive product that delivers the core “Aha!” within a **100-credit / ~45-day** build budget

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

**Illustrative domain note:** CRE / LeasePulse feature tables in the product brief are **samples**. Runtime drafts must be **domain-agnostic** from the founder’s Phase 1–6 locked artifacts (Final ICPs, frictions, landing hooks, CR_High signals, RATs).

**Phase boundary:** This plan covers **7.1 MVP Scoping & Scope Reduction** only. **7.2 MVP Launch** (homepage → Studio agent build → soft-launch measurement) is specified in [Mvp-Launch-Scope-Build-Plan.md](./Mvp-Launch-Scope-Build-Plan.md).

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline** | After Phase 6 Pretotyping → before Soft Launch / engineering sprint. Phase 6 lock → MVP tab `active`; Phase 7.1 PRD lock → Soft Launch gateway (+ IDE only after explicit “Start build” — see open points). |
| 2 | **Nav** | `MVP Launch` → `/mvp` (`stageId: mvp`). In-page title: **MVP Scoping & Scope Reduction**. |
| 3 | **Modules (4 sections)** | (7.1.1) **Boundary + Pathway** → (7.1.2) **Pathway-driven Candidates + Journeys** → (7.1.3) **Ruthless Editor** → (7.1.4) **Editable MVP PRD** + lock. |
| 4 | **Section screens** | Every section: **explainer → process → outcome/report**. Breadcrumbs under the section stepper. |
| 5 | **Framework table in explainer** | Section **7.1.1 explainer** shows the five-framework table (YC · Kniberg · Ries · MoSCoW · Cagan) — same pattern as Pretotyping’s accelerator table. |
| 6 | **Pathways (S1–S4)** | Founder picks a scoping pathway; each has its own interactive refine format. **Default: S1 YC Wedge + Cap**. Overrides: S2 Kniberg Slice, S3 Ries/RAT Learning, S4 Cagan 4-Risk. Shared output schema → shared Ruthless Editor + PRD. |
| 7 | **Budget: credits ↔ days** | Founder has **100 credits ≈ 45 builder days** to scope the MVP. **Estimation unit = days** (`effortDays` on each feature). Internally persist **`effortCredits`** derived as `effortDays × (100/45)`. Meter shows days primary + credits secondary. |
| 8 | **Build cap** | Default budget **100 credits / 45 days**; Founder Fit / Ideation may tighten days (and thus credits). Server rejects Must-Have **software** totals above effective budget unless Concierge/WoZ reduces eng days. |
| 9 | **Pri / Sev columns** | Separate fields: `pri` (`P0`–`P3`) and `sev` (`Sev-1`–`Sev-4`). Not a combined `Pri/Sev` string. MoSCoW / target release stay separate. |
| 10 | **Persona guardrails** | Scope pushback adapts to founder archetype (Technical / Domain / Growth / Serial). |
| 11 | **Upstream inheritance** | Ingest Final ICPs, FRIC pains/triggers, adoption anxieties, landing hooks, CR_High winners, Top 3 RATs, Lean Canvas. Halt if Phase 6 master missing. |
| 12 | **Landing Page Promise Parity** | Phase 6 approved landing claims → default **Must-Have** unless founder demotes with rationale. |
| 13 | **Happy-path journeys** | Recommend **2** core workflows (5–7 steps); hard max **4**. S2 pathway leads with journeys; others still require journeys before PRD lock. |
| 14 | **Wizard-of-Oz / Concierge** | `deliveryMode`: `software` \| `concierge` \| `hybrid`. Concierge days/credits do **not** count against eng budget; listed as ops load. Hybrid counts **50%** of eng days toward budget. |
| 15 | **Interactive Ruthless Editor** | Shared across pathways: MoSCoW + effort sum → crack-check → promote/demote → lock. |
| 16 | **Editable PRD** | Multi-section editable JSON+markdown: overview, journeys, master feature table (`pri` + `sev` columns), NFR + telemetry. |
| 17 | **Domain agnostic** | No hard-coded CRE features at runtime. |
| 18 | **CMS** | `src/cms/mvp-scoping.ts` (+ pathway questionnaires). |
| 19 | **Dual-layer** | Typed JSON source of truth; derived PRD markdown / memo. |
| 20 | **Immutability** | Block Pretotyping revise once MVP scoping started. Lock-forward only (wipe script for demos). |
| 21 | **Generation** | Model-backed, model-agnostic. **Selected pathway passed into generate**. Prefill from prior phases; founder edits win. |
| 22 | **Traceability** | `FEAT-…` ← FRIC / anxiety / ICP / EXP / landing claim. `UJ-…` ↔ Final ICP roles. |
| 23 | **No build theater in 7.1** | No sprint tickets / schemas / LLM contracts as a hard gate. |
| 24 | **MVP Launch follow-on** | 7.2 specified separately — [Mvp-Launch-Scope-Build-Plan.md](./Mvp-Launch-Scope-Build-Plan.md). |

---

## 1. Goal

Translate locked Phase 4–6 evidence into:

1. A **calibrated MVP boundary** + **selected scoping pathway (S1–S4)**.  
2. A **pathway-shaped feature candidate matrix** + **happy-path user journeys**.  
3. A **ruthlessly reduced Must-Have set** within the **100-credit / ~45-day** budget.  
4. An **editable multi-section MVP PRD** locked as `Phase_7_1_Mvp_Scoping_Artifact`.

```
[LOCKED UPSTREAM: PHASES 4–6]
  FRIC · Anxieties · Final ICPs · Landing claims · CR_High · RATs · Lean Canvas
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│ 7.1.1 BOUNDARY + PATHWAY                                                  │
│ Explainer: 5-framework table → pick S1–S4 → wedge / cap / 4-risk calibrate│
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│ 7.1.2 PATHWAY-DRIVEN CANDIDATES + JOURNEYS                                │
│ S1 wedge-first · S2 journey-first · S3 RAT matrix · S4 4-risk scores      │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│ 7.1.3 RUTHLESS EDITOR (SHARED)                                            │
│ MoSCoW · credit/day meter · Crack-check · Concierge swaps                 │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│ 7.1.4 EDITABLE MVP PRD + LOCK                                             │
│ Overview · Journeys · Feature table (Pri | Sev) · NFR/telemetry           │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell

- Same LaunchOS grey nav + AppBar.  
- Progress chip: `MVP Scoping · Section N of 4`.  
- Persistent **budget meter**: `Must-Have: Xd / Cap Yd · Z / 100 credits`.

### 2.2 Sequential stepper

```
[ 1 Boundary + Pathway ] → [ 2 Candidates + Journeys ] → [ 3 Ruthless Editor ] → [ 4 MVP PRD ]
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; dense tables scroll horizontally |
| Ahead lock | Section N+1 requires Section N lock |
| Pathway sticky | Selected `pathwayId` carried into 7.1.2–7.1.4; changeable until 7.1.2 lock (warns on regenerate) |
| Estimation | Founders edit **days**; UI shows derived credits |
| Pri / Sev | Two columns in candidate + PRD tables |

### 2.3 Section summary

| # | Section | Explainer | Process | Outcome |
| --- | --- | --- | --- | --- |
| **1** | Boundary + Pathway | **Five-framework table** + why pathways exist | Pick S1–S4 → wedge / vertical-slice / learning goal → confirm credit↔day budget → 4-risk checklist | `Stage_7_1_1_Boundary_Calibration_Artifact` |
| **2** | Candidates + Journeys | Pathway-specific “how this format works” | Pathway interactive refine (see §3.2) → feature table + UJs | `Stage_7_1_2_Candidates_Journeys_Artifact` |
| **3** | Ruthless Editor | Landing-promise · anxiety killers · WoZ | MoSCoW + meter → crack-check → approve cuts | `Stage_7_1_3_Scope_Reduction_Artifact` |
| **4** | Editable MVP PRD | Release goals / non-goals | Edit PRD → validate budget → lock | `Phase_7_1_Mvp_Scoping_Artifact` |

---

## 3. Frameworks, pathways & budget

### 3.1 Explainer framework table (CMS — required in 7.1.1)

| Framework | MVP definition | Scoping error it prevents |
| --- | --- | --- |
| **YC hair-on-fire wedge + 30–45d / 100-credit cap** | Fastest loop for one acute bottleneck; do things that don’t scale | Platform sprawl; multi-module v1 |
| **Kniberg vertical slice** | End-to-end input→output vehicle from day 1 | Orphan engines with no usable UI/export |
| **Ries validated learning** | Smallest increment completing Build–Measure–Learn | Vanity features not testing remaining RATs |
| **MoSCoW ruthless editor** | Must / Should / Could / Won’t + explicit v2 backlog | Enterprise bloat before revenue |
| **Cagan 4 risks** | Value · Usability · Feasibility · Viability | Omitting trust killers or unit-econ breakers |

### 3.2 Scoping pathways (S1–S4)

| ID | Pathway | Default? | Interactive format (7.1.2) |
| --- | --- | --- | --- |
| **S1** | **YC Wedge + Cap** | **Yes** | Confirm wedge → seed Musts from landing promises → draft FEATs → attach journeys → prune until ≤ budget |
| **S2** | **Kniberg Vertical Slice** | No | Draft UJ-01/UJ-02 first (5–7 steps) → assign/create FEAT per step → fill glue gaps → then credit prune |
| **S3** | **Ries / RAT Learning** | No | RAT × feature coverage matrix → keep only rows that test Top 3 RATs or activation → then journeys + prune |
| **S4** | **Cagan 4-Risk Audit** | No | Score each candidate 1–5 on Value/Usability/Feasibility/Viability → keep high-scoring feasible set → MoSCoW + prune |

All pathways emit the same `FeatureCandidate[]` + `UserJourney[]` schema so 7.1.3–7.1.4 stay pathway-agnostic.

### 3.3 Credit ↔ day mapping (founder-facing copy)

> You have **100 credits** to scope this MVP. That budget maps to about **45 builder days**.  
> Estimate every feature in **days**. LaunchOS converts days → credits internally (`effortCredits = effortDays × 100/45`).

| Constant | Value |
| --- | --- |
| `DEFAULT_CREDIT_BUDGET` | `100` |
| `DEFAULT_DAY_CAP` | `45` |
| `CREDITS_PER_DAY` | `100/45` ≈ `2.222` |
| Estimation field | `effortDays` (founder edits) |
| Internal field | `effortCredits` (derived, persisted) |

**Meter copy example:** `Must-Have software: 28 days (≈ 62 credits) · Budget 45 days / 100 credits`

### 3.4 Persona scope pushback

| Archetype | Block / redirect in v1 |
| --- | --- |
| Technical | Premature infra — force **1 core UI/API loop** |
| Domain Insider | Legacy parity — **1 department workflow** |
| Growth / Hustler | Gamification / referral loops — protect activation |
| Serial / Portfolio | SAML SSO / admin hierarchies — defer until signed redline |

### 3.5 Ruthless Editor filters

1. Landing Page Promise Parity  
2. Wizard-of-Oz Before Code  
3. Protect Anxiety Killers  
4. Third-party primitives for glue  
5. Binary elimination (vendor cert / &lt;20% beachhead / needs historical multi-month data)

---

## 4. Data model (founder-facing)

### 4.1 Feature candidate row

| Field | Notes |
| --- | --- |
| `featId` | `FEAT-01…` |
| `name` | Short label |
| `upstreamIds` | FRIC / anxiety / ICP / EXP / landing claim |
| `valueSummary` | Customer + business value |
| `effortDays` | **Estimation unit** (integer eng days) |
| `effortCredits` | **Internal** — `effortDays × (100/45)`, rounded for display |
| `deliveryMode` | `software` \| `concierge` \| `hybrid` |
| `moscow` | `must` \| `should` \| `could` \| `wont` |
| `pri` | `P0` \| `P1` \| `P2` \| `P3` |
| `sev` | `Sev-1` \| `Sev-2` \| `Sev-3` \| `Sev-4` |
| `targetRelease` | `v1.0` \| `v1.1` \| `v2.0` |
| `journeyIds` | `UJ-…` |
| `riskScores?` | S4 only: value/usability/feasibility/viability 1–5 |
| `scopeSignal` | keep / challenge / cut |

### 4.2 User journey row

| Field | Notes |
| --- | --- |
| `ujId` | `UJ-01…` |
| `persona` / `icpId` / buying-center role | From Phase 6 |
| `trigger` | Entry context |
| `steps[]` | 5–7 steps; each links `featId` or `conciergeHandoff` |
| `ahaOutcome` | Core outcome |

### 4.3 Boundary calibration

| Field | Notes |
| --- | --- |
| `pathwayId` | `S1` \| `S2` \| `S3` \| `S4` |
| `wedgeStatement` | Hair-on-fire job |
| `verticalSliceStatement` | Input→output loop |
| `validatedLearningGoal` | What BML loop this MVP closes |
| `creditBudget` | Default 100 (may scale if day cap tightened) |
| `buildCapDays` | Default 45; Founder Fit may lower |
| `fourRisks` | Checklist + notes |
| `landingPromiseClaims[]` | From Phase 6 copy |
| `personaGuardrailsApplied[]` | Active pushbacks |

---

## 5. APIs (LaunchOS) — summary

| Method | Path | Purpose |
| --- | --- | --- |
| GET/PUT/POST | `/api/mvp/steps/boundary` | Pathway + calibration; POST locks 7.1.1 |
| GET/PUT/POST | `/api/mvp/steps/candidates` | Pathway-aware generate/save/lock |
| GET/PUT/POST | `/api/mvp/steps/ruthless-editor` | MoSCoW edits; crack-check; lock |
| GET/PUT/POST | `/api/mvp/steps/prd` | PRD edit + Phase 7.1 lock |
| GET | `/api/mvp/state` | Progress + artifacts |

Exact contracts: [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md).

---

## 6. Build plan

| ID | Work item | Owner | Depends | Est. | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| **M0** | Docs lock (this + tech) | Arch | — | 0.5d | Done | Pathways + credits + Pri/Sev |
| **M1** | CMS + pathway questionnaires + framework table copy | App | M0 | 0.5d | Done | |
| **M2** | Schemas (`pri`/`sev`, `effortDays`/`effortCredits`, `pathwayId`) + ingest | App | M0 | 1d | Done | |
| **M3** | Provider stub per pathway S1–S4 + crack-check | App | M2 | 2d | Done | Stub-first |
| **M4** | APIs + budget validation (days→credits) | App | M2–M3 | 2d | Done | |
| **M5** | UI: section flow, pathway picker, tables (Pri\|Sev), meter | App | M1, M4 | 3.5d | Done | |
| **M6** | Sync-unlock Phase 6 → mvp; 7.1 lock → Soft Launch gate | App | M4 | 0.5d | Done | |
| **M7** | Unit tests (pathways, credit math, Pri/Sev, scripted path) | App | M2–M4 | 1d | Done | |
| **M8** | Integration: S1 path generate → cut → PRD lock | App | M4–M5 | 1d | Done | |
| **M9** | Gemini provider (optional) | App | M3 | 1d | Done | Falls back to stub; `LAUNCHOS_MVP_PROVIDER` |

**Ship cut:** M0–M8 stub; M9 follow-on.

---

## 7. Acceptance criteria

| # | Criterion | Status |
| --- | --- | --- |
| AC1 | `/mvp` unlocks only after Phase 6 master lock | Done |
| AC2 | 7.1.1 explainer shows five-framework table | Done |
| AC3 | Pathway S1–S4 selectable; S1 default; pathway passed into generate | Done |
| AC4 | Features estimated in **days**; `effortCredits` derived + persisted | Done |
| AC5 | Budget meter: days + credits (100 ≈ 45d); lock blocked when over | Done |
| AC6 | Feature/PRD tables have separate **Pri** and **Sev** columns | Done |
| AC7 | Candidates/journeys domain-agnostic from Phase 4–6 | Done |
| AC8 | Landing-promise claims default Must-Have | Done |
| AC9 | Phase 7.1 lock writes master artifact + Soft Launch gateway | Done |
| AC10 | Unit + integration tests cover S1 scripted path + credit math | Done |

---

## 8. Non-goals (7.1)

- Building the customer product described by the PRD.  
- Soft Launch cohort ops (7.2).  
- Hard-gating eng backlog / schema / LLM contract export.  
- More than four scoping pathways.  
- Replacing painted-door / Studio landing infrastructure.

---

## 9. References

- [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) § Phase E  
- [Pretotyping-Scope-Build-Plan.md](./Pretotyping-Scope-Build-Plan.md)  
- [Hypothesis-Scope-Build-Plan.md](./Hypothesis-Scope-Build-Plan.md) (pathway UX precedent)  
- YC · Kniberg · Ries · MoSCoW · Cagan  

---

## 10. Open points (remaining)

| # | Question | Default |
| --- | --- | --- |
| O1 | IDE unlock timing | Explicit “Start build” after PRD lock |
| O2 | Require CR_High pass arm for 7.1? | Any Phase 6 lock; warn if none |
| O3 | Gemini in first ship? | Stub first |
| O4 | Persist `prdMarkdown` snapshot on lock? | Yes |
