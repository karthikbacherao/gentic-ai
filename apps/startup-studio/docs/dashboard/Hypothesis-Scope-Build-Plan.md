# Problem/Solution Hypothesis & Business Model (Phase 5) — Scope & Build Plan

**Stage:** Dashboard Tab — Problem/Solution Hypothesis + Lean Canvas  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
**Prerequisite:** Locked `Phase_4_Problem_Validation_Master_Artifact`  
**Status:** MVP complete — H0–H4 done (incl. H4.1 scripted path tests)  
**Last status update:** 2026-11-14  
**UI pattern:** Explainer → Process → Result; **clickable Ash Maurya Lean Canvas** (9 cards → detail drawer)  
**Tables:** Experimentation / XYZ hypothesis / pain→feature / RAT ledger  
**Audience:** First-time founders — falsifiable solution + bootstrapped business model before pretotype build

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

**Illustrative domain note:** CRE lease-abstraction tables in this doc are **examples** from a sample Phase 4 lock. Runtime drafts must be **domain-agnostic** from the founder’s Phase 1–4 artifacts.

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline** | After Problem Validation → before Customer Validation (Landing / Fake Door). Phase 4 lock → Hypothesis active; Phase 5 lock → Pretotyping unlocks. |
| 2 | **Nav** | `Hypothesis` → `/hypothesis` (`stageId: hypothesis`). Product title: **Problem/Solution Hypothesis**. |
| 3 | **Modules** | Two product modules in **one sequential stepper** (3 sections): (5.1) Hypothesis Formulation → (5.2) Lean Canvas + Moats → (5.3) RAT Ledger + Phase 6 gate. |
| 4 | **Default hypothesis pathway** | **A1:** Strategyzer VPC pain/gain mapping + Alberto Savoia **XYZ** numerical hypothesis (Techstars / Stanford). Overridable to A2/A3; A4 disqualified for bootstrapped track by default. |
| 5 | **Default business pathway** | **B1:** Ash Maurya **Lean Canvas** + NFX immediate/long moat stack. Overridable to B2/B3/B4. |
| 6 | **Lean Canvas UX** | Compact responsive **9-block Maurya cards**; click opens a **questionnaire below** the canvas (not a drawer). Card marks Done when questions complete; prefill from prior phases. |
| 7 | **Traceability** | Strategyzer VPC 1:1: every top Phase 4 friction **and** validated adoption anxiety gets its own pain-reliever row (typically 3–4); orphan features blocked; explicit v2 exclusions. |
| 8 | **XYZ handoff** | Master hypothesis + segment variants are structured for Phase 6 landing hero, CTAs, and conversion gates. |
| 9 | **RAT** | Categorized ledger (Solution vs Pricing/Unit Econ); lock **top 3** with Phase 6 experiment + pass criteria. |
| 10 | **Exit gate** | Pathways selected; XYZ locked; pain→feature 100% coverage; Lean Canvas locked; ≥3 RATs; Phase 4 guardrails acknowledged; `LOCK_IDE_TAB` remains true. |
| 11 | **CMS** | `src/cms/hypothesis.ts` + id maps for all founder-visible copy. |
| 12 | **Dual-layer** | Typed JSON source of truth; `executiveMemoMarkdown` derived. |
| 13 | **Immutability** | Block Validation revise once Hypothesis started. **Lock-forward only** in MVP (no Phase 5 reset control). |
| 14 | **No build theater** | No landing deploy, ad spend, or IDE unlock in Phase 5. |
| 15 | **Scaffold** | **Replace** prior `canvas → rat → vpc` scaffold/CMS/keys. No migration aliases. |
| 16 | **Pathway UX** | **Founder questionnaires** (plain English, large text boxes) per pathway A1–A3 and B1–B4; framework fields are the locked artifact. A4 disqualified on Bootstrapped track. |
| 17 | **Generation** | Model-backed, model-agnostic. **Selected pathway is passed** into generate (`?pathway=`). Button: “Prefill from previous phases”. |
| 18 | **Section screens** | Formulation/Canvas: **explainer → pathway → questionnaire → report**. RAT: **explainer → process → report**. Breadcrumbs under the section stepper. Reports call out master hypothesis; experiments in tables. |

---

## 1. Goal

