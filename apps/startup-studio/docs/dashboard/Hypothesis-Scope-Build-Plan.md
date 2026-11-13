# Problem/Solution Hypothesis (Phase 5) — Scope & Build Plan

**Stage:** Dashboard Tab — Problem/Solution Hypothesis (Lean Canvas + VPC)  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
**Prerequisite:** Locked `Phase_4_Problem_Validation_Master_Artifact`  
**Status:** Draft — not started  
**Last status update:** 2026-11-13  
**UI pattern:** Same Founder Fit / Ideation / Market Research / Validation sequential stepper; each section = **Explainer → Process → Result**  
**Charts:** `@mui/x-charts` for RAT risk ranking bars / VPC coverage matrix  
**Audience:** First-time founders — turn validated pain into falsifiable solution hypotheses without building product

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline position** | Phase 5 sits **after Problem Validation** and **before** Customer Validation (Landing / Fake Door). Unlock: Phase 4 lock → Hypothesis active; Phase 5 lock → Pretotyping unlocks. |
| 2 | **Nav** | Existing side-nav item `Hypothesis` → `/hypothesis` (`stageId: hypothesis`). Product title in-app: **Problem/Solution Hypothesis**. Keep short nav label for now. |
| 3 | **UI shell** | Reuse `LaunchOsShell` + section flow. **3 sections** (Stages 1–3 below). |
| 4 | **Upstream inheritance** | Ingest Phase 4 beachheads, JTBD frictions, Four Forces, design-partner pool, solution guardrails (`phase5Handoff`); Phase 3 ACV/GTM hints; Phase 2 problem language. No re-run of interviews. |
| 5 | **Section pattern** | Explainer → Process → Result (typed JSON + optional memo). |
| 6 | **Lean Canvas** | Interactive **9-block** Ash Maurya Lean Canvas; agent drafts from Phase 4 evidence; founder edits before lock. |
| 7 | **RAT** | Extract assumptions from canvas; founder ranks risk × uncertainty; lock **top 3** as falsifiable Riskiest Assumption Tests with pass/fail criteria. |
| 8 | **VPC** | Strategyzer-style Value Proposition Canvas: customer profile (pains/gains/jobs from Phase 4) ↔ value map (pain relievers / gain creators / products). Require **1:1 traceability**: top 3 validated pains → ≤3 lightweight features. |
| 9 | **IDE lock** | `LOCK_IDE_TAB` remains **active** through Phase 5 (coding still gated until pretotype/MVP stages decide otherwise). |
| 10 | **Hard exit gate** | Lock Phase 5 only when: Lean Canvas locked, ≥3 RAT items with falsifiable criteria, VPC maps 100% of top-3 pains to features, solution guardrails from Phase 4 acknowledged. |
| 11 | **Dual-layer outputs** | Typed JSON source of truth; `executiveMemoMarkdown` derived. |
| 12 | **CMS** | `src/cms/hypothesis.ts` + id maps. |
| 13 | **Immutability** | Block Validation revise once Hypothesis started (explicit reset later if needed). |
| 14 | **No build theater** | Phase 5 produces hypotheses + test plan hooks for Phase 6 — **not** production code, landing deploy, or IDE unlock. |

---

## 1. Goal

Ship **Phase 5 Problem/Solution Hypothesis** so a founder who locked Problem Validation can:

1. Open `/hypothesis` (unlocked after Phase 4).
2. Complete a **3-section** sequential flow:
   - Interactive Lean Canvas (9 blocks)
   - Riskiest Assumption Test (RAT) prioritization
   - Value Proposition Canvas + hard exit gate
3. Produce a locked **`Phase_5_Problem_Solution_Hypothesis_Master_Artifact`**.
4. Unlock **Phase 6 Customer Validation (Pretotyping)** with ranked RATs, VPC matrix, and smoke-test handoff parameters.

