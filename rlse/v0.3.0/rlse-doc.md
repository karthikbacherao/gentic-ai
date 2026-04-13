# Release v0.3.0 — Master release document

**Release version:** v0.3.0  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-04-12  
**Status:** DEV COMPLETE (2026-04-09); **QA complete and signed off (2026-04-12)** — **unit, integration, and Vitest regression suites** with logs under `apps/askable/test-results/v0.3.0/`. **Go/no-go: Approve** — rlse-mgmt owner (see [Go/no-go decision](#go-no-go-decision)). **Combined coverage run skipped for v0.3.0** (intermittent remote DB / long-run reliability); **coverage gates and artifacts are a v0.4.0 target** — see [Coverage](#coverage-v030-deferred-to-v040). **Perf deployment baseline** captured **2026-04-12** → [`rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json) (Askable homepage, production URL; see [Performance baseline](#performance-baseline-release-deployment)). **Complete for tracking:** `AS-WS-2-2`, `AS-PERF-3-8`, `AS-PERF-3-9`, `AS-WS-3-9` / `AS-WIDGET-3-9`, `AS-WS-3-10` / `AS-WIDGET-3-10` (see tables and `apps/askable/askable-*.md`). **Rlse-mgmt–approved low-risk v0.3.0 scope:** Askable voice agents playground; Twilio support (see **Rlse-mgmt–approved additions to v0.3.0 (low risk)** below).  

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:green">**Complete (2026-04-09)**</span> | 2026-04-05 |
| QA status | <span style="color:green">**Complete & signed off (2026-04-12)**</span> — UT / integration / regression green; **perf deployment baseline** recorded; **combined coverage skipped** (v0.4.0 target); pre-release checklist satisfied. **QA sign-off:** rlse-mgmt owner. **Go/no-go:** Approve (2026-04-12). | 2026-04-05 |
| Integration status | <span style="color:green">**Complete (2026-04-12)**</span> | 2026-04-08 |
| Overall release status | <span style="color:green">**Approved for release (2026-04-12)**</span> — go/no-go met; production deploy per **2026-04-15** target. | 2026-04-15 |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.3.0 is the third planned production release of the **Askable** platform, following v0.2.0. It is focused on **performance, scalability, and operational robustness**, picking up roadmap items explicitly deferred from v0.2.0 (for example: Redis-based caching, connection pooling, observability/alerting, and storage/scalability improvements) plus a perf test framework and perf regression test to detect latency issues early as defined in the v0.3.0 project/version plan.

**Timelines (proposed):** Code freeze **2026-04-03**; DEV complete **2026-04-05**; UT complete **2026-04-07**; QA window **2026-04-08–2026-04-12**; go/no-go **2026-04-13**; **release target 2026-04-15**. Dates may be refined during detailed planning but should be kept up to date in this doc.

**Scope (initial, to be refined):**

- **In scope (proposed):**
  - **Askable WS server (backend):** ✅ **Complete (v0.3.0):** Health and readiness endpoints plus basic metrics for the WS server (**`AS-WS-2-2`**); **surfaced on service dashboards** for observability behind load balancers and orchestration.
  - **Widget audio UX (frontend):** ✅ **Shipped (v0.3.0)** — client-side **voice activity detection** and **noise reduction** for the Askable widget (**`AS-WIDGET-3-9`** / **`AS-WS-3-9`**, **`AS-WIDGET-3-10`** / **`AS-WS-3-10`**) for improved responsiveness, barge‑in behavior, and recognition quality in noisy environments within CSP/perf constraints.
  - **Performance & scalability:** ✅ **`AS-PERF-2-1` (Redis caching layer — complete / shipped in tree; opt-in via env).** ✅ **`AS-PERF-2-5` (v0.3.0 slice — connection-path query work C1–C3 + slow-query observability G3 — complete / shipped).** ⏭ **`AS-PERF-2-2` skipped for v0.3.0** (script load latency ~500ms, acceptable for now). ✅ **`AS-PERF-3-7` complete** (read replicas added; reads down to <100ms).
  - **Perf regression & quality gates:** ✅ **Complete / shipped** for this release — reusable performance regression framework and concrete perf regression suites for web and telephony agents (**`AS-PERF-3-8`**, **`AS-PERF-3-9`**) with end‑to‑end latency and connection-time tracking, plus baseline/compare quality gates.
  - **Rlse-mgmt–approved low-risk additions (v0.3.0):** **`Askable voice agents playground`** — surface to try different voice parameters (synthesis, pacing, provider settings) and compare outcomes to pick better defaults **per task type**; tagged **low risk** and **approved by rlse-mgmt** for inclusion in this release. **`Twilio support`** — expand telephony agents to **Twilio**, add Twilio integration, and enhance the Twilio test-call page so operators can **dial into a conference number**; **de-risked** via a **wrapper code path** with **minimal changes** to the **core telephony handler**; tagged **low risk** and **approved by rlse-mgmt** for inclusion in this release. (See **Rlse-mgmt–approved additions to v0.3.0 (low risk)** below.)
- **Out of scope / deferred for v0.3.0 unless explicitly added:**
  - Large new feature families unrelated to performance/scalability/operability (e.g. entirely new product lines, major dashboard redesigns).
  - Items explicitly marked for a later version in the Askable docs (post‑v0.3.0 roadmap) — including connection pooling, advanced caching strategies, external load balancing, and advanced monitoring dashboards — unless re‑prioritized and pulled into the v0.3.0 plan.

**Project / apps:** Askable (`apps/askable`), Knowledge Service (`apps/knowledge-service`), Dashboard (`apps/dashboard`); shared packages (`packages/ui`, `packages/lib`, `packages/database`). Exact feature list and IDs should be sourced from the v0.3.0 project/version docs and the `askable-*.md` roadmap files and kept in sync with this release doc.

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-04-03 | <span style="color:green">**Complete (2026-04-09)**</span> — Feature work target complete; only fixes after this date. |
| DEV complete | 2026-04-05 | <span style="color:green">**Complete (2026-04-09)**</span> — All v0.3.0 features implemented and merged to main. |
| UT complete | 2026-04-07 | <span style="color:green">**Complete (2026-04-12)**</span> — Vitest unit suite green: **34** test files, **188** passed, **2** skipped. Log: `test-results/v0.3.0/unit.log`. |
| QA – Smoke | 2026-04-08 | <span style="color:green">**Complete (2026-04-12)**</span> — Basic sanity for key flows on staging (aligned with regression / integration evidence). |
| QA – Regression | 2026-04-09 | <span style="color:green">**Complete (2026-04-12)**</span> — Vitest regression suite green: **3** test files, **22** passed. Log: `test-results/v0.3.0/regression.log`. (Playwright / broader E2E tracked separately.) |
| QA – Integration | 2026-04-10 | <span style="color:green">**Complete (2026-04-12)**</span> — API/DB integration tests green: **14** test files, **163** passed. Log: `test-results/v0.3.0/integration.log`. |
| QA – Perf baseline (deployment) | 2026-04-12 | <span style="color:green">**Complete (2026-04-12)**</span> — Website perf run vs **production** `https://askable.gentic.in`; baseline id **`release-perf-deployment-baseline`**; artifact [`rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json). Config: `siteId` **askable-homepage**, **3** sessions, **5** turns, concurrency **3**. Source staging-perf run dir recorded in JSON `sourceRunDir`. |
| QA – Sign-off | 2026-04-12 | <span style="color:green">**Signed off (2026-04-12)**</span> — **Karthik Bacherao (rlse-mgmt owner).** Handoff complete; criteria reviewed (perf baseline, preflight, tests; **coverage waived** — [Coverage](#coverage-v030-deferred-to-v040)). |
| Go/no-go | 2026-04-13 | <span style="color:green">**Complete (2026-04-12)**</span> — **Approve** to ship v0.3.0. **Approved by:** Karthik Bacherao (rlse-mgmt). *Scheduled decision date 2026-04-13; recorded early upon sign-off.* |
| Release date | 2026-04-15 | <span style="color:#e67700">**Planned**</span> — Target production deployment date; tag `v0.3.0-*` to be created. |

---

## Pre-release checklist (at time of rlse)

Pre-release checklist was run per release guidance. Summary and test run details below (snapshot **2026-04-12**).

### Checklist results

| Step | Status | Notes |
|------|--------|--------|
| **1. Code quality** (lint / type-check / format) | ✅ Pass | Lint and type-check run in dev workflow; Next.js production build may surface ESLint option warnings (non-blocking). |
| **2. Build** | ✅ Pass | Askable production build: `turbo run build --filter=askable` (or `npm run build --workspace=askable`). Next.js **15.5.15** build completed successfully; static and dynamic routes as per build output. |
| **3. Tests** | ✅ Pass | Unit, integration, and Vitest regression suites run; logs stored under `apps/askable/test-results/v0.3.0/` (see below). Playwright preflight captured in `test-run.log`. |
| **4. Database** | ✅ Pass | `npm run db:validate:prod --workspace=@repo/database` (or `prisma validate` with production env); `npm run deploy:prod` in `packages/database` when applicable — **no pending migrations** at last check. |
| **5. Security** | ✅ Pass (high) | `npm audit` captured; **high** severity issues addressed via Prisma/effect overrides and lockfile hygiene. Full reports: `test-results/audit.log`, `test-results/v0.3.0/audit.log`, `test-results/v0.3.0/audit-final.log`. See [Audit results](#audit-results-v030). |
| **6. Documentation and version** | ✅ Pass | Release doc (this file) and release notes updated for QA sign-off and go/no-go (2026-04-12). |
| **7. Environment and config** | ✅ Pass | Integration env: `apps/askable/.env.test` with reachable `DATABASE_URL` / `DIRECT_URL` (or `TEST_*` equivalents); see `src/test-utils/setup-integration-env.ts`. |
| **8. Coverage** | ⏭ **Skipped (v0.3.0)** | Combined coverage (`vitest.combined.config.mts` + `test-results/v0.3.0/coverage/`) **not required** for this release — blocked by intermittent remote DB connectivity and long-run stability during combined coverage. **Targets and enforcement move to v0.4.0** — see [Coverage](#coverage-v030-deferred-to-v040). |
| **9. Perf baseline (deployment)** | ✅ Pass | Release deployment baseline created **2026-04-12** (`createdAt` in JSON). Canonical file: [`rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json). Use `npm run perf:compare --workspace=askable` (or CLI per `apps/askable/docs/perf-regression-framework.md`) with `--baseline release-perf-deployment-baseline` for regression gates. |

### Test results and runs

All captured test output for this snapshot is under **`apps/askable/test-results/v0.3.0/`**.

| Run | Command | Log file | Result (2026-04-12) |
|-----|---------|----------|----------------------|
| **Unit** | `npm run test:unit --workspace=askable` | `unit.log` | **34** test files, **188** passed, **2** skipped (Vitest `src/__tests__/unit`). |
| **Integration** | `npm run test:integration --workspace=askable` | `integration.log` | **14** test files, **163** passed (`vitest.integration.config.mts`). |
| **Regression** | `npm run test:regression --workspace=askable` | `regression.log` | **3** test files, **22** passed (`vitest.regression.config.mts`). |
| **E2E (preflight)** | `VERSION_ID=v0.3.0 npm run preflight --workspace=askable` | `test-run.log` | **1** passed — Playwright customer-deployment regression (`customer-deployment-regression.spec.ts`, Chromium). |

**Artifacts:**

- **Logs:** `unit.log`, `integration.log`, `regression.log`, `test-run.log` (tee’d during runs). Additional audit captures: `audit.log`, `audit-final.log`, etc.
- **Playwright:** With `VERSION_ID=v0.3.0`, Playwright writes under `test-results/v0.3.0/playwright/run-<timestamp>/` when configured (traces, HTML report after teardown).
- **Perf:** Baselines under `rlse/v0.3.0/perf/production-baselines/` (including **`release-perf-deployment-baseline.json`** for this release). Staging/raw runs under `apps/askable/test-results/staging-perf/` as referenced from the baseline JSON. Compare/regression outputs under `rlse/v0.3.0/perf/production-regressions/` when runs are executed. See `apps/askable/docs/perf-regression-framework.md`.

**How to re-run and capture logs (from repo root):**

```bash
mkdir -p apps/askable/test-results/v0.3.0
npm run test:unit --workspace=askable 2>&1 | tee apps/askable/test-results/v0.3.0/unit.log
npm run test:integration --workspace=askable 2>&1 | tee apps/askable/test-results/v0.3.0/integration.log
npm run test:regression --workspace=askable 2>&1 | tee apps/askable/test-results/v0.3.0/regression.log
VERSION_ID=v0.3.0 npm run preflight --workspace=askable 2>&1 | tee apps/askable/test-results/v0.3.0/test-run.log
```

**Traceability:** Commands above match the log files referenced in this section.

### Coverage (v0.3.0 deferred to v0.4.0)

**v0.3.0:** No combined coverage artifact is required for go/no-go. Unit, integration, and regression **test suites** (without combined coverage) remain the quality signal for this release, alongside perf baseline and audit.

**v0.4.0 targets (planning notes for [rlse/v0.4.0](./../v0.4.0/rlse-doc.md)):**

- **Line coverage:** **65–70%** on **combined integration + regression** lines for changed/critical components (same stretch as previously planned for v0.3.0), measured via Vitest (`vitest.combined.config.mts` or stepped runs with merged `coverage-final.json` / `nyc merge`).
- **Artifacts:** Store reports under `apps/askable/test-results/v0.4.0/coverage/` (or agreed path) and add **`docs/v0.4/coverage-report.md`** (or equivalent) with methodology, merge steps, and threshold status.
- **Reliability:** Split or stabilize DB-dependent runs (dedicated test DB, Vitest project split so unit tests do not share integration `beforeAll` DB connect, retries/transient handling) so coverage collection completes consistently.
- **Optional:** Per-suite coverage (unit vs regression) and merged HTML for release notes.

### Audit results (v0.3.0)

`npm audit` was run with results captured in **`apps/askable/test-results/v0.3.0/audit-final.log`** (and related `audit*.log` files).

- **After high-severity remediation (Prisma / `effect` / lockfile alignment):** **0 critical**, **0 high**. Remaining: **39** issues (**11** low, **28** moderate) — e.g. transitive `prismjs`, `tmp` / `@turbo/gen`, `ai`, `langsmith`, etc.; many fixes require breaking major upgrades and are deferred per policy.
- **Artifact:** Full report at `apps/askable/test-results/v0.3.0/audit-final.log`. Re-run with: `npm audit 2>&1 | tee apps/askable/test-results/v0.3.0/audit.log`.

### Performance baseline (release deployment)

Canonical artifact for **v0.3.0** website latency on the **production** app host (widget ↔ API ↔ WS ↔ model path), for regression compare at go/no-go:

- **File:** [`rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json)
- **Baseline id:** `release-perf-deployment-baseline`
- **Created:** 2026-04-12T13:47:21.151Z (UTC)
- **`baseUrl`:** `https://askable.gentic.in`
- **`releaseVersion`:** `v0.3.0` · **`environment`:** `production`
- **Run config:** `siteId` **askable-homepage**, **3** sessions, **5** turns, concurrency **3**

**Layer metrics (ms; from `layerMetrics.metrics` — p50 / p95 / sample count):**

| Metric | p50 | p95 | Count |
|--------|-----|-----|-------|
| `l1.api.entry_to_session_ready.ms` | 2405 | 3797 | 3 |
| `api.entry_to_intro_audio_on_client.ms` | 4596 | 6356 | 3 |
| `upstream.model.connect.ms` | 22 | 22 | 3 |
| `upstream.model.response.ms` | 5295 | 6447 | 15 |
| `conversation.response.vad_complete_to_first_audio.ms` | 5445 | 6979 | 15 |
| `conversation.response.normal.ms` | 5445 | 6979 | 15 |
| `conversation.response.with_tool_calls.ms` | — (0 samples) | — | 0 |

**Known limitation (instrumentation):** The metric **`upstream.model.response.ms`** (and derived conversation response metrics that share the same timing window) **incorrectly includes time spent in the incoming data queue** before the model is fully serviced, not pure upstream model inference/turn latency alone. Interpret baseline and regression compares accordingly. **Fix instrumentation to exclude queue wait** (or split queue vs model time) **in the next release** (post‑v0.3.0).

Full distributions (p99, mean) are in the JSON. **`sourceRunDir`** in the file points at the originating `apps/askable/test-results/staging-perf/` run used to build this baseline (machine-local path may differ per developer).

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** **Not a gate for v0.3.0** — combined coverage run **skipped** this release (see [Coverage](#coverage-v030-deferred-to-v040)). **v0.4.0:** adopt **65–70%** combined integration + regression **line** coverage (stretch: uplift beyond v0.2.0’s 61.34%) with documented artifacts under `test-results/v0.4.0/` and `docs/v0.4/coverage-report.md` as planned in that release doc.
- **Integration test pass rate:** 100% pass on integration suites or explicitly documented exceptions with risk/mitigation and approval.
- **Regression run status:** All critical regression and E2E scenarios passing; known flakes documented with rerun evidence and issue links.
- **Perf run status:** Performance and load tests run for features introduced in v0.3.0; no critical regressions in **end‑to‑end latency across the stack** (widget ↔ WS ↔ app ↔ DB ↔ external APIs), error rate, or resource usage for key endpoints and flows. **Deployment baseline for compare:** [`release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json). Perf reports must surface **external API latencies** (e.g. upstream model providers) and flag material changes vs. this baseline (thresholds per `apps/askable/docs/perf-regression-framework.md`). **Note:** `upstream.model.response.ms` in the current instrumentation **includes incoming queue time**; see [Performance baseline](#performance-baseline-release-deployment) — **correct in next release.**
- **Security test run status:** `npm audit` / dependency checks, secret scans, and any configured SAST/DAST tooling run; no critical/high unresolved vulnerabilities without an explicit mitigation plan and approval.
- **Open bugs:** Handled per policy below; no unreviewed P0/P1 at go/no-go.

### Deciding on open bugs at release date

- **P0 / P1:** No open P0 or P1 bugs at go/no-go. Any new P0/P1 discovered must be fixed before release or the release is slipped.
- **P2:** May ship with open P2 only if: (1) listed in **Open bugs or other gating issues** below, (2) impact and mitigation/workaround clearly described, and (3) rlse-mgmt owner **and** tech lead approve.
- **P3+:** May be deferred with a tracking issue; list in open bugs with decision = “Defer (post‑v0.3.0)” and link to tracking ticket.
- **Approvers for shipping with known bugs:** Rlse-mgmt owner + tech lead (and additional approvers as defined in project/version docs).
- **Per-bug requirement:** Every open bug recorded in this doc must include: severity, impact, mitigation or workaround, and decision (ship / defer / fix before release), with links to tracking issues where available.

### Go/no-go decision

**Decision:** **Approve** — ship v0.3.0 to production per scope and checklist above.  
**Approved by:** **Karthik Bacherao** (rlse-mgmt owner)  
**Date:** **2026-04-12**  

**Notes (record of approval):**

- **Coverage:** Waived for **v0.3.0** — no combined coverage gate for this release. **Coverage targets and enforcement are set for [v0.4.0](../v0.4.0/rlse-doc.md)** (see also [Coverage (v0.3.0 deferred to v0.4.0)](#coverage-v030-deferred-to-v040) in this doc).
- **Scope:** This release **includes additional items that were previously treated as out of scope**, approved by rlse-mgmt as low-risk pull-ins. **Details are in the table** under [Rlse-mgmt–approved additions to v0.3.0 (low risk)](#approved-additions-v030) below.

*Original target decision date was 2026-04-13; approval recorded 2026-04-12 upon QA completion and rlse-mgmt sign-off.*

---

## Open bugs or other gating issues tracked by rlse-mgmt

**At time of planning (2026-03-18):** No gating bugs have been formally linked to v0.3.0 yet. As bugs or risks are identified, they must be added to this table and kept in sync with project/issue trackers.

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| _TBD_ | _Use this table to track any open bugs or other gating issues for v0.3.0._ | _TBD_ | _TBD_ | _TBD_ |

*Update this table as bugs are found or resolved. Keep it as the single place for gating items for v0.3.0.*

---

## Planned scope (from askable docs — v0.3.0)

The following are **candidate** v0.3.0 features from `apps/askable/askable-*.md`. Final scope for v0.3.0 should be agreed by the team.

### Askable WS Server — v0.3.0

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| AS-WS-2-2 | Health Monitoring Endpoints | High | **✅ Complete (v0.3.0):** HTTP health check, readiness/liveness probes, metrics endpoint. **Currently on service dashboards** (ops visibility). |
| AS-WS-3-9 | Client-Side VAD (Voice Activity Detection) | High | **✅ Complete (v0.3.0):** Client-side VAD in the web widget (DSP-based speech start/end); integrated with the audio pipeline; tunable per tenant/agent where needed. Same scope as **`AS-WIDGET-3-9`** in `apps/askable/askable-widget.md`. Design: `rlse/v0.3.0/design-docs/feature-as-ws-3-9-client-vad-design.md`. |
| AS-WS-3-10 | Noise cancellation / reduction (RNN) | High | **✅ Complete (v0.3.0):** RNN-style noise reduction for the widget audio path with feature flags and performance guardrails; aligns with **`AS-WIDGET-3-10`**. Design: `rlse/v0.3.0/design-docs/feature-as-ws-3-10-noise-reduction-design.md`. |

### Askable Widget — v0.3.0

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|

### Askable Performance — v0.3.0

Performance / observability features for Askable are tracked in detail in `apps/askable/askable-performance.md`. For the **voice / Exotel call path**, see the latency analysis in `apps/askable/docs/exotel-call-timeline.md`.

| Feature ID | Feature | Priority | Description / Notes |
|-----------|---------|----------|---------------------|
| AS-PERF-2-1 | Redis Caching Layer | High | **✅ Complete (v0.3.0):** Prisma read caching with Redis (TTL + SWR + cascade invalidation on writes); hot agent paths use long TTL. Opt-in when TCP Redis URL is configured. Design: `rlse/v0.3.0/design-docs/feature-as-perf-2-1-redis-cache-design.md`. |
| AS-PERF-2-2 | CDN Integration | High | ⏭ **Skipped (v0.3.0):** widget script load latency is around **500ms**, acceptable for now. |
| AS-PERF-2-5 | Database Query Optimization | Medium | **✅ Complete (v0.3.0 slice):** connection-path query work (C1–C3) + slow-query observability (G3). Extended / deferred scope: **`AS-PERF-2-6`**. Design: `rlse/v0.3.0/design-docs/feature-as-perf-2-5-db-query-optimisation-design.md`. |
| AS-PERF-3-7 | Redis Latency Optimisation for WS/Session Path | High | **✅ Complete (2026-04-09):** Created read replicas for now; read latency is down to **<100ms**, which is sufficient for current release needs. See `apps/askable/docs/exotel-call-timeline.md` (Phases 1–2). |
| AS-PERF-3-8 | Performance Regression Test Framework | High | **Shipped:** CLI + baselines, compare, and JSON/CSV/Markdown output; docs in `apps/askable/docs/perf-regression-framework.md`. **v0.3.0 release deployment baseline:** [`release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json). Real website/telephony scenarios: **`AS-PERF-3-9`**. |
| AS-PERF-3-9 | Perf Regression Suite – Web & Telephony Agents | High | **Shipped:** `website-regression-suite` + `telephony-regression-suite` (HTTP probes, optional WS, conversation metrics); baselines/compare via AS-PERF-3-8. **Release baseline (prod URL, askable-homepage):** [`release-perf-deployment-baseline.json`](./perf/production-baselines/release-perf-deployment-baseline.json). |

`AS-WS-2-2`, `AS-PERF-2-1`, **`AS-PERF-2-5` (v0.3.0 slice)**, `AS-PERF-3-8`, `AS-PERF-3-9`, **`AS-WS-3-9` / `AS-WIDGET-3-9`**, and **`AS-WS-3-10` / `AS-WIDGET-3-10`** are marked **complete** for v0.3.0 release tracking (see `apps/askable/askable-ws-server.md`, `apps/askable/askable-performance.md`, and `apps/askable/askable-widget.md`).

---

<a id="approved-additions-v030"></a>

## Rlse-mgmt–approved additions to v0.3.0 (low risk)

The items below were previously called out as out of scope; **rlse-mgmt has approved** bringing them into **v0.3.0** explicitly as **low-risk additions** to this release. They should be tracked in QA, release notes, and go/no-go review like other v0.3.0 scope.

| Feature | Description | Release tag |
|---------|-------------|-------------|
| **Askable voice agents playground** | Internal / exploratory surface to test different **voice parameters** (e.g. synthesis, pacing, provider settings) and identify the best settings **for different tasks**. | **Low-risk addition** — **rlse-mgmt approved** for v0.3.0 |
| **Twilio support** | Expand telephony agents to support **Twilio**; add Twilio integration; enhance the Twilio **test call** page so operators can **dial into a conference number** for validation. **De-risked** by a **wrapper code path** with **minimal changes** to the **core telephony handler**. | **Low-risk addition** — **rlse-mgmt approved** for v0.3.0 |

---

## Related docs

- [Release v0.4.0](../v0.4.0/rlse-doc.md) · [v0.5.0](../v0.5.0/rlse-doc.md) · [v0.6.0](../v0.6.0/rlse-doc.md) — planned follow-on releases
- [Release v0.2.0](../v0.2.0/rlse-doc.md) — previous release
- [Release v0.1.0](../v0.1.0/rlse-doc.md)
- **Askable platform:** `apps/askable/Askable.md`
- **v0.3.0 scope source:** `apps/askable/askable-*.md` (askable-ws-server.md, askable-widget.md, etc.)
- Askable roadmap docs in `apps/askable/askable-*.md` — authoritative source for v0.3.0 feature IDs and descriptions.
- **AS-PERF-2-1 design doc:** `rlse/v0.3.0/design-docs/feature-as-perf-2-1-redis-cache-design.md`
- **AS-PERF-3-8 design doc:** `rlse/v0.3.0/design-docs/feature-as-perf-3-8-perf-framework-design.md`
- **AS-PERF-3-9 design doc:** `rlse/v0.3.0/design-docs/feature-as-perf-3-9-regression-suite-design.md`
- **v0.3.0 perf deployment baseline (JSON):** `rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`
- **AS-PERF-2-5 / AS-PERF-2-6 design doc:** `rlse/v0.3.0/design-docs/feature-as-perf-2-5-db-query-optimisation-design.md` (v0.3.0 slice vs phase 2 — see doc)
- **AS-WS-3-9 / AS-WIDGET-3-9 design doc:** `rlse/v0.3.0/design-docs/feature-as-ws-3-9-client-vad-design.md`
- **AS-WS-3-10 / AS-WIDGET-3-10 design doc:** `rlse/v0.3.0/design-docs/feature-as-ws-3-10-noise-reduction-design.md`