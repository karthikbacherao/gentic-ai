# Release v0.3.0 — Master release document

**Release version:** v0.3.0  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-04-09  
**Status:** DEV COMPLETE (2026-04-09); QA in progress. **Complete for tracking:** `AS-PERF-3-8`, `AS-PERF-3-9`, `AS-WS-3-9` / `AS-WIDGET-3-9`, `AS-WS-3-10` / `AS-WIDGET-3-10` (see tables and `apps/askable/askable-*.md`).  

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:green">**Complete (2026-04-09)**</span> | 2026-04-05 |
| QA status | <span style="color:#e67700">**In progress**</span> | 2026-04-05 |
| Integration status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-04-08 |
| Overall release status | <span style="color:green">**Planned (Committed)**</span> | 2026-04-15 |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.3.0 is the third planned production release of the **Askable** platform, following v0.2.0. It is focused on **performance, scalability, and operational robustness**, picking up roadmap items explicitly deferred from v0.2.0 (for example: Redis-based caching, connection pooling, observability/alerting, and storage/scalability improvements) plus a perf test framework and perf regression test to detect latency issues early as defined in the v0.3.0 project/version plan.

**Timelines (proposed):** Code freeze **2026-04-03**; DEV complete **2026-04-05**; UT complete **2026-04-07**; QA window **2026-04-08–2026-04-12**; go/no-go **2026-04-13**; **release target 2026-04-15**. Dates may be refined during detailed planning but should be kept up to date in this doc.

**Scope (initial, to be refined):**

- **In scope (proposed):**
  - **Askable WS server (backend):** Health and readiness endpoints plus basic metrics for the WS server (**`AS-WS-2-2`**), to make the service observable and safe to run behind load balancers and orchestration systems.
  - **Widget audio UX (frontend):** ✅ **Shipped (v0.3.0)** — client-side **voice activity detection** and **noise reduction** for the Askable widget (**`AS-WIDGET-3-9`** / **`AS-WS-3-9`**, **`AS-WIDGET-3-10`** / **`AS-WS-3-10`**) for improved responsiveness, barge‑in behavior, and recognition quality in noisy environments within CSP/perf constraints.
  - **Performance & scalability:** ✅ **`AS-PERF-2-1` (Redis caching layer — complete / shipped in tree; opt-in via env).** ✅ **`AS-PERF-2-5` (v0.3.0 slice — connection-path query work C1–C3 + slow-query observability G3 — complete / shipped).** ⏭ **`AS-PERF-2-2` skipped for v0.3.0** (script load latency ~500ms, acceptable for now). ✅ **`AS-PERF-3-7` complete** (read replicas added; reads down to <100ms).
  - **Perf regression & quality gates:** ✅ **Complete / shipped** for this release — reusable performance regression framework and concrete perf regression suites for web and telephony agents (**`AS-PERF-3-8`**, **`AS-PERF-3-9`**) with end‑to‑end latency and connection-time tracking, plus baseline/compare quality gates.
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
| UT complete | 2026-04-07 | <span style="color:#e67700">**Planned**</span> — Unit tests green; coverage snapshot captured. |
| QA – Smoke | 2026-04-08 | <span style="color:#e67700">**In progress**</span> — Basic sanity for key flows on staging. |
| QA – Regression | 2026-04-09 | <span style="color:#e67700">**In progress**</span> — Full regression suite (`npm run test:regression`, E2E) on target branch. |
| QA – Integration | 2026-04-10 | <span style="color:#e67700">**Planned**</span> — API/DB/integration tests on staging; perf and load checks as applicable. |
| QA – Sign-off | 2026-04-12 | <span style="color:#e67700">**Planned**</span> — QA sign-off and handoff to rlse-mgmt for go/no-go. |
| Go/no-go | 2026-04-13 | <span style="color:#e67700">**Planned**</span> — Decision meeting; owner: rlse-mgmt + tech lead. |
| Release date | 2026-04-15 | <span style="color:#e67700">**Planned**</span> — Target production deployment date; tag `v0.3.0-*` to be created. |

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** Minimum **65–70%** combined integration + regression **line** coverage for changed/critical components (stretch: uplift overall coverage beyond v0.2.0’s 61.34%). Measured via existing coverage tooling (Vitest + Playwright) with `VERSION_ID=v0.3.0` and documented in coverage reports under `apps/askable/test-results/v0.3.0/coverage/`.
- **Integration test pass rate:** 100% pass on integration suites or explicitly documented exceptions with risk/mitigation and approval.
- **Regression run status:** All critical regression and E2E scenarios passing; known flakes documented with rerun evidence and issue links.
- **Perf run status:** Performance and load tests run for features introduced in v0.3.0; no critical regressions in **end‑to‑end latency across the stack** (widget ↔ WS ↔ app ↔ DB ↔ external APIs), error rate, or resource usage for key endpoints and flows. Perf reports must explicitly surface and track **external API latencies** (e.g. upstream model providers, telephony, third‑party APIs) and flag material changes vs. v0.2.0 baselines (thresholds and baselines documented in perf spec docs).
- **Security test run status:** `npm audit` / dependency checks, secret scans, and any configured SAST/DAST tooling run; no critical/high unresolved vulnerabilities without an explicit mitigation plan and approval.
- **Open bugs:** Handled per policy below; no unreviewed P0/P1 at go/no-go.

