# MVP Launch (Phase 7.2) — Scope & Build Plan

**Stage:** Dashboard Tab — **MVP Launch** (Phase 7 · Module **7.2**)  
**App:** `apps/startup-studio` (+ Studio bridge in `apps/gentic-studio`)  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [Mvp-Launch-Technical-Design.md](./Mvp-Launch-Technical-Design.md)  
**Studio API design:** [Mvp-App-Build-API.md](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md)  
**Prerequisite:** Locked `Phase_7_1_Mvp_Scoping_Artifact` (`phase72Gateway.status === 'UNLOCKED'`)  
**Status:** In progress — M0–M4 done; M5–M6 partial (Studio API + ingest)  
**Last status update:** 2026-11-17  
**UI pattern:** Explainer → Process → Outcome per section; breadcrumbs under stepper (same as 7.1 / Pretotyping)  
**Tables / surfaces:** Homepage section editor · Build progress (founder view) · Soft-launch cohort roster · Usage charts (views / signups / logins) · Day-14 / Day-30 retention  
**Audience:** First-time founders — turn a locked PRD into a live, measurable MVP without running Studio’s intake questionnaire

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

**Phase boundary:** This plan covers **7.2 MVP Launch** only (homepage copy → agent build → progress → soft-launch measurement). **7.1 MVP Scoping & PRD** is complete upstream ([Mvp-Scoping-Scope-Build-Plan.md](./Mvp-Scoping-Scope-Build-Plan.md)). Paid GTM / ads / RSI daily releases stay out of scope.

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Pipeline** | After Phase 7.1 PRD lock → before broader GTM. 7.1 lock marks `mvp` complete and unlocks **`mvp_launch`** tab. |
| 2 | **Nav** | New side-nav item **MVP Launch** → `/mvp-launch` (`stageId: mvp_launch`). Distinct from **MVP Scoping & PRD** (`/mvp`). |
| 3 | **Modules (4 sections)** | (7.2.1) **Homepage Copy** → (7.2.2) **Start MVP Build** → (7.2.3) **Build Progress** → (7.2.4) **Launch Readiness & Measurement**. |
| 4 | **Section screens** | Every section: **explainer → process → outcome/report**. One primary CTA per process page. |
| 5 | **Homepage copy first** | Agent drafts **5–9 sections** (complexity-scaled) ending in a **final CTA**. Founder must **approve** before build starts. |
| 6 | **Build via Gentic Studio** | LaunchOS does **not** run Cursor Cloud Agents itself. It calls a new Studio **MVP App Build** API (full `gentic-starter` lifecycle, **skip questionnaire**). |
| 7 | **Skip questionnaire** | Studio project is created from LaunchOS brief (PRD + homepage + journeys/features). No Studio intake UI for founders. |
| 8 | **Tenant-isolated schema** | Each MVP gets `pgSchema` via Studio `provisionPlatformTenant` (same as Studio apps). |
| 9 | **Homepage-only measurement (v1)** | Product telemetry = **views, signups, logins** (plus retention windows). No deep feature analytics in 7.2 v1. |
| 10 | **Progress UX** | Founder-facing status only (e.g. “Drafting database”, “Building screens”, “Publishing”). Hide PR numbers, agent IDs, raw logs behind optional “Technical details”. |
| 11 | **Soft-launch cohort** | Hand-hold **10–50** beachhead users; invite-only until readiness green. |
| 12 | **Retention targets** | Track **Day-14** and **Day-30** return; success bar **>30–40%** retention on core activation (align parent scope 14-day WAU >40%; Day-30 soft target ≥30%). |
| 13 | **Explicit Start build** | Build never auto-starts on PRD lock. Founder approves homepage, then taps **Start MVP build**. Respects Founder Fit `LOCK_IDE_TAB` / `startBuildRequired`. |
| 14 | **Upstream inheritance** | Ingest Phase 7.1 master + boundary wedge/landing claims + Phase 6 Final ICPs / CR_High copy. Halt if 7.1 missing. |
| 15 | **CMS** | `src/cms/mvp-launch.ts` for all visible copy, section steppers, progress labels. |
| 16 | **Dual-layer** | Typed JSON drafts as source of truth; derived markdown / Studio brief. |
| 17 | **Immutability** | Block 7.1 revise once 7.2 homepage draft is saved (or build started — see open points). Lock-forward; wipe script for demos. |
| 18 | **Domain agnostic** | Homepage + MVP built from founder artifacts only — no CRE samples. |
| 19 | **Dry-run default** | Live Studio/GitHub/Vercel only when credentials + `LAUNCHOS_STUDIO_MVP_LIVE=1` (parallel to painted-door live flag). |

