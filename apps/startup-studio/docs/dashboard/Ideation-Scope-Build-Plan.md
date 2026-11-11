# Ideation (Phase 2) — Scope & Build Plan

**Stage:** Dashboard Tab 1 — Agentic Ideation & Problem Discovery  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Ideation-Technical-Design.md](./Ideation-Technical-Design.md)  
**Prerequisite:** Locked `Phase_1_Master_Artifact` with Ideation unlocked (Green/Yellow gate)  
**Status:** MVP implemented (I0–I5); polish/E2E optional  
**UI pattern:** Same Founder Fit sequential stepper; each section = explainer → form/tasks → diagnosis/report  
**Audience:** First-time / early founders — teach before asking

**Status legend:** `Not started` · `In progress` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Prerequisite** | Ideation nav unlocks only when Phase 1 is locked **and** gate ≠ red. Red remains locked with remediation on Founder Fit. |
| 2 | **UI shell** | Reuse `LaunchOsShell` + `SectionFlow` patterns (explainer → form → diagnosis/report). Five Ideation sections in one stepper. |
| 3 | **Phase 1 inheritance** | Stage 1 Ideation **ingests** Phase 1 master + workspace facts; founder confirms/edits boundary params only where allowed — no re-survey of Profile/Mindset/Capability. |
| 4 | **Frameworks (5)** | Unbundling & JTBD · Schlep Blindness · Tech Shift Arbitrage · Regulatory Shift · Value-Chain Friction — CMS explainer library per pathway. |
| 5 | **Research agent (MVP)** | Stage 3 is **model-agnostic**: UI/APIs talk to a `ResearchProvider` (plan → run → report → extract). **Default config** = Gemini Deep Research via Interactions API ([docs](https://aistudio.google.com/docs/deep-research?codelanguage=javascript)). Stub (and future vendors) plug in without product changes. |
| 6 | **Scoring privacy** | Triage weights/formulae run **server-side**. Dashboard shows outcomes (ranks, shortlist, insights) — not raw weight math (same policy as Founder Fit FMF). |
| 7 | **Artifacts** | Each Ideation section locks a typed artifact; Stage 5 locks `Phase_2_Master_Memory_Artifact` and unlocks Validation tab. |
| 8 | **CMS** | All founder-visible copy in `src/cms/ideation.ts` (+ id maps). |
| 9 | **Shortlist** | Min **1**, max **3** candidates. |
| 10 | **Freeform backlog** | Founder may add ideas outside agent/field tracks; cap **+5**; source `founder_freeform`. |
| 11 | **Phase 1 immutability** | Block Founder Fit edits once Ideation started; “reset Ideation” later if revise is needed. |
| 12 | **Interview target** | Default **3** for Validation handoff; may be raised from Founder Fit / Phase 1 results (`resolveInterviewTargetCount`). |
| 13 | **Research jobs** | Prisma `IdeationResearchJob` ships **with** the live `gemini_deep_research` adapter. |
| 14 | **Collaborative planning** | **Default off** (one-shot run); UI switch to enable when provider supports planning. |

---

## 1. Goal

Ship **Phase 2 Ideation** so a founder who completed Founder Fit can:

1. Open `/ideation` (unlocked).
2. Complete a **5-section** sequential flow.
3. Produce a locked **`Phase_2_Master_Memory_Artifact`** with 1–N falsifiable problem/solution hypotheses.
4. Unlock **Problem Validation** (Tab 2) with interview targets and tool unlocks.

Product intent: turn ideation from unconstrained brainstorming into a **boundary-constrained, data-driven search** that intercepts tarpit ideas, low-WTP buyers, and solution-first pitching.

---

## 2. UX scope

### 2.1 Shell (shared)

- Same grey nav + AppBar as Founder Fit.
- Ideation = `active` when unlocked; Validation+ remain locked until Phase 2 completes.
- Progress chip: `Ideation · Section N of 5`.

### 2.2 Sequential stepper (5 sections)

```
[ 1 Search Boundary ] → [ 2 Frameworks ] → [ 3 Discovery ] → [ 4 Triage ] → [ 5 Hypotheses ]
        │                     │                  │                │               │
   Explainer→Confirm     Explainer→Pick     Explainer→Tasks   Explainer→Score  Explainer→Matrices→Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; max ~880px content card (existing shell) |
| Order | Strict sequential; no skip-ahead |
| Screens | `explainer` → `form`/`tasks` → `diagnosis`/`report` (as needed) → Continue/Lock |
| Back / Continue | Same Founder Fit rules: Back never permanently disables Continue; scroll-to-top on page change |
| Stage pills | Clickable for completed/prior sections |
| Resume | Persist `{ sectionId, screen, pageCursor }` via stage progress |
| Complete | Section 5 Lock Phase 2 writes master artifact + unlocks Validation |

### 2.3 Section summary

| # | Section | Explainer focus | Process focus | Result / artifact |
| --- | --- | --- | --- | --- |
| **1** | Search Boundary | Tarpit ideas vs boundary-constrained search; ACV floor; 45-day build bound | Ingest Phase 1 → Opportunity Search Grid (confirm) | Locked `Ideation_Boundary_Spec` / `Stage_2_1_Search_Boundary_Artifact` |
| **2** | Framework Selection | Explainer library for 5 pathways (thesis, mental model, benchmark) | Agent recommendation + rationale → founder pick | Locked `Stage_2_2_Framework_Selection_Artifact` |
| **3** | Guided Discovery | Freeform → Framework questionnaire → Refine/flags → Research → Final | 5-stage discovery with tarpit flags + data-driven finals | `Stage_2_3_Raw_Problem_Backlog_Report` |
| **4** | Quantitative Triage | Multi-vector triage (public criteria; private weights) | Score backlog → visual rank → shortlist select | Locked `Stage_2_4_Problem_Triage_Artifact` |
| **5** | Hypothesis Gateway | Problem/solution matrices + falsifiable tests | Fill matrices for shortlisted ideas + TAM sanity | Locked `Phase_2_Master_Memory_Artifact` → unlock Validation |

### 2.4 Explainer visuals (MVP)

| Section | Primary visual | Notes |
| --- | --- | --- |
| 1 Boundary | Opportunity Search Grid table / parameter cards | Static teaching + live filled grid after ingest |
| 2 Frameworks | Pathway cards / library chooser preview | One card per framework; recommended badge |
| 3 Discovery | Dual-track flowchart (Field ‖ Agent → Backlog) | Same visual language as Founder Fit explainers |
| 4 Triage | Empty score bars / rank chart | Live bars + table after scoring |
| 5 Hypotheses | Empty problem/solution matrix template | Live matrices for each shortlisted candidate |

### 2.5 Pitfall interceptions (product)

| Pitfall | Interception stage |
| --- | --- |
| Tarpit / B2C / low-ACV chase | Stage 1 grid disqualifies categories |
| Unconstrained brainstorming | Stage 2 ties pathway to Phase 1 edge |
| Forced single framework | Stage 2 recommends but founder chooses |
| N=1 employer bias | Stage 3 pairs field notes with automated research report |
| Solution-first pitching | Stage 3 field prompts enforce past-behavior questions |
| Low-WTP / false urgency | Stage 4 triage + ACV filters |
| Vague UVP | Stage 5 mandatory matrix dimensions |

### 2.6 Scoring privacy (UI)

Founder-visible surfaces may show:

- Ranked candidates, composite outcomes, shortlist status, qualitative insights.

Founder-visible surfaces must **not** show:

- Exact triage weight vector (e.g. 35/25/25/15) or closed-form equation.
- Internal cutoffs that reveal calibration (same policy as Founder Fit verified-score weights).

Public frameworks (JTBD, Schlep Blindness, NFX tech-shift framing, Sequoia regulatory thesis, Lean value-chain) remain named in explainers.

---

## 3. Product scope by section

### Section 1 — Search Boundary Ingestion & Opportunity Grid

**Objective:** Lock non-negotiable search parameters from Phase 1.

| Area | Scope |
| --- | --- |
| Ingest | Phase 1 master: domain anchors, buyer class, venture archetype, edge, vulnerabilities, phase2 params (`searchBoundary`, `allowedBusinessModels`, `disqualifiedPaths`, `maxBuildDays`, mitigations) |
| Grid params | Target vertical · buyer tier · ACV floor · allowed models · stack wedge · max MVP days · disqualified categories |
| Founder actions | Review grid; confirm lock (limited edits only if Phase 1 left gaps — e.g. custom industry “other”) |
| Diagnosis | Opportunity Search Grid report (read-only after lock) |
| Output | `Stage_2_1_Search_Boundary_Artifact` with `search_boundary_unlocked: true` |

**MVP ACV floor default:** derive from buyer class / Phase 1 (e.g. mid-market → ≥ $10k). Exact mapping lives in technical design; UI shows floor as outcome, not formula.

### Section 2 — Framework Selection & Choice Engine

**Objective:** Activate one of five ideation pathways with agent rationale.

| Area | Scope |
| --- | --- |
| Library | CMS explainer per pathway: thesis · mental model · benchmark metric |
| Recommendation | Pure TS recommender from Phase 1 (archetype, gaps, tech tier, domain) → primary + secondary |
| Dialogue | Agent copy block with rationale; founder radio select (all 5) |
| Output | Selected framework · recommended · accepted boolean · activated prompt engine id |

### Section 3 — Guided Field Tasks & Automated Data Collection

**Objective:** Produce a high-signal raw problem backlog (target ~15–25 ideas MVP; demo may show 5–10).

| Area | Scope |
| --- | --- |
| Kickstart probes | 3+ boundary-grounded dynamic questions from Phase 1 + selected framework |
| Field tasks | Spreadsheet/manual audit · peer pain log (founder-entered) |
| Freeform ideas | Manual add outside agent/field tracks; capped (+5); tagged `founder_freeform` |
| Research agent UI | Task briefs (competitors / communities / regulatory / custom) → provider-agnostic research brief; editable targets & constraints |
| Planning | Switch **off by default**; when enabled and provider supports it: plan → refine/approve → execute |
| Run suite | Async research job via `ResearchProvider`; stream thoughts + poll status when supported; cancel supported |
| Synthesis | Cited `ResearchReport` stored; separate extract pass → typed backlog ideas (research agents may not return JSON) |
| Report | Raw Problem Backlog with source provenance + citation links from the research report |
| Output | `Stage_2_3_Raw_Problem_Backlog_Report` (draft until founder continues; lock on leave) |

**Default research config:** Provider `gemini_deep_research` → agent `deep-research-preview-04-2026` (depth `standard`); optional Max for depth `deep`. Stub for CI / no credentials. UI and artifacts identical across providers.

### Section 4 — Quantitative Triage & Problem Scoring

**Objective:** Rank backlog; founder shortlists candidates for Phase 3.

| Area | Scope |
| --- | --- |
| Vectors (internal) | Pain severity · Frequency · WTP/ACV · Founder fit |
| UI | Rank chart · scored table (criteria columns without weight %) · insights · multi-select shortlist |
| Actions | Select 1–3 candidates (CMS min/max) |
| Output | `Stage_2_4_Problem_Triage_Artifact` |

### Section 5 — Hypothesis Convergence & Phase 3 Gateway

**Objective:** Structure falsifiable hypotheses; lock Phase 2; unlock Validation.

| Area | Scope |
| --- | --- |
| Matrices | Per shortlisted idea: ICP · quantified pain · status quo · mechanism · UVP · ACV/model |
| TAM sanity | Lightweight bottom-up check (customers × ACV) — advisory, not hard block in MVP |
| Gate checklist | Boundary · framework · backlog · triage · matrices complete |
| Interview target | Default **3**; bump from Founder Fit / Phase 1 signals when warranted |
| Output | `Phase_2_Master_Memory_Artifact` + Validation unlock + interview target count + tool unlocks list |

---

## 4. Build plan

Estimated total: **~10–14 engineering days** (reusing Founder Fit shell, artifacts, workspace memory).

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **I0.1** | CMS `ideation.ts` + id maps; nav already points `/ideation` | CMS | — | 0.5d | Not started | Copy for 5 sections + explainers compile |
| **I0.2** | Replace Ideation placeholder with `IdeationSectionFlow` (5-step chrome) | UI | I0.1 | 0.5d | Not started | Stepper renders; locked gate still works |
| **I0.3** | Artifact keys + zod drafts for boundary / framework / backlog / triage / phase2 master | Data | — | 1d | Not started | Unit tests parse golden fixtures |
| **I0.4** | Progress bootstrap: when Ideation unlocks, `ideation=active`, sub-step `boundary` | Data | Phase 1 lock | 0.25d | Not started | State API returns ideation cursor |
| **I0.5** | Workspace fact projection from Phase 1 → ideation boundary defaults | Memory | I0.3 | 0.5d | Not started | Boundary form prefilled from master |
| **I1.1** | Section 1 UI: explainer + confirm grid + lock API | Ideation | I0.2–I0.5 | 1d | Not started | Boundary artifact locked |
| **I2.1** | Framework recommender (pure TS) + explainer library UI + select/lock | Ideation | I1.1 | 1–1.5d | Not started | Framework artifact locked; recommendation tested |
| **I3.1** | Section 3 probes + field task forms + backlog draft store | Ideation | I2.1 | 1–1.5d | Not started | Founder can add ≥3 field-sourced ideas |
| **I3.2** | `ResearchProvider` + stub + Prisma `IdeationResearchJob` + default `gemini_deep_research` adapter + poll/stream + planning switch (default off) | Agent | I3.1 | 1.5–2.5d | Not started | Stub + default provider complete a job; planning opt-in |
| **I3.2b** | Report → backlog idea extractor (zod) + citation mapping | Agent | I3.2 | 0.5–1d | Not started | Typed ideas appended with provenance |
| **I3.3** | Raw backlog report screen | UI | I3.1 | 0.5d | Not started | Provenance visible per idea |
| **I4.1** | Triage scorer (pure TS) + rank chart/table + shortlist lock | Ideation | I3.3 | 1–1.5d | Not started | Shortlist artifact; UI hides weights |
| **I5.1** | Hypothesis matrix forms + Phase 2 master lock + Validation unlock | Ideation | I4.1 | 1–1.5d | Not started | Validation tab unlocks |
| **I6.1** | State/resume API + tests (SectionFlow parity) | API | I1–I5 | 1d | Not started | Reload restores section/screen |
| **I6.2** | E2E happy path: Phase 1 demo → Ideation lock → Validation unlock | QA | I5.1 | 0.5–1d | Not started | Scripted path green |

**Suggested MVP cut if timeboxed:** Ship interface + stub first; wire Deep Research adapter + job table together; keep planning off (switch available); Max depth deferred; TAM sanity advisory-only; Validation unlock with placeholder tools list; interview target = 3 unless Founder Fit bumps it.

---

## 5. Acceptance criteria (Phase 2 MVP)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Ideation unreachable when Phase 1 red / incomplete | Not started |
| AC2 | Boundary grid derived from Phase 1 without re-asking Stage 1–4 surveys | Not started |
| AC3 | All 5 framework explainers readable before selection | Not started |
| AC4 | Agent recommendation shown with rationale; founder can override | Not started |
| AC5 | Dual-track discovery produces backlog with source tags | Not started |
| AC6 | Triage ranks candidates; founder shortlists ≥1 | Not started |
| AC7 | Each shortlisted idea has complete problem/solution matrix | Not started |
| AC8 | `Phase_2_Master_Memory_Artifact` locked once per completion cycle | Not started |
| AC9 | Validation tab unlocks after Phase 2 lock | Not started |
| AC10 | Scoring weights/formulae not shown in UI | Not started |
| AC11 | Desktop + mobile; labeled controls; CMS ids | Not started |

---

## 6. Out of scope (this MVP)

- Vendor-specific UI or APIs outside the `ResearchProvider` adapter layer
- Custom Function Calling tools on the default Deep Research adapter (unsupported; MCP later if needed)
- Relying on any research provider’s structured JSON as the sole backlog contract (always post-extract)
- Autonomous free-form chat that replaces the structured forms
- Multi-framework parallel execution (one active pathway at a time)
- Re-running Phase 1 from Ideation (redirect to Founder Fit revise flow later)
- Investor-facing export / PDF of Phase 2 master

---

## 7. References

- Stage definitions (product): this document §3 + source Phase 2 architecture brief  
- Technical design: [Ideation-Technical-Design.md](./Ideation-Technical-Design.md)  
- Founder Fit patterns: [Founder-Fit-Assessment-Scope-Build-Plan.md](./Founder-Fit-Assessment-Scope-Build-Plan.md) · [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md)  
- Phase 1 unlock payload: `buildPhase1Master().phase2` in `src/lib/founder-fit/scoring/phase1-master.ts`
