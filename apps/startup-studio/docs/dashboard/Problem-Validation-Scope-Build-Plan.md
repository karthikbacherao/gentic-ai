# Problem Validation (Phase 4) — Scope & Build Plan

**Stage:** Dashboard Tab — Unbiased Problem Validation  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
**Prerequisite:** Locked `Phase_3_Market_Sizing_Artifact` (Market Research complete) + Phase 1 / Phase 2 masters  
**Status:** MVP complete (Stages 1–4 + board charts + golden/scripted tests)  
**Last status update:** 2026-11-13  
**UI pattern:** Same Founder Fit / Ideation / Market Research sequential stepper; each section = **Explainer → Process → Result**  
**Charts:** `@mui/x-charts` for funnel rates, quality-gate pass bars, beachhead comparison  
**Audience:** First-time / early founders — teach Mom Test rigor before logging interviews

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline position** | Phase 4 sits **after Market Research** and **before** Problem/Solution Hypothesis (Lean Canvas). Unlock: Phase 3 lock → Validation active; Phase 4 lock → Hypothesis unlocks. |
| 2 | **Nav** | Existing side-nav item `Validation` → `/validation` (`stageId: validation`). Product title in-app: **Problem Validation**. |
| 3 | **Downstream rename (product)** | Full sequence after Phase 3: **Phase 4 Problem Validation** → **Phase 5 Problem/Solution Hypothesis (Lean Canvas)** → **Phase 6 Customer Validation (Landing / Fake Door)** → **Phase 7 MVP Build & Launch**. Nav labels may stay short (`Validation`, `Hypothesis`, `Pretotyping`, `MVP Launch`) until CMS rename pass. |
| 4 | **UI shell** | Reuse `LaunchOsShell` + `SectionFlow`. **4 sections** (Stages 1–4 below). |
| 5 | **Upstream inheritance** | Ingest Phase 1 guardrails (`LOCK_IDE_TAB`, `MANDATE_OUT_OF_NETWORK`, interview floors), Phase 2 shortlist hypotheses + buyer language, Phase 3 beachhead / ACV / JTBD pain themes / design-partner hints. No re-run of Founder Fit or Market Research. |
| 6 | **Section pattern** | Every stage: Explainer → Process → Result (locked typed JSON + optional memo). |
| 7 | **ICP count** | Agent proposes **6** candidate ICP personas; founder ranks/filters and **locks Top 5** for parallel experiments `E1`–`E5`. One reserve backlog segment. |
| 8 | **Mom Test rules (non-negotiable)** | (1) Past life/actions, never the idea. (2) Specifics in the past, not future opinions. (3) Founder talk ≤ 35%; extract hard `$` / `hr` anchors. |
| 9 | **Stage 3 MVP = Validation Board (manual funnel; no SaaS sync)** | **No** Apollo / LinkedIn Sales Nav / Instantly / Calendly / Fireflies / Otter connectors in MVP. Funnel counters remain founder-entered. Name the surface **Validation Board** (not “Experimentation Board”). |
| 10 | **Stage 3 quality gate (MVP)** | Per-interview compliance: structured checklist (talk-ratio band, no-pitch attestation, ≥1 hard anchor, network type) **plus** extract-backed evidence fields. Full diarization talk-ratio auditor from Fireflies-class connectors remains **future**. |
| 11 | **Interview upload mandatory (MVP)** | Every interview **requires** notes, transcript, or written summary (paste and/or file upload: `.txt`, `.md`, `.vtt`, `.docx`, `.pdf`). Interview cannot save/pass without ≥1 source text attachment. |
| 11b | **Extract → evidence row (MVP)** | On upload/paste, run extract agent to propose Mom Test evidence fields (past action, `$`/`hrs` anchors, workaround, quote, ICP fit hints). Founder reviews/edits before the row counts toward the gate. |
| 12 | **Hard exit gate** | Lock Phase 4 only when: quality-gated interviews meet floor, >50% out-of-network among passed, >60% unprompted pain among passed, ≥3 universal friction points + triggers, status-quo cost ≥ Phase 3 ACV anchor band, ≥3 workflow artifacts (required; no waiver). |
| 13 | **Economic pain check** | Gate passes if **either** aggregate extracted `$`/`hrs` (annualized) **or** founder-confirmed annual loss range meets Phase 3 ACV floor. |
| 14 | **Board after Stage 3 lock** | Founder may **keep adding interviews** after Validation Board lock / during Stage 4; rollups + exit gate recompute. Phase 4 master lock freezes the corpus. |
| 15 | **Kill / pivot reallocation** | On experiment `kill_pivot`, **auto-reallocate** remaining interview quota across active experiments (proportional to current ranks / open quotas); founder can override. |
| 16 | **Nav labels** | Keep short CMS labels (`Validation`, `Hypothesis`, `Pretotyping`, `MVP Launch`) for this build; rename later as needed. |
| 17 | **Source input UX** | Always offer **paste text** alongside file upload. If `.docx`/`.pdf` parse fails → fail closed with clear CTA to paste text instead. |
| 18 | **Dual-layer outputs** | Typed JSON is source of truth; `executiveMemoMarkdown` derived. |
| 19 | **CMS** | All founder-visible copy in `src/cms/problem-validation.ts` (or `validation.ts`) + id maps. |
| 20 | **Immutability** | Block Market Research revise once Validation started; explicit reset later if needed. |
| 21 | **IDE lock** | `LOCK_IDE_TAB` remains active through Phase 4 (and into Phase 5 until product decides otherwise). |
| 22 | **Domain examples** | CRE lease-abstraction tables in this doc are **illustrative**. Runtime ICP generation must be hypothesis/domain-agnostic from Phase 2/3 context. |
| 23 | **Charts** | Funnel conversion bars, quality pass rates, beachhead pain comparison via `@mui/x-charts`. |