```
[PHASE 4 LOCKED ARTIFACT]
  (Beachheads, JTBD frictions, Four Forces, design partners, solution guardrails)
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 1: INTERACTIVE LEAN CANVAS (9 BLOCKS)                                 │
│ • Prefills from Phase 4 beachheads + frictions + ACV/GTM hints              │
│ • Founder edits Problem, Customer Segments, UVP, Solution, Channels, …      │
│ • Locks typed Lean Canvas artifact                                          │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 2: RISKIEST ASSUMPTION TEST (RAT) PRIORITIZATION                      │
│ • Extracts assumptions from canvas blocks                                   │
│ • Founder ranks risk × uncertainty; locks Top 3 falsifiable tests           │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 3: VALUE PROPOSITION CANVAS + PHASE EXIT GATE                         │
│ • Maps Jobs / Pains / Gains ↔ Pain Relievers / Gain Creators / Features     │
│ • Enforces top-3 pain → ≤3 feature traceability                             │
│ • Hard gate → unlocks Phase 6 Pretotyping                                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell

- Same grey nav + AppBar.
- Hypothesis = `active` when unlocked; Pretotyping+ remain locked until Phase 5 completes.
- Progress chip: `Problem/Solution Hypothesis · Section N of 3`.

### 2.2 Sequential stepper

```
[ 1 Lean Canvas ] → [ 2 RAT Prioritization ] → [ 3 Value Prop + Exit Gate ]
        │                      │                           │
   Explainer→Edit→Lock    Explainer→Rank→Lock        Explainer→Map→Gate→Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; max ~960px (canvas grid may use full readable width) |
| Stage pills | Clickable for completed/prior sections |
| Ahead lock | Cannot enter Stage N+1 until Stage N artifact locked |
| CMS ids | Every control labeled + stable id |

---

## 3. Stage detail

### Stage 1 — Interactive Lean Canvas (9 Blocks)

#### Explainer

- A Lean Canvas forces one-page clarity: problem, segments, UVP, solution, channels, revenue, cost, metrics, unfair advantage.
- Prefer **evidence-backed** cells from Phase 4 over founder wishful thinking.

#### Process

- Agent drafts 9 blocks from Phase 4 master (+ Phase 3 pricing/GTM hints).
- Interactive editor (card grid / stacked on mobile) for:
  1. Problem  
  2. Customer Segments (validated beachheads)  
  3. Unique Value Proposition  
  4. Solution (lightweight — guardrail-aware)  
  5. Channels  
  6. Revenue Streams (ACV anchor)  
  7. Cost Structure  
  8. Key Metrics  
  9. Unfair Advantage  
- Surfaced Phase 4 guardrails (e.g. source-document citations, export-to-status-quo schema) as non-editable chips the Solution block must respect.
- Founder edits → Save draft → Lock.

#### Result

- Memo: one-paragraph canvas summary.
- Typed JSON: `Stage_5_1_Lean_Canvas_Artifact`.

---

### Stage 2 — Riskiest Assumption Test (RAT) Prioritization

#### Explainer

- Most canvases hide fatal assumptions. RAT surfaces the **riskiest unknown** before build.
- Each Top-3 assumption becomes a **falsifiable test** Phase 6 can run (smoke test, concierge, pricing CTA, etc.).

#### Process

- Extract candidate assumptions from Lean Canvas blocks (agent + rules).
- Founder rates each on **Impact if wrong** and **Current evidence** (or risk × uncertainty sliders).
- Rank and **lock Top 3** with:
  - Assumption statement  
  - Why it is risky  
  - Falsifiable hypothesis / pass-fail criterion  
  - Suggested Phase 6 instrument (`smoke_landing` \| `fake_door` \| `concierge` \| `pricing_cta` \| `waitlist`)  
- Remaining assumptions → backlog.

#### Result

- Memo: Top 3 RATs.
- Typed JSON: `Stage_5_2_Rat_Prioritization_Artifact`.

---

### Stage 3 — Value Proposition Canvas + Phase Exit Gate

#### Explainer

- Strategyzer VPC ensures features are hired for validated jobs/pains — not feature theater.
- Exit only when top validated pains have explicit lightweight feature mappings.

#### Process

**A. Customer Profile (left)** — Jobs, Pains, Gains prefilled from Phase 4 JTBD / interview evidence; founder confirms top 3 pains.