Translate Phase 4 empirical evidence into:

1. A **falsifiable Problem/Solution Hypothesis** (XYZ + variants table).  
2. A **1:1 pain→feature** matrix (VPC discipline without orphan features).  
3. A **clickable Lean Canvas** with NFX moat breakdown.  
4. A **RAT ledger** ranked for Phase 6 painted-door / concierge / pricing tests.  
5. Locked **`Phase_5_Hypothesis_Business_Model_Artifact`** → unlocks Phase 6.

```
[INGESTED PHASE 1–4 LOCKED CONTEXT]
  Founder track · Validated ICPs · Frictions · Pricing baselines · Design partners
                                      │
          ┌───────────────────────────┴───────────────────────────┐
          ▼                                                       ▼
┌─────────────────────────────┐                 ┌─────────────────────────────┐
│ MODULE 5.1 HYPOTHESIS       │                 │ MODULE 5.2 BUSINESS MODEL   │
│ Pathway A* · Pain→Feature   │                 │ Pathway B* · Lean Canvas    │
│ XYZ Master + LP variants    │                 │ Moats · Key Metrics/Rev/Cost│
└──────────────┬──────────────┘                 └──────────────┬──────────────┘
               └──────────────────────┬────────────────────────┘
                                      ▼
                    RAT Ledger → Phase 5 Lock → Phase 6 Gateway
```

---

## 2. UX scope

### 2.1 Shell

- Same LaunchOS grey nav + AppBar.  
- Progress chip: `Problem/Solution Hypothesis · Section N of 3`.  
- Pretotyping+ locked until Phase 5 complete.

### 2.2 Sequential stepper