---

## 1. Goal

Ship **Phase 4 Unbiased Problem Validation** so a founder who locked Market Research can:

1. Open `/validation` (unlocked after Phase 3).
2. Complete a **4-section** sequential flow:
   - ICP hypothesis builder & Top-5 prioritization
   - Discovery playbook (outreach + Mom Test scripts)
   - **Validation Board** (manual interview + funnel tracking)
   - JTBD / status-quo synthesis + hard exit gate
3. Produce a locked **`Phase_4_Problem_Validation_Master_Artifact`**.
4. Unlock **Phase 5 Hypothesis / Lean Canvas** with beachheads, friction map, design-partner pool, and solution guardrails.

Product intent: treat discovery as **falsifiable experiments**, not informal chats — without CRM/calendar SaaS sync in MVP, but **with mandatory interview notes/transcript upload and extract-backed Mom Test evidence rows**.

```
[PHASE 1, 2 & 3 LOCKED ARTIFACTS]
  (Founder Guardrails, Problem Hypotheses, Bottom-Up Market Sizing & Spend Baselines)
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 1: ICP HYPOTHESIS BUILDER & PRIORITIZATION                            │
│ • Generates 6 candidate ICP personas with observable behaviors & hypotheses │
│ • Founder ranks, allocates quotas & locks Top 5 (E1–E5)                     │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 2: CUSTOMER DISCOVERY ENGINE (OUTREACH + MOM TEST SCRIPTS)            │
│ • Drafts tailored Mom Test scripts & interview rules for Top 5              │
│ • Configures multi-touch cadences & conversion targets (manual execution)   │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 3: VALIDATION BOARD (MANUAL FUNNEL; MANDATORY INTERVIEW UPLOADS)      │
│ • Founder logs outreach funnel metrics by hand (no SaaS connectors)         │
│ • Every interview requires notes/transcript/summary upload or paste         │
│ • Extract agent → Mom Test evidence row; founder confirms + quality checklist│
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 4: STATUS-QUO / JTBD MAP & PHASE EXIT GATE                            │
│ • Maps workarounds across Functional / Emotional / Social JTBD              │
│ • Isolates ≥3 universal friction points & switching triggers                │
│ • Hard gate → unlocks Phase 5 Lean Canvas                                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell (shared)

- Same grey nav + AppBar as prior stages.
- Validation = `active` when unlocked; Hypothesis+ remain locked until Phase 4 completes.
- Progress chip: `Problem Validation · Section N of 4`.

### 2.2 Sequential stepper (4 sections)

```
[ 1 ICP Segments ] → [ 2 Discovery Playbook ] → [ 3 Validation Board ] → [ 4 JTBD Exit Gate ]
        │                      │                         │                        │
   Explainer→Rank→Lock    Explainer→Scripts      Explainer→Manual log      Explainer→Gate→Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; max ~880px (board tables may use readable full width) |
| Stage pills | Clickable for completed/prior sections |
| Ahead lock | Cannot enter Stage N+1 until Stage N artifact locked |
| CMS ids | Every control labeled + stable id |

---

## 3. Stage detail