**B. Value Map (right)** — Pain Relievers, Gain Creators, Products & Services (≤3 lightweight features).

**C. Traceability matrix** — each of top 3 pains must map to ≥1 feature; no orphan features without a pain/gain link.

**D. Exit criteria**

| Criterion | Threshold |
| --- | --- |
| Lean Canvas | Locked |
| RAT Top 3 | Locked with falsifiable pass/fail each |
| VPC pain coverage | 100% of top-3 pains mapped |
| Feature budget | ≤3 lightweight features in MVP slice |
| Phase 4 guardrails | Acknowledged on solution/features |
| IDE lock | Remains projected `true` |

#### Result

- Exit verdict memo.
- Locked `Phase_5_Problem_Solution_Hypothesis_Master_Artifact` → unlock Pretotyping (`phase6Gateway`).

---

## 4. Build plan

Estimated total: **~10–14 engineering days**.

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **H0.1** | CMS `hypothesis.ts` + ids; replace Hypothesis placeholder | CMS / Nav | Phase 4 unlock | 0.5d | Not started | 3-section copy compiles |
| **H0.2** | `HypothesisSectionFlow` chrome | UI | H0.1 | 0.5d | Not started | Stepper gates without Phase 4 |
| **H0.3** | Artifact keys + zod (5.1 / 5.2 / Phase 5 master) | Data | — | 1d | Not started | Fixtures parse |
| **H0.4** | Progress: Phase 4 → hypothesis active; Phase 5 → pretotyping active | Data | Existing sync | 0.5d | Not started | Sync works |
| **H0.5** | Ingest Phase 4 (+3) → canvas/VPC context pack | Memory | H0.3 | 1d | Not started | Prefill from locked masters |
| **H1.1** | Lean Canvas UI + draft/lock API (stub generator) | UI/API | H0.2–H0.5 | 2d | Not started | `Stage_5_1` locked |
| **H2.1** | RAT extract + rank UI + lock API | UI/API | H1.1 | 1.5–2d | Not started | Top 3 RATs locked |
| **H3.1** | VPC editor + traceability matrix | UI | H2.1 | 2d | Not started | 100% top-3 pain coverage |
| **H3.2** | Exit-gate engine + Phase 5 master lock + Pretotyping unlock | Engine | H3.1 | 1d | Not started | Gate server-enforced |
| **H4.1** | Unit tests (RAT rank, VPC coverage, gate) + scripted path | QA | H1–H3 | 1d | Not started | Tests green |

**MVP cut if timeboxed:** Stub canvas/RAT/VPC generators; form-first VPC; skip fancy canvas drag layout; charts optional.

---

## 5. Acceptance criteria (Phase 5 MVP)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Hypothesis unreachable until Phase 4 locked | Not started |
| AC2 | Stage 1 locks editable 9-block Lean Canvas | Not started |
| AC3 | Stage 2 locks Top 3 RATs with falsifiable criteria | Not started |
| AC4 | Stage 3 VPC maps 100% of top-3 pains to ≤3 features | Not started |
| AC5 | Phase 5 lock unlocks Pretotyping; IDE lock remains true | Not started |
| AC6 | Dual-layer JSON + memo; CMS ids | Not started |
| AC7 | Solution/features respect Phase 4 mandatory guardrails chips | Not started |

---

## 6. Out of scope (this MVP)

- Production landing page / ad spend (Phase 6)
- IDE / coding unlock
- Full Strategyzer SaaS sync
- Multi-canvas A/B for sibling hypotheses in parallel
- Investor PDF export (future)

### 6.1 Future items

| ID | Future item |
| --- | --- |
| F1 | Multi-beachhead parallel canvases |
| F2 | Auto-link RAT instruments to live Phase 6 experiments |
| F3 | Collaborative canvas with advisors |
| F4 | Investor-ready Lean Canvas PDF export |
| F5 | Assumption evidence strength from interview quote citations |

---

## 7. References

- Technical design: [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
- Upstream: [Problem-Validation-Scope-Build-Plan.md](./Problem-Validation-Scope-Build-Plan.md)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