```
[ 1 Hypothesis Formulation ] → [ 2 Lean Canvas + Moats ] → [ 3 RAT + Exit Gate ]
         │                              │                           │
   Pathway→Matrix→XYZ            Clickable 9-block canvas     RAT tables→Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; canvas uses full readable width (~960–1100px) |
| Ahead lock | Section N+1 requires Section N lock |
| Tables | Dense MUI tables for pathways, pain→feature, XYZ variants, RATs |
| Canvas | Interactive Maurya grid; click card → side/bottom detail sheet |

### 2.3 Section summary

| # | Section | Explainer focus | Process | Result / artifact |
| --- | --- | --- | --- | --- |
| **1** | Hypothesis Formulation | Why XYZ + pathway choice | Select A*; edit pain→feature; lock XYZ + variants | `Stage_5_1_Hypothesis_Formulation_Artifact` |
| **2** | Lean Canvas + Moats | Maurya blocks + NFX moats | Clickable canvas edit; moat immediate/long; pathway B* | `Stage_5_2_Lean_Canvas_Business_Model_Artifact` |
| **3** | RAT + Exit Gate | Kill assumptions before build | Rank Solution + Pricing RATs; lock Top 3; gate | `Phase_5_Hypothesis_Business_Model_Artifact` |

---

## 3. Module 5.1 — Hypothesis Formulation

### 3.1 Accelerator hypothesis pathways

| Pathway | Core method | Best-fit | Default status |
| --- | --- | --- | --- |
| **A1: Strategyzer VPC + Savoia XYZ** | 1:1 pain reliever/gain creator + *“At least X% of Y will do Z”* | B2B workflow SaaS → fake-door conversion gates | **SELECTED (default)** |
| **A2: YC Hair-on-Fire / 10× wedge** | Single acute bottleneck; ≥10× speed/cost | Technical builders, single-loop tools | Override |
| **A3: HBS JTBD Switching Forces** | Push/pull vs habit + anxiety | Heavy incumbent / ERP replace | Override |
| **A4: Sequoia Future-Back** | 3–5 yr inflection narrative | Venture / Seed–A fundraising | **Disqualified** on Bootstrapped track |

**Default rationale (A1):** Phase 6 painted-door + deposit gates need numerical conversion targets and feature discipline under the 45-day build cap.

### 3.2 1:1 Pain-to-Feature Traceability Matrix

*(Illustrative CRE sample — replace at runtime from Phase 4 frictions.)*

| Phase 4 Pain / Anxiety ID | Quantified status-quo friction | MVP Pain Reliever / Gain Creator | Explicit v2 exclusion |
| --- | --- | --- | --- |
| **FRIC-01** Senior Rework Drag | 8–12 hrs/lease manual escalation/date checks | Automated lease term & clause extractor → structured schedule in **&lt;3 min** | Multi-language; full redlining |
| **FRIC-02** Legal BPO Cost & Latency | $350–$500/lease; 3–7 day wait | Batch deal-room ingestion (10–50 leases) ~**$25/lease** | Lender legal opinions; title/env reports |
| **FRIC-03** Legacy ERP Disconnect | 240 hrs/yr; ~$38k/yr CAM leakage | 1-click Yardi/MRI & Excel schema export | Live bi-directional on-prem API |
| **Anxiety** AI Hallucination | Distrust black-box legal summaries | Clickable PDF bounding-box citations | Autonomous tenant email negotiation |

**Product rules (Strategyzer VPC)**

- **1:1 mapping:** each locked matrix row is one verified Phase 4 friction **or** adoption anxiety → one MVP pain reliever.  
- Include validated adoption anxieties (e.g. hallucination fear) as first-class rows, not folded into another feature.  
- Typical beachhead lock: **3–4** rows (top pains + critical anxiety). Hard cap **5** rows for MVP.  
- Orphan features (no friction/anxiety ID) blocked at lock.

### 3.3 Master XYZ Hypothesis (`HYP-MASTER-05`)

Structured fields (not free prose only):

| Field | Content (illustrative) |
| --- | --- |
| Target beachhead ICP | Mid-market U.S. CRE; VP Asset Mgmt / Acquisitions / Controllers; 20+ leases |
| Trigger event | 10-day diligence batch, refinancing audit, or annual CAM recon |
| Status-quo problem | Manual Excel / BPO; $18.5k–$38k/yr leakage + fees |
| Solution mechanism | AI abstraction + citations + Yardi-ready export |
| Pricing anchor | $1,200/mo base (40 leases) + $25/overage; &gt;6× ROI vs BPO |
| **XYZ prediction** | ≥**12%** of targeted visitors submit work email + 3-question survey; ≥**20%** of qualified leads **or ≥5 design partners** commit **$1,000** refundable pilot deposit / paid LOI |

### 3.4 Segment variants (Phase 6 A/B table)

| Variant ID | Persona | Landing hero hook (Phase 4 language) | Primary CTA / gate |
| --- | --- | --- | --- |
| **HYP-VAR-A** (Primary) | Acquisitions & Asset Managers | Abstract 50 leases in 15 minutes… citations + Yardi export | Start 10-lease pilot ($1,000 deposit) |
| **HYP-VAR-B** (Secondary) | Controllers & OpEx | Stop losing $38k/yr in unbilled CAM… | Book 15-min CAM leakage audit |

---

## 4. Module 5.2 — Business Modeling & Moats

### 4.1 Business model pathways

| Pathway | Focus | Best-fit | Default status |
| --- | --- | --- | --- |
| **B1: Lean Canvas + NFX Moats** | Problem/Solution/Metrics/Unfair Advantage + RATs; early vs late moats | Bootstrapped / pre-PMF software | **SELECTED (default)** |
| **B2: Osterwalder BMC** | Key Partners/Activities/Resources | Ops-heavy / marketplace | Override |
| **B3: Sequoia unit economics** | TAM, NDR, CAC payback, $100M ARR path | Venture scale | Override |
| **B4: YC Default Alive** | Burn, WoW growth, ramen profitability | Ultra-short runway | Override |

**Default rationale (B1):** Vertical AI risks (1) unpaid features and (2) horizontal LLM commoditization — force Unfair Advantage + Pricing/Solution RATs before engineering.

### 4.2 Clickable Lean Canvas (Ash Maurya)

**Visual layout (desktop)** — classic Maurya proportions:

```
┌──────────┬──────────┬────────────────────┬──────────┬──────────┐
│ PROBLEM  │ SOLUTION │ UNIQUE VALUE PROP  │ UNFAIR   │ CUSTOMER │
│   (1)    │   (4)    │        (3)         │ ADV (9)  │ SEGS (2) │
├──────────┼──────────┤                    ├──────────┼──────────┤
│          │          │                    │          │          │
│ KEY METRICS (8)     │                    │ CHANNELS (5)        │
├─────────────────────┴────────────────────┴─────────────────────┤
│ COST STRUCTURE (7)              │ REVENUE STREAMS (6)          │
└─────────────────────────────────┴──────────────────────────────┘
```

| Interaction | Behavior |
| --- | --- |
| Card face | Title + 2–3 bullet teaser from draft |
| Click / keyboard | Opens **detail panel** (drawer on desktop, full-screen sheet on mobile) |
| Detail panel | Editable fields, evidence chips (Phase 4 friction IDs / quotes), “why this block” CMS tip |
| Selection | Only one card expanded; URL/hash optional `?block=problem` |
| Empty / weak | Amber “needs evidence” badge if block lacks Phase 4 citation |
| Lock | All 9 blocks non-empty; Solution respects Phase 4 guardrail chips |

**Block content (illustrative teasers)**

| # | Block | Teaser content |
| --- | --- | --- |
| 1 | Problem | Top 3 pains + existing alternatives |
| 2 | Customer Segments | Beachhead SAM + buying center + trigger |
| 3 | UVP | Single-sentence UVP + high-level concept |
| 4 | Solution | ≤3 MVP features from traceability matrix |
| 5 | Channels | Warm pool, outbound, free-tool wedge; no paid search until CAC payback &lt; 4 mo |
| 6 | Revenue Streams | $1,200/mo + $25/lease; enterprise v2 |
| 7 | Cost Structure | Infra ~$350/mo; COGS ~$1.20–$2.50/lease; GTM ~$250/mo |
| 8 | Key Metrics | AARRR: acquisition/activation/revenue/retention targets |
| 9 | Unfair Advantage | Immediate moats + long-run compounding moats |

### 4.3 Defensibility (Immediate vs Long-Run)

| Horizon | Moats (illustrative) |
| --- | --- |
| **Day 1–Mo 6** | Citation/trust UX; last-mile ERP schema formatting; domain edge-case ontology |
| **Mo 12–36+** | HITL correction data flywheel; system-of-record switching costs; cross-portfolio benchmarking network effects |

Shown as a two-column panel under the canvas (not inside a single card only).

---

## 5. Module 5.3 — RAT Ledger & Phase 6 Gate

### 5.1 Solution RATs

| ID | Assumption | Risk | Why it matters | Phase 6 experiment & pass |
| --- | --- | --- | --- | --- |
| **RAT-SOL-01** | Citations kill hallucination anxiety | CRITICAL | Else 10h savings UVP dies | Concierge with 10 DPs: review time **&lt;25 min**/lease |
| **RAT-SOL-02** | ≥97% field accuracy on dirty scans | HIGH | Pilot churn | Benchmark 25 redacted leases |
| **RAT-SOL-03** | CSV export beats live ERP API for v1 | MEDIUM | Live API breaks 45-day cap | ≥80% pilots import CSV into Yardi/MRI |

### 5.2 Pricing / unit-econ RATs

| ID | Assumption | Risk | Why it matters | Phase 6 experiment & pass |
| --- | --- | --- | --- | --- |
| **RAT-PRC-01** | $1k pilot deposit before full build | CRITICAL | Verbal WTP ≠ cash | Painted-door: **≥5** $1k deposits/LOIs |
| **RAT-PRC-02** | $1,200/mo hybrid vs pure per-lease | HIGH | MRR stability | A/B pricing: ≥60% pick $1,200 anchor |
| **RAT-PRC-03** | $1,200/mo within VP discretionary auth | HIGH | Runway vs procurement | Median close **≤21 days** |
| **RAT-PRC-04** | COGS ≤$2.50/lease | MEDIUM | Gross margin | P95 cost ≤$2.50 on test corpus |

**Lock rule:** Founder ranks by lethality; **Top 3** (any mix of SOL/PRC) required with instruments + pass criteria. Others → backlog.

### 5.3 Exit criteria

| Criterion | Threshold |
| --- | --- |
| Hypothesis pathway | Selected (default A1 or override) |
| XYZ master + ≥1 variant | Locked |
| Pain→feature coverage | 100% 1:1 for selected top frictions + validated anxieties (3–5 rows) |
| Business pathway | Selected (default B1 or override) |
| Lean Canvas | All 9 blocks locked |
| Moats | Immediate + long-run each ≥1 item |
| RAT Top 3 | Locked, falsifiable |
| Phase 4 guardrails | Acknowledged |
| IDE lock | Remains `true` |
| Phase 6 gateway | `UNLOCKED` |

---

## 6. Build plan

Estimated total: **~12–16 engineering days**.

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **H0.1** | CMS `hypothesis.ts` + ids; pathways/RAT/canvas copy | CMS | — | 1d | Done | Compiles |
| **H0.2** | `HypothesisSectionFlow` 3-section chrome | UI | H0.1 | 0.5d | Done | Gates without Phase 4 |
| **H0.3** | Zod: formulation / canvas / RAT / phase5 master | Data | — | 1–1.5d | Done | Fixtures parse |
| **H0.4** | Progress sync: Phase 4 → hypothesis; Phase 5 → pretotyping | Data | Existing sync | 0.5d | Done | Unlock works |
| **H0.5** | Ingest Phase 1–4 → context pack (ICPs, frictions, ACV, DPs, guardrails) | Memory | H0.3 | 1d | Done | Prefill domain-agnostic |
| **H1.1** | Pathway A* selector + default engine | UI/Engine | H0.5 | 1d | Done | A1 default; full A2/A3 forms |
| **H1.2** | Pain→feature matrix table + lock API | UI/API | H1.1 | 1.5d | Done | VPC 1:1 enforced |
| **H1.3** | XYZ master + variants table editor | UI/API | H1.2 | 1d | Done | `Stage_5_1` locked |
| **H2.1** | **Clickable Lean Canvas** grid + detail drawer | UI | H0.2 | 2–2.5d | Done | 9 cards; click→edit |
| **H2.2** | Pathway B* + moat panels + canvas draft/lock API | UI/API | H2.1, H1.3 | 1.5d | Done | B1–B4 full forms |
| **H3.1** | RAT dual tables (SOL/PRC) + Top 3 lock | UI/API | H2.2 | 1.5–2d | Done | Top 3 + instruments |
| **H3.2** | Exit gate + Phase 5 master + pretotyping unlock | Engine | H3.1 | 1d | Done | Server-enforced |
| **H4.1** | Unit + scripted path tests | QA | H1–H3 | 1d | Done | 21 green: path + scripted + sync-unlock + LeanCanvasBoard |

**MVP cut if timeboxed:** Canvas Sheet without fancy motion; charts optional. Do **not** drop alternate pathway forms or model-agnostic generate path.

---

## 7. Acceptance criteria

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Hypothesis unreachable until Phase 4 locked | Done |
| AC2 | Default pathways A1 + B1; full alternate forms for A2/A3 and B2–B4 | Done |
| AC3 | Pain→feature matrix locks with VPC 1:1 coverage (frictions + anxieties) | Done |
| AC4 | XYZ master + ≥1 LP variant locked for Phase 6 handoff | Done |
| AC5 | Lean Canvas is clickable 9-card Maurya layout with detail editing | Done |
| AC6 | Moats: immediate + long-run captured | Done |
| AC7 | Top 3 RATs locked with Phase 6 experiment + pass criteria | Done |
| AC8 | Phase 5 lock unlocks Pretotyping; IDE lock remains true | Done |
| AC9 | Runtime drafts use Phase 4 context — not hard-coded CRE copy | Done |

---

## 8. Out of scope

- Phase 6 landing deploy, ad spend, deposit collection SaaS  
- IDE / coding unlock  
- Live Osterwalder partner ecosystem modeling beyond override copy  
- Investor PDF export (future)  
- Multi-canvas parallel beachheads (future)

### 8.1 Future

| ID | Item |
| --- | --- |
| F1 | Auto-wire RAT instruments to live Phase 6 experiments |
| F2 | Multi-beachhead parallel canvases |
| F3 | Investor Lean Canvas PDF |
| F4 | Quote-level evidence citations on every canvas bullet |

---

## 9. References

- Technical design: [Hypothesis-Technical-Design.md](./Hypothesis-Technical-Design.md)  
- Upstream: [Problem-Validation-Scope-Build-Plan.md](./Problem-Validation-Scope-Build-Plan.md)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
