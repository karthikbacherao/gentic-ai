# Market Research & Sizing (Phase 3) — Scope & Build Plan

**Stage:** Dashboard Tab — Comprehensive Market Research & Sizing  
**App:** `apps/startup-studio`  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Market-Research-Technical-Design.md](./Market-Research-Technical-Design.md)  
**Prerequisite:** Locked `Phase_2_Master_Memory_Artifact` (Ideation complete) + locked `Phase_1_Master_Artifact`  
**Status:** MVP complete (Stages 1–4 + uploads, CAC sliders, golden tests, scripted path)  
**Last status update:** 2026-11-12  
**UI pattern:** Same Founder Fit / Ideation sequential stepper; each section = **Explainer → Process → Result**  
**Charts:** `@mui/x-charts` for sizing forecasts, confidence, Porter scores, competitive positioning, divergence compare  
**Audience:** First-time / early founders — teach methodology before agent runs and sizing math

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline position** | Phase 3 sits **between Ideation and Validation**. Unlock: Phase 2 lock → Market Research active (Validation stays locked); Phase 3 lock → Validation unlocks. **Currency:** USD for MVP math/UI. **Charts:** Radar preferred; 5-bar Porter fallback OK. |
| 2 | **Nav** | New side-nav item `Market Research` → `/market-research` (`stageId: market_research`), inserted after Ideation and before Validation. |
| 3 | **UI shell** | Reuse `LaunchOsShell` + `SectionFlow` patterns. **4 sections** (Stages 1–4 below). |
| 4 | **Upstream inheritance** | Ingest locked Phase 1 master lock + Phase 2 master hypotheses; founder confirms research scope — no re-run of Founder Fit or Ideation surveys. |
| 5 | **Section pattern** | Every stage: Explainer → Process (agent/config/tasks) → Result (locked artifact / report). |
| 6 | **Source query order** | **Invert for sizing:** open/geo public registries (Tier 4) + accessible databases (Tier 3) first for quantitative math; Tier 2 strategy notes secondary; **Tier 1 (Gartner/Forrester/IDC) reserved for qualitative trends only** — never first-call for TAM numbers. |
| 7 | **Geo-adaptive routing** | `primaryMarketRegion` is captured in **Founder Fit Stage 1** and reused in Ideation research + Market Research Stage 1 → inject regional source pack (India: MCA/MoSPI/RBI/DPIIT; EU: Eurostat; US: Census/BLS/SEC; global: OECD/World Bank). |
| 8 | **Citation grounding** | No brittle `site:` mandates. MVP: post-process **extract JSON** returns structured `citations[]` (authoritative); markdown URL regex is provisional only. Fabricated / non-HTTP URLs rejected at parse. |
| 9 | **Sentiment quarantine** | G2 / Reddit / Capterra / Peer Insights allowed for **JTBD pain clusters only** — **banned from sizing math**. |
| 10 | **Data sufficiency gate** | Deterministic confidence (server formula — see tech design). Score **&lt; 70%** or `INSUFFICIENT_PUBLIC_DATA` on **sizing-critical vars** → Stage 3. Gate to Stage 4 at **≥ 70%** (target **≥ 80%** after primary fill). LLMs cannot invent confidence %. |
| 11 | **Stage 3 scope** | **Quantitative sizing gaps only** (account headcount, baseline spend / status-quo cost, optional search-volume for commercial intent). **No** Mom Test interviews, concept tests, or Van Westendorp WTP — those belong to **Phase 4 Validation**. |
| 12 | **HITL instruments** | Stage 3 auto-generates copy-paste search strings, tally sheets, spend worksheets, outreach blurbs. **Zero/low-cost tools first** (manual LinkedIn, Census/MCA lookups, Google Forms/Tally, free Keyword Planner); paid tools optional upgrade, never default. |
| 13 | **Sizing engine** | Bottom-Up · Top-Down · Value-Theory; Conservative / Base / Optimistic. **Divergence gate:** if Top-Down ÷ Bottom-Up (or inverse) **&gt; 3×**, require root-cause explanation and **lock Bottom-Up as primary Stage-Gate metric**. Value-capture % **CAC-anchored**, not free 15–30%. |
| 14 | **Dual-layer outputs** | Every stage locks **typed JSON** (UI widgets, assumption sliders, Phase 4 ingest) **plus** optional human-readable `executiveMemoMarkdown`. Dashboard never depends on Markdown-only tables. |
| 15 | **Charts** | All quantitative displays use MUI X Charts. No ad-hoc chart libs. |
| 16 | **CMS** | All founder-visible copy in `src/cms/market-research.ts` (+ id maps). |
| 17 | **Artifacts** | Stages 1–3 lock typed stage artifacts; Stage 4 locks `Phase_3_Market_Sizing_Artifact` and unlocks Validation. |
| 18 | **Immutability** | Block Ideation revise once Market Research started; explicit reset later if needed. |
| 19 | **Paywall honesty** | Agents must **not** invent paywalled numbers; flag gaps → Stage 3 tasks. |
| 20 | **Hypothesis scope** | MVP: primary hypothesis; optional sequential siblings. |