### Stage 1 — Interactive ICP Hypothesis Builder & Prioritization

#### Explainer

- Vague demographics fail; ICPs need **observable prior behavior**, **trigger events**, and **buying-center authority**.
- Agent proposes **6** candidate personas + falsifiable problem hypotheses from Phase 2/3.
- Guardrails surfaced: `LOCK_IDE_TAB`, `MANDATE_OUT_OF_NETWORK` (≥50% cold interviews among passed).

#### Process

| Control | Behavior |
| --- | --- |
| Candidate table | 6 rows: name, firmographics, trigger/behavior, payer vs blocker, falsifiable H, default pass % |
| Ranker | Reorder ICP-01…06 (drag or up/down) |
| Quota slider / inputs | Allocate interview targets across Top 5 (default sum ≈ 30; respect Phase 1 interview floor) |
| Reserve | Rank #6 → backlog |
| Lock Top 5 | Writes `Stage_4_1_ICP_Hypothesis_Prioritization_Artifact` |

Illustrative CRE domain table (Asset Managers, Controllers, REPE, Brokers, BPOs, Landlords) lives in CMS examples / docs only — not hard-coded product logic.

#### Result

- Human summary: Top 5 locked, total interview target, out-of-network mandate.
- Typed JSON: `prioritized_segments[]` with `experiment_id` `E1`–`E5`, quotas, hypotheses, pass thresholds; `reserve_backlog_segments[]`; `guardrails_active`.

---

### Stage 2 — Customer Discovery Engine (Outreach Plans & Mom Test Scripts)

#### Explainer

- Each Top-5 segment is a funnel experiment. Low reply rate is itself a signal.
- Teach the three Mom Test rules + “show me the artifact” + design-partner opt-in close.

#### Process

- For each `E1`–`E5`, generate:
  - Channels (copy-paste guidance only — **manual** LinkedIn/email; no CRM sync)
  - Outreach angle + multi-touch cadence days
  - Funnel targets (open / reply / book)
  - Touch-1 (and optional Touch-N) outreach copy
  - Customized Mom Test questions + success evidence checklist
- Founder may lightly edit copy before lock.
- Field manual callouts: handle compliments as zero-signal; request artifact; secure warm opt-in.

#### Result

- Readiness card: planned lead volumes, target calls, anti-bias rules.
- Typed JSON: `Stage_4_2_Discovery_Experiment_Playbook` with `experiments[]`, `anti_bias_rules[]`, totals.

---

### Stage 3 — Validation Board (Mandatory Interview Uploads + Extract)

> **Naming:** Always **Validation Board** in UI/CMS.  
> **MVP constraint:** No third-party CRM/calendar/transcript **connectors**. Funnel stays manual.  
> **MVP requirement:** Every interview must include notes/transcript/summary; extract fills Mom Test evidence rows for founder confirmation.

#### Explainer

- Discovery is managed like a pipeline: every batch and interview must be logged and quality-gated.
- Evidence must be grounded in uploaded/pasted interview source text — not memory alone.
- LaunchOS extracts structured Mom Test fields; the founder remains the reviewer of record.

#### Process — Validation Board

**A. Per-experiment funnel log (manual entry)**

For each `E1`–`E5`, founder enters/updates:

| Field | Notes |
| --- | --- |
| Leads contacted | Integer |
| Messages sent | Integer |
| Opens / replies / booked / held | Counts or rates (store counts; derive %) |
| Experiment decision | `scale_lock` \| `lock` \| `hold` \| `kill_pivot` \| `in_progress`. On `kill_pivot`, **auto-reallocate** remaining quota to active experiments (founder may override). |

**B. Interview intake (mandatory source text)**

Add interview → **required** source before evidence row can be confirmed:

| Input | Rule |
| --- | --- |
| Notes / transcript / summary | **Mandatory** — **paste text always available** and/or upload file (`.txt`, `.md`, `.vtt`, `.docx`, `.pdf`). Parse failure → CTA to paste. |
| `experiment_id` / `segment_id` | Required |
| Respondent alias | Required (no PII required) |
| `network_type` | Required: `cold_out_of_network` \| `warm` |
| Conducted at | Optional datetime |

Without ≥1 non-empty source (paste body or uploaded file with extractable text), the interview stays `incomplete` and **cannot** pass the quality gate.

**C. Extract → Mom Test evidence row (MVP)**