---

## 1. Goal

Turn a locked Phase 7.1 PRD into a **shipped, soft-launched MVP** by:

1. Generating and locking **founder-approved homepage copy** (5–9 sections + final CTA).  
2. Launching a **Cursor Cloud Agent** through Studio’s full app pipeline (scaffold → design → implement → publish) with **tenant-isolated schema**, seeded from PRD + homepage.  
3. Showing **founder-friendly build progress** while the agent works.  
4. Running **soft-launch measurement**: public URLs, usage charts (views / signups / logins), cohort onboarding, **Day-14 / Day-30 retention**.

```
[LOCKED: Phase_7_1_Mvp_Scoping_Artifact]
  PRD · journeys · Must-Haves · NFR/telemetry · wedge · landing claims
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 7.2.1 HOMEPAGE COPY                                                     │
│ Prefill 5–9 sections from PRD/journeys → founder edit → approve & lock  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 7.2.2 START MVP BUILD                                                   │
│ Studio POST /api/mvp-apps → skip questionnaire → seed PRD/homepage      │
│ → provision schema → advance pipeline (implement + publish)             │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 7.2.3 BUILD PROGRESS                                                    │
│ Poll Studio status → map to founder milestones → unlock publish URL     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 7.2.4 LAUNCH READINESS & MEASUREMENT                                    │
│ Cohort invites · charts · Day-14/30 retention · readiness checklist     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. UX scope

### 2.1 Shell

| Surface | Behavior |
| --- | --- |
| Nav | **MVP Launch** after **MVP Scoping & PRD**; locked until 7.1 master locked |
| Route | `/mvp-launch` |
| In-page title | MVP Launch (CMS) |
| Pattern | Horizontal section stepper + breadcrumbs (Explainer / Process / Outcome) |

### 2.2 Sequential sections

| Id | Label | Process job | Primary CTA |
| --- | --- | --- | --- |
| `homepage` | Homepage copy | Review/edit 5–9 sections + final CTA | **Approve homepage** |
| `build` | Start build | Confirm brief summary (PRD + homepage + schema) | **Start MVP build** |
| `progress` | Build progress | Watch founder milestones; optional tech details | **Continue when live** (enabled when `appUrl` ready) |
| `measure` | Launch & measure | Cohort + charts + retention + readiness | **Lock soft-launch baseline** |

### 2.2a Congratulatory moments

Show founder-facing **success celebrations** (CMS copy, not toast spam):

| Moment | Where | Message intent |
| --- | --- | --- |
| Homepage approved | Homepage outcome | Copy locked — ready to build |
| MVP live (`appUrl` ready) | Progress outcome (primary) | Congrats — your MVP is live; CTA to measurement |
| Soft-launch baseline locked | Measure outcome | Congrats — cohort baseline locked; retention tracking continues |

The **MVP live** celebration is mandatory before Continue into measurement (Alert + short headline + optional share URL).

### 2.3 Homepage copy (7.2.1)

**Section count rule (agent + server):**

| Complexity signal | Sections (incl. final CTA) |
| --- | --- |
| Thin wedge (≤3 Must-Haves, ≤2 journeys) | **5** |
| Default (most founders) | **6–7** |
| Broad / multi-persona (near max journeys/features) | **8–9** |

**Canonical section kinds (CMS-ordered, agent may omit middle kinds when thin):**

1. Hero (promise + primary CTA tease)  
2. Problem / pain  
3. Solution / how it works  
4. Core features (Must-Haves only)  
5. Social proof / trust (from Phase 6 when available)  
6. Who it’s for (beachhead ICP)  
7. How onboarding works (optional)  
8. FAQ / objections (optional)  
9. **Final CTA** (required) — signup / request access / login

Founder can reorder within bounds, edit copy, and re-prefill; **cannot lock** without a Final CTA section and ≥5 sections.

### 2.4 Build progress (7.2.3) — founder milestones

Map Studio pipeline stages → founder labels (CMS):

| Studio stage (internal) | Founder label |
| --- | --- |
| `scaffold` | Setting up your app workspace |
| `research` / `architecture` / `db_contract` | Designing the product shape |
| `build_plan` / `design_docs` / `test_specs` | Planning the build |
| `implement` | Building your MVP |
| `publish` | Going live |
| Ready (`appUrl`) | Your MVP is live |

Keep agent IDs, GitHub PR URLs, Cloud Build logs behind **Show technical details**.

### 2.5 Launch readiness & measurement (7.2.4)

| Block | Content |
| --- | --- |
| URLs | Public homepage, login, signup (from Studio publish) |
| Charts | Views · Signups · Logins (time series + totals) |
| Cohort | Invite list (10–50), status (invited / activated / retained D14 / D30) |
| Retention | Day-14 % and Day-30 % of activated users; target chips (>30–40%) |
| Readiness | Checklist: homepage live · auth works · ingest healthy · ≥N activated · retention window started |

---

## 3. Data model (founder-facing)

| Artifact key | Role |
| --- | --- |
| `stage_7_2_1_homepage_copy` | Draft + locked homepage sections |
| `stage_7_2_2_mvp_build` | Studio project id, slug, pgSchema, start timestamp, live flags |
| `stage_7_2_3_build_progress` | Cached founder milestones + last polled Studio status |
| `phase_7_2_mvp_launch` | Master: URLs, cohort snapshot, funnel/retention baseline, readiness |

**Event names (homepage-only v1):** `mvp_page_view` · `mvp_signup` · `mvp_login` · (derived) `mvp_retention_d14` / `mvp_retention_d30` markers.

Reuse LaunchOS encrypted event store patterns from painted-door (`FounderWorkspaceEvent` / prisma dual-read).

---

## 4. APIs (summary)

### 4.1 LaunchOS (`apps/startup-studio`)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/mvp-launch/state` | Section drafts + locks + Studio mirror + charts summary |
| `POST` | `/api/mvp-launch/steps/homepage` | Save / prefill / lock homepage |
| `POST` | `/api/mvp-launch/steps/build` | Start Studio MVP app (or dry-run) |
| `GET` | `/api/mvp-launch/steps/progress` | Poll mapped founder progress |
| `GET` | `/api/mvp-launch/steps/measure` | Funnel + retention + cohort |
| `POST` | `/api/mvp-launch/steps/measure` | Cohort upsert / lock baseline |
| `POST` | `/api/mvp-launch/events` | Public ingest (views/signups/logins) with ingest token |