---

## 1. Goal

Ship **Phase 3 Market Research & Sizing** so a founder who locked Ideation can:

1. Open `/market-research` (unlocked after Phase 2).
2. Complete a **4-section** sequential flow (context → dual-track research → sufficiency gate → TAM/SAM/SOM + MVP decision report).
3. Produce a locked **`Phase_3_Market_Sizing_Artifact`** — **typed JSON** for widgets/Phase 4 ingest **and** an investor-grade executive memo.
4. Unlock **Validation** (Phase 4) with sizing-backed pricing / GTM / scope guardrails — **without** duplicating interview/pretotype work already deferred to Phase 4.

Product intent: turn generic “big market” claims into **constraint-locked, cited, triangulated** sizing that separates Venture-Scale vs Bootstrapped fit and feeds Phase 4 pretotyping with concrete ACV, wedge, and channel hypotheses.

```
[PHASE 1 & 2 LOCKED ARTIFACTS]
  (Venture Scope, Target ACV, Runway, Buyer Persona, Top 1–3 Problem Hypotheses)
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 1: CONTEXT INGESTION & RESEARCH AGENT CONFIGURATION                   │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 2: DUAL-TRACK SECONDARY RESEARCH (QUANTITATIVE & QUALITATIVE)         │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 3: DATA SUFFICIENCY GATE & MANUAL FOUNDER FALLBACKS                   │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 4: CONSTRAINED TAM / SAM / SOM ENGINE & MVP DECISION REPORT           │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell (shared)

- Same grey nav + AppBar as Founder Fit / Ideation.
- Market Research = `active` when unlocked; Validation+ remain locked until Phase 3 completes.
- Progress chip: `Market Research · Section N of 4`.

### 2.2 Sequential stepper (4 sections)

```
[ 1 Research Scope ] → [ 2 Secondary Research ] → [ 3 Sufficiency Gate ] → [ 4 Sizing Report ]
        │                        │                         │                      │
   Explainer→Confirm        Explainer→Agent runs     Explainer→Tasks/skip   Explainer→Engine→Lock