1. Founder uploads/pastes source text.
2. Extract agent proposes a Mom Test evidence draft:
   - Meeting summary
   - Verifiable past action
   - Hard cost / time metrics (`$`, `hrs`)
   - Current workaround / tools
   - Verbatim key quote
   - Suggested ICP fit (`strong` / `weak` / `disqualified` / `invalid`)
   - Pitch/hypothetical leakage hints (advisory)
3. Founder edits/confirms fields (HITL). Confirmed row appears in the Validation Board evidence table.
4. Workflow artifact (spreadsheet/template) remains separate: yes/no + optional upload.

**D. Mom Test quality checklist (per interview)**

| Check | Pass rule (MVP) |
| --- | --- |
| Source text present | ≥1 notes/transcript/summary upload or paste |
| Extract confirmed | Founder accepted/edited evidence row |
| Founder talk-time band | Self-reported: `under_35` (pass) / `35_to_50` (warn) / `over_50` (fail) |
| No pitch / no hypotheticals | Checkbox attestation (extract may pre-warn) |
| ≥1 quantified past anchor (`$` or `hrs` or named tool failure) | Present in confirmed structured fields |
| Network type recorded | Required |

Server computes `mom_test_pass` from checklist + confirmed extract fields — founder cannot force-pass a failed checklist or skip the upload.

**E. Board rollups (derived)**

Portfolio table: per-experiment funnel + quality pass % + strong pain % + artifacts + opt-ins + decision. Evidence table rows = confirmed extracts. Charts update from JSON.

**F. Post-lock interview adds**

After Stage 3 board lock (and during Stage 4), founder may **add more interviews**; rollups and exit-gate inputs recompute. Corpus freezes only when Phase 4 master locks.

#### Result

- Telemetry digest (human memo).
- Typed JSON: `Stage_4_3_Validation_Board_Log` (funnel + interviews with source refs + extract payloads + quality audit summary).  
  *(Schema name avoids “Experimentation Dashboard” / tool-sync language.)*

---

### Stage 4 — Status-Quo / JTBD Audit & Phase Exit Gate

#### Explainer

- Customers fire a workaround to hire progress (JTBD + Four Forces).
- Exit only when empirical thresholds pass — then unlock Phase 5.

#### Process

- Agent (or assistive LLM) drafts status-quo alternatives + friction points from **passed** interviews only (confirmed extract evidence); founder edits/confirms.
- Require ≥3 universal friction points with switching triggers.
- Four Forces diagnostic: Push / Pull / Anxiety / Habit → Phase 5 design mandates.
- Hard stage-gate audit table (server-enforced).

#### Exit criteria (defaults; Phase 1 may raise floors)

| Criterion | Threshold |
| --- | --- |
| Quality-gated interviews | ≥ 3 for testing (restore ≥ 15 for production), or Phase 1 floor if higher |
| Out-of-network among passed | > 50% |
| Unprompted / strong pain among passed | > 60% |
| Universal friction points | ≥ 3 with triggers |
| Quantified economic pain | Status-quo loss ≥ Phase 3 ACV floor via **extracted `$`/`hrs` annualized and/or founder-confirmed annual range** |
| Workflow artifacts | ≥ 3 secured (required; no waiver) |

#### Result

- Exit verdict memo.
- Locked `Phase_4_Problem_Validation_Master_Artifact` → unlock Hypothesis tab (`phase5Gateway`).

---

## 4. Build plan