### 4.2 Gentic Studio (`apps/gentic-studio`)

New **MVP App Build API** (see [Mvp-App-Build-API.md](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md)):

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/mvp-apps` | Create project from LaunchOS brief; skip questionnaire; seed PRD + homepage |
| `POST` | `/api/mvp-apps/:id/advance` | Advance / auto-run pipeline through implement |
| `POST` | `/api/mvp-apps/:id/publish` | Publish (Vercel) when implement ready |
| `GET` | `/api/mvp-apps/:id` | Status, stage, `appUrl`, `pgSchema`, founderProgress |

Auth: service token (same pattern as `/api/experiments-landing`).

---

## 5. Build plan

| Milestone | Deliverable | Owner | Depends | Est. | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| **M0** | Docs + nav stub (`mvp_launch` locked/unlock) | App | 7.1 lock | 0.5d | Done | This doc + nav item |
| **M1** | CMS + section shell (`MvpLaunchSectionFlow`) | App | M0 | 1d | Done | Explainer/process/report + congrats |
| **M2** | Homepage schema + prefill provider + approve lock | App | M1 | 2d | Done | Stub prefill; 5–9 sections rule |
| **M3** | Studio `/api/mvp-apps` create + skip questionnaire + seed artifacts | Studio | M0 | 2–3d | Done | Dry-run store + live create/seed; orchestrator keeps LaunchOS PRD |
| **M4** | LaunchOS build client + dry-run / live flag | App | M3 | 1d | Done | `mvp-app-client` + `LAUNCHOS_STUDIO_MVP_LIVE` |
| **M5** | Pipeline advance + publish + progress mapping | Studio+App | M3–M4 | 2d | Partial | Advance/publish routes + progress poll; live agent still needs Studio creds |
| **M6** | MVP event ingest + charts (views/signups/logins) | App | M5 | 1.5d | Partial | `/api/mvp-launch/events` + measure counts; charts UI next |
| **M7** | Soft-launch cohort + Day-14/30 retention | App | M6 | 2d | Not started | Targets 30–40% |
| **M8** | Master lock + sync unlock + wipe/demo script | App | M7 | 1d | Not started | `phase_7_2_mvp_launch` |
| **M9** | Tests (unit + integration) + env samples | App+Studio | M8 | 1.5d | Not started | Dry-run default |

**Estimated total:** ~14–17 engineering days across LaunchOS + Studio.

---

## 6. Acceptance criteria

| ID | Criterion | Status |
| --- | --- | --- |
| AC1 | Nav shows **MVP Launch**; unlocks only after Phase 7.1 lock | Done |
| AC2 | Homepage prefill yields 5–9 sections including Final CTA; founder must approve | Done |
| AC2b | Congratulatory alerts on homepage approve, MVP live, and baseline lock | Done |
| AC3 | Start build creates Studio MVP app **without** questionnaire | Not started |
| AC4 | Tenant `pgSchema` provisioned and returned to LaunchOS | Not started |
| AC5 | Progress UI shows founder milestones; technical details optional | Not started |
| AC6 | Published app emits views/signups/logins to LaunchOS ingest | Not started |
| AC7 | Measure UI shows URLs, charts, cohort, Day-14/30 retention vs >30–40% | Not started |
| AC8 | Dry-run works without GitHub/Vercel credentials | Not started |
| AC9 | CMS owns all founder-visible copy | Not started |

---

## 7. Non-goals

- Re-running painted-door CR_High experiments inside 7.2  
- Deep product analytics beyond homepage views / signup / login / retention windows  
- Studio intake questionnaire or Studio dashboard as founder UX  
- Auto-start build on PRD lock  
- Multi-region deploy, custom domains UI, billing, ads  
- Full RSI daily releases (optional later via Studio project flags)  
- Reworking 7.1 landing-promise parity (temporary bypass remains 7.1 concern)

---

## 8. References

- [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) § Phase E  
- [Mvp-Scoping-Scope-Build-Plan.md](./Mvp-Scoping-Scope-Build-Plan.md) · [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md)  
- [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md) (events / Studio client precedent)  
- [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md)  
- [Mvp-App-Build-API.md](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md)  
- Gentic Studio README / `PIPELINE_STAGES` / `advancePipeline`

---

## 9. Open points (remaining)

| ID | Question | Default until decided |
| --- | --- | --- |
| O1 | Freeze 7.1 on homepage save or only on Start build? | Freeze on **Start build** |
| O2 | Auto-advance Studio through implement, or pause before publish for founder confirm? | Auto through **implement**; founder confirms **publish** in Progress |
| O3 | Single Vercel project per founder MVP vs preview URL first? | Preview → promote on readiness lock |
| O4 | Day-30 required to lock baseline, or Day-14 sufficient? | Lock allowed at Day-14; Day-30 continues tracking |
| O5 | Concierge/WoZ Must-Haves — agent builds software stubs or ops checklists? | Software stubs + ops checklist in PRD seed |
| O6 | Reuse painted-door ingest route vs dedicated `/api/mvp-launch/events`? | **Dedicated** route (cleaner event names) |