```

| Rule | Behavior |
| --- | --- |
| Layout | Single column; max ~880px content (existing shell); Stage 4 report may use full readable width for tables/charts |
| Order | Strict sequential; no skip-ahead (Stage 3 may auto-pass if confidence ≥ 70% with acknowledge) |
| Screens | `explainer` → `form`/`tasks`/`running` → `diagnosis`/`report` → Continue/Lock |
| Back / Continue | Same Founder Fit rules |
| Stage pills | Clickable for completed/prior sections |
| Resume | Persist `{ sectionId, screen, pageCursor }` via `FounderStageProgress` |
| Complete | Section 4 Lock Phase 3 writes master artifact + unlocks Validation |

### 2.3 Section summary

| # | Section | Explainer focus | Process focus | Result / artifact |
| --- | --- | --- | --- | --- |
| **1** | Context Ingestion & Agent Config | Constrained research vs inflated TAM; Venture vs Bootstrapped thresholds | Parse Phase 1+2 → geo source pack + inverted tier query plan | Locked `Stage_1_Research_Scope_Brief` (JSON) |
| **2** | Dual-Track Secondary Research | Quant proves size/growth; Qual proves switch timing & moats | Parallel Quant (open sources first) + Qual (Tier 1 trends); grounded citations | Locked `Stage_2_Secondary_Intelligence_Dossier` (JSON) |
| **3** | Data Sufficiency & Sizing Fallbacks | Don’t guess; close **headcount & spend** gaps only | Deterministic confidence; auto-generated instruments; free tools first | Locked `Stage_3_Primary_Validation_Log` (JSON) |
| **4** | Constrained TAM/SAM/SOM & Decision Report | Triangulate + divergence gate + CAC-anchored SOM | Engine + stage-gate + dual JSON/memo + sliders | Locked `Phase_3_Market_Sizing_Artifact` → unlock Validation |

### 2.4 Explainer visuals (MVP) — MUI Charts

| Section | Primary visual | Chart / UI notes |
| --- | --- | --- |
| 1 Scope | Constraint cards + Venture vs Bootstrapped threshold bars | `BarChart` comparing archetype TAM/ARR thresholds (teaching scale) |
| 2 Research | Dual-track flowchart + empty forecast / forces preview | Teaching `LineChart` (CAGR shape) + empty Porter radar outline |
| 3 Gate | Confidence gauge / checklist | Horizontal `BarChart` or gauge-style bars for per-variable confidence vs 70% line |
| 4 Report | Full report template | See §3.4 chart map |

### 2.5 Pitfall interceptions (product)

| Pitfall | Interception stage |
| --- | --- |
| Inflated generic TAM | Stage 1 scope lock to ICP / geo / ACV |
| Wasted paywall / Tier-1-first sizing | Stage 1–2 inverted + geo-adaptive source order |
| Fabricated citation URLs | Tool-verified URL grounding at extract |
| Sentiment blogs used as TAM | Sentiment quarantine (JTBD only) |
| Hallucinated paywalled $ | `INSUFFICIENT_PUBLIC_DATA` → Stage 3 sizing tasks |
| LLM invents “75% confidence” | Deterministic server confidence formula |
| Top-Down vs Bottom-Up diverge wildly | Stage 4 divergence gate (&gt;3×) → Bottom-Up primary |
| Arbitrary 15–30% value capture | CAC-anchored capture share |
| Duplicate Mom Test / WTP in Phase 3 | Stage 3 excludes Phase 4 validation work |
| Blank-page HITL + $500/mo tool stack | Auto-generated instruments + free-tool defaults |
| Markdown-only report blocks Phase 4 | Dual-layer typed JSON + memo |
| Large but stagnant red ocean | Stage 2 Qual + Stage 4 Go/No-Go |
| Wrong archetype threshold | Stage 4 Venture vs Bootstrapped stage-gate |

---

## 3. Product scope by section

### Stage 1 — Context Ingestion & Research Agent Configuration

#### Explainer

- **Core thesis:** Market research without hard boundary constraints produces inflated, generic statistics that mislead early-stage product and GTM decisions. Before querying external data, lock scope to venture archetype, capital runway, and shortlisted problem hypotheses.
- **Strategic objective:** Establish a deterministic research matrix that separates **Venture-Scale** requirements (≥ $1B TAM / $100M+ ARR trajectory) from **Bootstrapped** requirements ($10M–$50M niche TAM with immediate unit-economic profitability).

#### Process

1. **Upstream artifact parsing**
   - **From Phase 1 (`Phase_1_Master_Lock_Artifact`):** Venture Archetype (Venture-Scale vs Bootstrapped vs Side-Hustle), Minimum TAM Threshold, Target ACV Floor, Geographic Focus, Founder Runway (months), Validation Budget ($), Identified FMF Gaps.
   - **From Phase 2 (`Phase_2_Master_Artifact`):** Shortlisted Problem/Solution Hypotheses (Ranks 1–3), Target Buyer Persona (title/department), Status Quo Workarounds, Estimated Pain Severity.
2. **Research agent directive & geo-adaptive source pack** — Instantiate Quant + Qual agents with:
   - **Inverted query priority for sizing:** Tier 4 public registries → Tier 3 accessible databases → Tier 2 strategy notes; Tier 1 **qual-only**.
   - **Regional routing** from confirmed geography (examples below).
   - Tool-verified citation rules (see [Technical Design — Agent Playbook](./Market-Research-Technical-Design.md#6-research-agent-execution-playbook)).

| Primary market | Quantitative source pack (examples) | Qualitative add-ons |
| --- | --- | --- |
| **India** | MCA company counts, MoSPI / ASI, RBI / DPIIT MSME, GSTN public summaries where available | Local analyst / NASSCOM / venture notes; Tier 1 only for global category trends |
| **EU / UK** | Eurostat, national statistical offices, Companies House (UK) | EC reports; Tier 1 for category narratives |
| **US** | Census CBP / NAICS, BLS, SEC EDGAR | Tier 1–2 for enterprise IT spend narratives |
| **Global / multi** | OECD, World Bank, UNCTAD + each in-scope country’s registry | Tier 1–2 for cross-border category CAGR narratives |

#### Result

**Output artifact (`Stage_1_Research_Scope_Brief`)** — **typed JSON** + dashboard config card: buyer segments, excluded geos/tiers, ACV assumptions, `primaryMarketRegion`, ordered source pack, queued queries (Quant open-first / Qual Tier-1-allowed).

| Area | Scope |
| --- | --- |
| Ingest | Phase 1 master + Phase 2 hypotheses (read-only facts) |
| Founder actions | Confirm / light-edit geo focus, primary hypothesis, ACV assumption if Phase 1 left gaps |
| UI | Scope brief cards + geo source pack preview + query plan |
| Output | `Stage_1_Research_Scope_Brief` JSON with `research_scope_unlocked: true` |

---

### Stage 2 — Dual-Track Secondary Research (Quantitative & Qualitative)

#### Explainer

- **Core thesis:** Quantitative sizing proves *how big* the prize is and *how fast* it is growing; qualitative analysis proves *why* buyers will switch now and *where* incumbents are vulnerable. Combining both prevents entering large but stagnant “red oceans” or fast-growing markets blocked by entrenched moats.
- **Methodological anchors**
  - **Quantitative:** Top-Down Macro Triangulation, Multi-Year CAGR (2026–2031), Enterprise/SMB IT & Operational Spend Benchmarks.
  - **Qualitative:** Porter’s Five Forces, PESTEL, Competitive Positioning Matrix, JTBD Switching Friction.

#### Process

Orchestrator runs two parallel agent workflows with **track-specific source rules**:

| Research Track | Analytical Module | Key Questions | Required Output Metrics & Citations |
| --- | --- | --- | --- |
| **Quantitative** *(open/geo sources first)* | **1. Macro Category Size & Growth** | Current regional/global expenditure; 5-year CAGR through 2031? | Market size, CAGR, regional split — cite **Tier 4/3 first**; Tier 1 numbers only if tool-verified public summary |
| **Quantitative** | **2. Target Account & Buyer Demographics** | How many companies/users match ICP firmographics in locked geo? | Account counts from **regional registries** (Census/MCA/Eurostat/etc.) + Tier 3 when needed |
| **Quantitative** | **3. Budget & Pricing Benchmarks** | What do buyers spend on incumbents, labor, or outsourcing? | Incumbent ACV / workaround cost from filings, public pricing, government wage/ASI data — **not** G2 star ratings |
| **Qualitative** *(Tier 1–2 allowed)* | **4. Future Direction & Analyst Predictions** | Tech shifts / analyst predictions reshaping priorities? | Top 3–5 assumptions — **primary use of Gartner/Forrester/IDC** |
| **Qualitative** | **5. Porter’s Five Forces & Moats** | Rivalry, switching cost, entrants, substitutes? | 1–5 scores + evidence (strategy notes + public competitive facts) |
| **Qualitative** | **6. Competitive & JTBD Pain Clusters** | Top competitors, pricing, failure modes? | Feature/pricing matrix; **G2/Reddit/Capterra only for pain/JTBD clusters** — never feed counts into TAM |

**Search & citation guardrails**

- Prefer named institution + natural-language query over brittle `site:` operators (modern search APIs often break/`block` them).
- Every URL on a sizing claim must appear in the **tool/search response set** for that job (`grounded: true`); extract rejects ungounded URLs.
- Sentiment sources tagged `usage: sentiment_only` and excluded from triangulation inputs.

#### Result

**Output artifact (`Stage_2_Secondary_Intelligence_Dossier`)** — **typed JSON**: market stats, forecasts, Porter scorecard, competitive table, JTBD pain clusters, **deterministic per-variable confidence** (server-computed from tier/recency/ICP match — not LLM-authored %), and insufficient-data flags. Optional `executiveMemoMarkdown` for reading pane.

| Area | Scope |
| --- | --- |
| Agent UI | Task suite (quant 1–3, qual 4–6); stream/poll like Ideation research |
| Charts (live after run) | `LineChart` trajectory; `BarChart` regional/account tiers; `RadarChart` Porter |
| Output | Dossier JSON + confidence breakdown + grounded citations |

---

### Stage 3 — Data Sufficiency Gate & Quantitative Sizing Fallbacks

#### Explainer

- **Core thesis:** Agents hit paywalls, niche B2B segments, or missing regional registries. Rather than guessing **account counts or baseline spend**, halt automated sizing when **deterministic** confidence &lt; **70%** and assign targeted **quantitative** founder tasks.
- **Strategic objective:** Close **sizing math** blind spots with zero/low-cost primary lookups — **not** to run problem interviews or pretotypes (that is Phase 4).
- **Phase 3 ↔ Phase 4 boundary:** Stage 3 **excludes** Mom Test discovery calls, concept/messaging tests, and Van Westendorp WTP panels. Those instruments are generated/consumed in **Phase 4 Validation**. Phase 3 may only collect **headcount**, **status-quo $/hrs baselines**, and optional **search-volume** as commercial-intent proxies for SOM/CAC constraints.

#### Process

When `INSUFFICIENT_PUBLIC_DATA` or deterministic `CONFIDENCE < 70%` on **sizing-critical** variables, generate **Manual Founder Action Cards**. Each card includes **auto-generated ready-to-deploy instruments** (copy-paste queries, worksheets, short outreach) so founders never face a blank page.

| Missing Data Gap | Default tool stack (free/low-cost first) | Optional paid upgrade | Auto-generated instruments | Dashboard input |
| --- | --- | --- | --- | --- |
| **1. Bottom-Up Account Count** | Manual LinkedIn search · regional registry (Census NAICS / MCA / Eurostat / Companies House) · Google/Bing company directories | Sales Navigator · Apollo · Clay | Exact boolean/filter strings for geo+industry+title; tally sheet template; screenshot checklist | `Verified_Total_Accounts`, `Verified_Buyer_Leads` (+ CSV/screenshot) |
| **2. Baseline Spend / Status-Quo Cost** | Public pricing pages · wage/ASI/BLS tables · founder spreadsheet of hours×loaded cost | — | Pre-filled spend worksheet (hours/week × loaded cost × accounts); 3 copy-paste pricing lookup queries | `Status_Quo_Annual_Cost_Usd`, method notes |
| **3. Search Demand (optional intent)** | Google Trends · free Keyword Planner | SparkToro | Keyword list from hypothesis language; Trends comparison URL recipe | Monthly volume, CPC floor, Rising/Flat/Declining |

**Explicitly deferred to Phase 4 (do not spawn in Stage 3):** Van Westendorp / WTP surveys, Wynter/Pollfish concept tests, Mom Test / expert interview scripts, multi-tool paid panel stacks ($500+/mo).

**Auto-pass path:** If all sizing-critical variables ≥ 70% deterministic confidence → green gate → acknowledge → Continue.

#### Result

**Output artifact (`Stage_3_Primary_Validation_Log`)** — **typed JSON**: merged secondary + founder quantitative fills; confidence before/after with **formula breakdown**; generated instrument payloads for audit. Unlock Stage 4 at ≥ 70% (CMS warning band 70–79; target ≥ 80% after fills).

| Area | Scope |
| --- | --- |
| UI | Manual Fallback Task Widget (cards, generated instruments accordion, upload) |
| Charts | Confidence before/after `BarChart` (components: tier × recency × ICP match) |
| Output | `Stage_3_Primary_Validation_Log` JSON |

---

### Stage 4 — Constrained TAM / SAM / SOM Engine & MVP Decision Report

#### Explainer

- **Core thesis:** Credible sizing triangulates **Bottom-Up**, **Top-Down**, and **Value-Theory**, reconciles divergence, then applies operational constraints (runway, validation budget, **CAC limits**, FMF network access) so SOM is an achievable 12–36 month target.
- **Triangulation formulas (teach in explainer; compute server-side):**

\[
\text{Bottom-Up TAM} = \text{Total Global Target Accounts} \times \text{Target ACV}
\]

\[
\text{SAM} = \text{Target Accounts in Reachable Geographies/Tiers} \times \text{Target ACV}
\]

\[
\text{SOM}_{Y1\text{--}Y3} = \text{SAM} \times \text{Realistic Capture Rate (\%)}
\quad \text{(constrained by Runway, CAC \& Sales Capacity)}
\]

\[
\text{Value-Theory TAM} = \text{Total Accounts} \times \text{Status-Quo Cost Savings} \times \text{Value Capture Share}
\]

- **Value capture share** is **not** a free 15–30% knob. Server derives an allowable band from Phase 1 validation budget / implied CAC ceiling and status-quo savings (e.g. capture share such that implied CAC payback stays within archetype limits). UI may expose a **slider within the allowed band** only.
- **Divergence reconciliation:** if \(\max(\text{TD},\text{BU}) / \min(\text{TD},\text{BU}) &gt; 3\), agent/engine must emit `divergence.rootCause` (e.g. category definition mismatch, geo scope mismatch) and **Stage-Gate uses Bottom-Up as primary metric**; Top-Down shown as cross-check only.

#### Process

1. **Multi-method sizing** — TAM / SAM / SOM across Conservative, Base, Optimistic scenarios.
2. **Divergence gate** — compute ratio; if &gt; 3× require root-cause; set `primaryStageGateMethod: 'bottom_up'`.
3. **Phase 1 stage-gate audit** (on **primary** method — Bottom-Up when divergence fires)
   - *Venture-Scale:* **GREEN** if Bottom-Up TAM ≥ $1B and clear path to $100M+ ARR; **RED** (Pivot/Expand ICP) if TAM &lt; $250M.
   - *Bootstrapped:* **GREEN** if SAM ≥ $10M–$50M and SOM Y1 covers founder MRR goal with &lt; 6-month CAC payback.
4. **MVP decision synthesis** — Feature scope, pricing hypothesis, GTM channel, roadmap moat → **Phase 4 handoff JSON** (interview/pretotype plan hooks — not executed here).

#### Result — Dual-layer report

**A. Typed JSON (`Phase_3_Market_Sizing_Artifact`)** — drives charts, sensitivity sliders (within CAC-safe bands), and Phase 4 context pack.  
**B. Human memo (`executiveMemoMarkdown`)** — investor-readable narrative generated from the same JSON (never the source of truth).

Dashboard sections (bound to JSON fields):

1. **Executive Verdict & Stage-Gate Status** — Go / No-Go / Pivot + deterministic confidence + thesis bullets.
2. **Macro Market Direction & 2026–2031 Forecasts** — Trajectory + tailwinds (`LineChart`).
3. **TAM / SAM / SOM Triangulation & Sensitivity** — scenarios + divergence callout (`BarChart`); assumption sliders for ACV / capture rate **within server bounds**.
4. **Qualitative Industry Structure** — Porter radar + competitive wedge.
5. **Founder Decision Matrix** — MVP scope · Pricing hypothesis · GTM · Roadmap moat → mandatory Phase 4/5 actions (+ structured `phase4Handoff`).

| Market Tier | Methodology & Scope | Conservative | Base (Target) | Optimistic | Citations |
| --- | --- | --- | --- | --- | --- |
| **TAM** | Bottom-Up accounts × ACV (cross-check Top-Down) | `$[X]` | `$[Y]` | `$[Z]` | Analyst + Census/etc. |
| **SAM** | Filtered by region / size / tech-compliance fit | `$[X]` | `$[Y]` | `$[Z]` | Scope brief sources |
| **SOM (Y1–Y3)** | Constrained by runway, budget, warm wedge | `$[X]` ARR | `$[Y]` ARR | `$[Z]` ARR | Primary + GTM model |

| Downstream MVP Decision | Data-Backed Insight | Mandatory Action for Phases 4 & 5 |
| --- | --- | --- |
| **MVP Feature Scope** | Incumbents fail on specific workflow friction; unused enterprise features | Strip MVP to single core automation loop for top JTBD |
| **Pricing & Packaging** | Status-quo cost + CAC-anchored value capture → smoke-test price hypothesis | Anchor Phase 4 landing at recommended ACV; validate WTP in Phase 4 (not here) |
| **Primary GTM Channel** | Buyer watering holes + CPC economics | Prioritize warm / outbound / SEO over high-burn paid in Phase 4 |
| **Future Roadmap Moat** | Near-term tech/regulatory shift | Architect schema for proprietary workflow data needed for v2 |

**Output artifact:** Locked `Phase_3_Market_Sizing_Artifact` (JSON + memo) → Validation tab unlock.

### 3.4 Chart map (MUI X Charts)

| Report / screen element | Chart | Package |
| --- | --- | --- |
| Market trajectory 2024→2031 | `LineChart` | `@mui/x-charts/LineChart` |
| TAM / SAM / SOM scenario compare | Grouped `BarChart` | `@mui/x-charts/BarChart` |
| Top-Down vs Bottom-Up divergence | Paired `BarChart` + ratio callout | `@mui/x-charts/BarChart` |
| Regional / segment split | `PieChart` or stacked `BarChart` | `@mui/x-charts` |
| Porter’s Five Forces | `RadarChart` (or 5-bar fallback) | `@mui/x-charts/RadarChart` |
| Competitive 2×2 positioning | `ScatterChart` | `@mui/x-charts/ScatterChart` |
| Per-variable confidence (+ formula parts) | Horizontal `BarChart` + 70% reference | `@mui/x-charts/BarChart` |
| Stage-gate verdict | Chip + optional gauge bars | MUI + charts |

> WTP / Van Westendorp curves are **Phase 4** charts — not Stage 3/4 Market Research.

Prefer reusable wrappers under `components/market-research/charts/*` (and promote to `packages/ui` if reused elsewhere). Theme via existing MUI chart customizations.

---

## 4. Build plan

Estimated total: **~12–16 engineering days** (reusing Ideation research job patterns, SectionFlow, workspace memory).

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **M0.1** | CMS `market-research.ts` + id maps; nav item + `/market-research` route placeholder | CMS / Nav | Phase 2 unlock wiring | 0.5d | Done | Copy for 4 sections compiles; nav locked correctly |
| **M0.2** | `MarketResearchSectionFlow` (4-step chrome) | UI | M0.1 | 0.5d | Done | Stepper renders; gate blocks without Phase 2 |
| **M0.3** | Artifact keys + zod for scope / dossier / primary log / phase3 master | Data | — | 1–1.5d | Done | Schemas in repo (`artifacts/*-schema.ts`); golden unit tests still thin |
| **M0.4** | Progress bootstrap: Phase 2 lock → `market_research=active`; Validation waits on Phase 3 | Data | Ideation unlock change | 0.5d | Done | State API returns market_research cursor; Phase 3 lock activates Validation |
| **M0.5** | Ingest Phase 1 + Phase 2 → scope draft defaults | Memory | M0.3 | 0.5d | Done | Scope form prefilled |
| **M1.1** | Stage 1 UI: explainer + scope confirm + lock API | Market | M0.2–M0.5 | 1d | Done | `Stage_1_Research_Scope_Brief` locked via `/steps/scope` |
| **M2.1** | Dual-track brief builder + **geo source packs** + inverted tier order + sentiment quarantine | Agent | M1.1 | 1–1.5d | Done | `prompt-builder.ts` + `geo-sources.ts` |
| **M2.2** | Research job + citation extract (reject ungounded URLs) | Agent | M2.1 | 2–3d | Done | Reuses Ideation `ideationResearchJob` + `run-suite` / `extract-dossier` / stub+Gemini; dedicated `MarketResearchJob` table deferred (F6) |
| **M2.3** | Stage 2 UI: module status, grounded citations, dossier JSON + charts | UI | M2.2 | 1.5d | Done | `DossierSection` + Line/Bar/Radar charts; `/steps/secondary` + `/research/*` |
| **M3.1** | Deterministic confidence formula (pure TS) + Manual Action Cards (sizing gaps only) | Market | M2.3 | 1.5d | Done | `confidence/score.ts` + `sufficiency/generate-tasks.ts` + `SufficiencySection` |
| **M3.2** | Auto-generate instruments (queries, worksheets, outreach) + free-tool defaults; CSV upload | Data/UI | M3.1 | 1–1.5d | Done | Instruments + `/api/market-research/uploads` (CSV/PNG/PDF) wired into `SufficiencySection` |
| **M4.1** | Triangulation + **divergence gate (&gt;3×)** + CAC-anchored capture + stage-gate | Engine | M3.1 | 1.5–2d | Done | Engines + golden tests in `market-research-engines.test.ts` |
| **M4.2** | Stage 4 UI: JSON-bound report, sliders in band, memo view, Phase 4 handoff + lock | UI | M4.1 | 1.5–2d | Done | `SizingSection` CAC-safe sliders + recompute; lock unlocks Validation |
| **M5.1** | State/resume API + unit tests | API | M1–M4 | 1d | Done | `/api/market-research/state` + engine/scope/scripted unit suites |
| **M5.2** | E2E: Phase 2 demo → Market Research lock → Validation unlock | QA | M4.2 | 0.5–1d | Done | Scripted path test `market-research-scripted-path.test.ts` (stub → auto-pass → Phase 3 + Validation gateway) |

**MVP cut taken:** Stub research + fixture dossier; IN/US/GLOBAL geo packs; Stage 3 instrument templates (TS-generated); Radar + Line + Bar; single primary hypothesis; Phase 4 handoff JSON on lock without running Validation.

---

## 5. Acceptance criteria (Phase 3 MVP)

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Market Research unreachable until Phase 2 locked | Done |
| AC2 | Scope brief derived from Phase 1 + Phase 2 without re-survey; geo source pack applied | Done |
| AC3 | Quant research queries Tier 4/3 before Tier 1; Tier 1 used for qual trends | Done |
| AC4 | Sizing citations require tool-grounded URLs; ungounded URLs rejected | Done (MVP) — extract JSON + HTTP grounding; stricter `toolHits` remains F1 |
| AC5 | G2/Reddit/Capterra never feed TAM/SAM/SOM inputs | Done — `sentiment_only` quarantine in extract + stub |
| AC6 | Confidence is server-deterministic; LLM cannot author the % | Done |
| AC7 | Confidence &lt; 70% shows Stage 3 **sizing** cards only (no Mom Test / Van Westendorp / concept test) | Done |
| AC8 | Stage 3 cards include auto-generated instruments; default tools are free/low-cost | Done — instruments + CSV/screenshot upload |
| AC9 | Top-Down vs Bottom-Up &gt; 3× triggers divergence root-cause; stage-gate uses Bottom-Up | Done |
| AC10 | Value-capture / slider bounds CAC-anchored | Done — server bands + UI sliders in `SizingSection` |
| AC11 | Every stage locks typed JSON; memo optional and derived | Done |
| AC12 | Charts render from JSON; Phase 4 can ingest assumption fields | Done — handoff JSON on Phase 3 lock |
| AC13 | Validation unlocks only after Phase 3 lock | Done |
| AC14 | Desktop + mobile; labeled controls; CMS ids | Done — CMS id map + responsive stack layout |

---

## 6. Out of scope (this MVP)

- Live paid Gartner/Forrester API connectors
- Stage 3 Van Westendorp / Mom Test / concept testing (Phase 4)
- Default paid panels (Sales Nav, SurveyMonkey, Wynter) as required path
- Multi-hypothesis parallel agent suites in one click (sequential OK)
- Investor PDF export
- Autonomous chat replacing structured Stage 1–4 screens
- Re-opening Ideation from Market Research without explicit reset
- Phase 4 pretotyping implementation (unlock + handoff JSON only)
- Backfill of already-locked Stage 1 profiles missing `primaryMarketRegion` (demo-only data for now — re-seed Founder Fit)

### 6.1 Future items

Tracked in detail in [Market-Research-Technical-Design.md §11.2](./Market-Research-Technical-Design.md#112-future-items-deferred):

| ID | Future item |
| --- | --- |
| F1 | True tool-hit URL grounding (provider `toolHits`) |
| F2 | Multi-currency sizing (INR/EUR/GBP) |
| F3 | Locked Stage 1 region backfill |
| F4 | Full EU/UK geo packs |
| F5 | Native Porter RadarChart (drop bar fallback) |
| F6 | Shared `FounderResearchJob` table |
| F7 | Multi-hypothesis parallel sizing |
| F8 | Stage 3 SaaS OAuth / webhooks |
| F9 | Demo Validation → Market Research migration (runtime `syncMarketResearchUnlock`) || F10 | Investor PDF / shareable memo export |

---

## 7. References

- Stage architecture (product): this document §1–§3  
- Technical design / JSON schemas: [Market-Research-Technical-Design.md](./Market-Research-Technical-Design.md)  
- Upstream: [Ideation-Scope-Build-Plan.md](./Ideation-Scope-Build-Plan.md) · [Ideation-Technical-Design.md](./Ideation-Technical-Design.md)  
- Shell patterns: [Founder-Fit-Assessment-Scope-Build-Plan.md](./Founder-Fit-Assessment-Scope-Build-Plan.md) · [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)