Estimated total: **~16–21 engineering days** (reusing SectionFlow, artifact store, workspace facts, upload helper + extract pattern from Market Research).

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **V0.1** | CMS `problem-validation.ts` + ids; replace Validation placeholder page | CMS / Nav | Phase 3 unlock | 0.5d | Done | 4-section copy compiles |
| **V0.2** | `ProblemValidationSectionFlow` chrome | UI | V0.1 | 0.5d | Done | Stepper + gates without Phase 3 |
| **V0.3** | Artifact keys + zod (4.1 / 4.2 / 4.3 / Phase 4 master) incl. extract payload | Data | — | 1–1.5d | Done | Golden fixtures parse |
| **V0.4** | Progress: Phase 3 lock → `validation=active`; Phase 4 lock → `hypothesis=active` | Data | Existing sync | 0.5d | Done | State API cursor works |
| **V0.5** | Ingest Phase 1–3 → ICP generation context pack | Memory | V0.3 | 1d | Done | 6 candidates draft from locked masters |
| **V1.1** | Stage 1 UI: ranker, quotas, lock API | Validation | V0.2–V0.5 | 1.5d | Done | `Stage_4_1` locked |
| **V2.1** | Stage 2 playbook generator (LLM + stub) + edit/lock UI | Agent/UI | V1.1 | 2d | Done | `Stage_4_2` locked; copy-paste scripts |
| **V3.1** | Validation Board UI: funnel + interview intake (mandatory source) + evidence table | UI | V2.1 | 2–2.5d | Done | Cannot save pass without upload/paste |
| **V3.2** | Upload/paste API + text extract from files | API | V3.1 | 1d | Done | File or paste stored; text available |
| **V3.3** | Interview extract agent → Mom Test evidence draft + confirm API | Agent/API | V3.2 | 1.5–2d | Done | Extract fills row; HITL confirm |
| **V3.4** | Quality checklist + board charts (funnel / quality / pain) | UI | V3.3 | 0.5–1d | Done | Checklist + Funnel/Quality/Beachhead charts from JSON |
| **V4.1** | JTBD synthesis assist + friction editor | Agent/UI | V3.3 | 1.5d | Done | ≥3 frictions editable |
| **V4.2** | Exit-gate engine + Phase 4 master lock + Hypothesis unlock | Engine | V4.1 | 1.5d | Done | Gate enforced server-side |
| **V5.1** | State/resume + unit tests (gate math, checklist, extract stub) | API/QA | V1–V4 | 1d | Done | State API + 19 unit tests green |
| **V5.2** | Scripted path: Phase 3 → stub upload/extract → gate pass → Hypothesis unlock | QA | V4.2 | 0.5–1d | Done | Scripted path unlocks `phase5Gateway` |

**MVP cut if timeboxed:** Stub ICP/playbook; extract via stub fixture when LLM off; still **require** upload/paste + confirmable evidence fields (no skipping source text).
---

## 5. Acceptance criteria (Phase 4 MVP)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Validation unreachable until Phase 3 locked | Done |
| AC2 | Stage 1 locks Top 5 + quotas; reserve holds #6 | Done |
| AC3 | Stage 2 produces per-segment outreach + Mom Test scripts without CRM sync | Done |
| AC4 | Stage 3 UI is named **Validation Board**; no Apollo/Calendly/Fireflies connectors | Done |
| AC5 | Founder can add/edit funnel metrics manually; interviews require source text | Done |
| AC6 | Interview cannot pass without mandatory notes/transcript/summary + quality checklist | Done |
| AC6b | Upload/paste triggers extract → Mom Test evidence draft; founder confirm generates board row | Done |
| AC7 | Out-of-network ratio computed from passed interviews only | Done |
| AC8 | Stage 4 requires ≥3 friction points + hard gate thresholds | Done |
| AC9 | Phase 4 lock unlocks Hypothesis; IDE lock flag remains projected | Done |
| AC10 | Dual-layer JSON + memo; charts from JSON; CMS ids | Done |

---

## 6. Out of scope (this MVP)

- Apollo / Sales Nav / Instantly / Lemlist / Gmail API sync
- Calendly / Cal.com webhooks
- Fireflies / Otter / Fathom / Granola auto-ingest (founder still uploads/exports manually)
- Fully automated pass/fail from diarization without founder checklist (talk-ratio still self-reported in MVP)
- Parallel multi-founder workspaces
- Phase 5 Lean Canvas implementation (unlock + handoff JSON only)
- Re-opening Market Research without explicit reset

### 6.1 Future items

| ID | Future item |
| --- | --- |
| F1 | Validation Board tool connectors (Apollo CSV/API, LinkedIn import, Instantly webhooks) |
| F2 | Calendar sync (Calendly / Cal.com) for booked/show tracking |
| F3 | Transcript SaaS connectors + automated Mom Test Compliance Auditor (diarization talk-ratio, banned-phrase NLP hard-block) |
| F4 | Audio/video upload → ASR → structured evidence extract |
| F5 | Smart experiment kill/scale recommendations from funnel telemetry |
| F6 | Shared CRM-lite lead objects across Phase 4–6 |
| F7 | Multi-hypothesis / multi-geo Validation Board workspaces |
| F8 | Investor-ready discovery PDF export |

---

## 7. References

- Technical design: [Problem-Validation-Technical-Design.md](./Problem-Validation-Technical-Design.md)  
- Upstream: [Market-Research-Scope-Build-Plan.md](./Market-Research-Scope-Build-Plan.md) · [Ideation-Scope-Build-Plan.md](./Ideation-Scope-Build-Plan.md)  
- Shell: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) · Founder Fit scope