### Deciding on open bugs at release date

- **P0 / P1:** No open P0 or P1 bugs at go/no-go. Any new P0/P1 discovered must be fixed before release or the release is slipped.
- **P2:** May ship with open P2 only if: (1) listed in **Open bugs or other gating issues** below, (2) impact and mitigation/workaround clearly described, and (3) rlse-mgmt owner **and** tech lead approve.
- **P3+:** May be deferred with a tracking issue; list in open bugs with decision = “Defer (post‑v0.3.0)” and link to tracking ticket.
- **Approvers for shipping with known bugs:** Rlse-mgmt owner + tech lead (and additional approvers as defined in project/version docs).
- **Per-bug requirement:** Every open bug recorded in this doc must include: severity, impact, mitigation or workaround, and decision (ship / defer / fix before release), with links to tracking issues where available.

### Go/no-go decision (to be filled at release time)

**Decision:** _TBD_  
**Approved by:** _TBD_  
**Date:** _TBD_  

This section must be updated at the time of the go/no-go meeting, once the criteria above and the open bugs table have been reviewed.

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
| AS-WS-2-2 | Health Monitoring Endpoints | High | HTTP health check, readiness/liveness probes, metrics endpoint. |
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
| AS-PERF-3-8 | Performance Regression Test Framework | High | **Shipped:** CLI + stub suites, baselines, compare, and JSON/CSV/Markdown output under `apps/askable/test-results/v0.3.0/perf/`; docs in `apps/askable/docs/perf-regression-framework.md`. Real website/telephony scenarios: **`AS-PERF-3-9`**. |
| AS-PERF-3-9 | Perf Regression Suite – Web & Telephony Agents | High | **Shipped:** `website-regression-suite` + `telephony-regression-suite` (HTTP probes, optional WS, stub conversation metrics); baselines/compare via AS-PERF-3-8. See `apps/askable/docs/perf-regression-framework.md`. |

`AS-PERF-2-1`, **`AS-PERF-2-5` (v0.3.0 slice)**, `AS-PERF-3-8`, `AS-PERF-3-9`, **`AS-WS-3-9` / `AS-WIDGET-3-9`**, and **`AS-WS-3-10` / `AS-WIDGET-3-10`** are marked **complete** for v0.3.0 release tracking (see `apps/askable/askable-performance.md` and `apps/askable/askable-widget.md`).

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
- **AS-PERF-2-5 / AS-PERF-2-6 design doc:** `rlse/v0.3.0/design-docs/feature-as-perf-2-5-db-query-optimisation-design.md` (v0.3.0 slice vs phase 2 — see doc)
- **AS-WS-3-9 / AS-WIDGET-3-9 design doc:** `rlse/v0.3.0/design-docs/feature-as-ws-3-9-client-vad-design.md`
- **AS-WS-3-10 / AS-WIDGET-3-10 design doc:** `rlse/v0.3.0/design-docs/feature-as-ws-3-10-noise-reduction-design.md`