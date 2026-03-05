# Release v0.3.0 — Master release document

**Release version:** v0.3.0  
**Rlse mgmt owner:** Karthik Bacherao  
**Last updated:** 2026-02-21

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:#c00">**Not started**</span> | TBD |
| QA status | <span style="color:#c00">**Not started**</span> | TBD |
| Integration status | <span style="color:#c00">**Not started**</span> | TBD |
| Overall release status | <span style="color:#e67700">**Planning**</span> | TBD |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.3.0 is the next planned production release of the **Askable** platform after v0.2.0. Scope will draw from the v0.3.0 roadmaps in `apps/askable/askable-*.md` (e.g. load balancing, horizontal scaling, health monitoring, intent-based auto-open, recommended product URLs with open-redirect prevention, advanced monitoring, Redis caching, CDN). Final scope and dates to be set when v0.2.0 is complete.

**Timelines:** To be defined (e.g. code freeze, DEV complete, QA window, go/no-go, release date). Suggest targeting release **after** v0.2.0 (e.g. Q2 2026) once v0.2.0 is shipped.

**Scope:**

- **In scope (to be confirmed):** Features explicitly listed as v0.3.0 in askable-ws-server.md, askable-widget.md, askable-dashboard.md, askable-performance.md, askable-observability.md, askable-storage-scalability.md, askable-testing-testability.md (e.g. AS-WS-3-1 Load Balancing, AS-WIDGET-3-8 Intent-Based Auto-Open, AS-WIDGET-3-7 Recommended Product URLs, Redis caching, CDN, real-time alerting). Prioritization and phasing TBD.
- **Out of scope / deferred unless added:** Items explicitly marked for later versions; full dashboard UI; encryption at rest; comprehensive audit logging; horizontal scaling beyond what is in v0.3 roadmap.

**Project / apps:** Askable (apps/askable), Knowledge Service (apps/knowledge-service), Dashboard (apps/dashboard); shared packages (packages/ui, packages/lib, packages/database).

---

## Conversation summary emails — configured admins (current vs planned)

**Question:** Are there any features planned for this release or next to send emails **only to configured admins** as conversation summary emails?

**Current behavior (v0.2.0):**

- Conversation summary emails (website and phone/call) are sent only when **environment variables** are set: `ADMIN_EMAILS`, `CALL_SUMMARY_EMAIL`, or `WEBSITE_CONVERSATION_EMAIL`. So in practice, emails go only to the addresses configured in that global list (e.g. comma-separated in `.env`). There is no per-tenant or per-agent list in the database or CMS.
- Sending can be turned off with `SEND_WEBSITE_CONVERSATION_EMAILS=false` for website conversations.

**Planned for v0.3.0 / v0.2.0:**

- **No** feature is currently documented in the v0.2.0 or v0.3.0 roadmaps (askable-ws-server, askable-widget, askable-dashboard, prd, or rlse docs) for **per-tenant or per-agent “configured admins”** for conversation summary emails (e.g. tenant-specific admin email list stored in DB/CMS/dashboard).
- If the requirement is “only to configured admins” in the sense of “only to the global env list,” that is **already** the behavior.

**Recommendation:**

- To support **per-tenant or per-site admin emails** (e.g. tenant A’s summaries → tenant A’s admins only), add a new feature to the roadmap (e.g. in askable-ws-server or askable-dashboard) and optionally to this release’s scope once v0.3.0 scope is locked. This would likely involve: configurable admin email list per tenant/site (DB or CMS), and summary email logic resolving recipient list from that config instead of (or in addition to) env fallback.

---

## Planned scope (from askable docs — v0.3.0)

The following are **candidate** v0.3.0 features from `apps/askable/askable-*.md`. Final scope for v0.3.0 should be agreed by the team.

### Askable WS Server — v0.3.0

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| AS-WS-3-1 | Load Balancing Support | High | Multiple server instances with load balancing; sticky sessions, shared Redis state. |
| AS-WS-3-2 | Horizontal Scaling | High | Multi-instance deployment with shared state and session management. |
| AS-WS-2-2 | Health Monitoring Endpoints | High | HTTP health check, readiness/liveness probes, metrics endpoint. |
| AS-WS-2-3 | Enhanced Error Handling | High | Error categorization, retry logic, circuit breaker. |
| AS-WS-3-3 | Advanced Monitoring | Medium | APM, distributed tracing, performance profiling. |
| AS-WS-3-4 | Rate Limiting | Medium | Per-connection and per-IP rate limiting. |
| AS-WS-3-5 | Connection Timeout Configuration | Low | Configurable timeouts per protocol or agent. |
| AS-WS-3-6 | Hierarchical System Prompt & Compliance Builder | Medium | Implement the hierarchical System/User section prompt builder (system principles, voice guidelines, tool behaviors, values, optional compliance, guardrails) for WS and voice flows, with configurable, file-based role/industry compliance overlays. Design: `rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md`. |
| AS-WS-3-7 | Conversation & Query Context Builder | Medium | Implement a context builder pipeline that constructs structured conversation context and query context blocks using context transformers and resizers, driven by `AgentPromptContext`, `UserContextBlocks`, `ConversationContextBlocks`, and `PromptSizingConfig`, as defined in the system prompts design. Design: `rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md`. |

### Askable Widget — v0.3.0

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| AS-WIDGET-3-8 | Intent-Based Auto-Open Triggers | Medium | Auto-open/expand based on scroll, time-on-page, exit intent, etc. |
| AS-WIDGET-3-7 | Recommended Product URLs | Medium | Product URL display/redirect with allowlist and open-redirect prevention. |

### Askable Performance — v0.3.0

Performance / observability features for Askable are tracked in detail in `apps/askable/askable-performance.md`. For the **voice / Exotel call path**, see the latency analysis in `apps/askable/docs/exotel-call-timeline.md`.

| Feature ID | Feature | Priority | Description / Notes |
|-----------|---------|----------|---------------------|
| AS-PERF-2-1 | Redis Caching Layer | High | Implement Redis caching for agent configs, session data, and frequently accessed data. |
| AS-PERF-2-2 | CDN Integration | High | Integrate CDN for widget script delivery to reduce global latency. |
| AS-PERF-2-3 | Connection Pooling | High | Connection pooling for WS server to improve connection establishment speed. |
| AS-PERF-2-4 | Performance Monitoring | High | Comprehensive performance monitoring and metrics collection (APM, dashboards, alerting). |
| AS-PERF-2-5 | Database Query Optimization | Medium | Optimize queries, add indexes, and implement query monitoring. |
| AS-PERF-3-1 | Advanced Caching Strategies | High | Multi-level caching, cache warming, intelligent invalidation. |
| AS-PERF-3-2 | Load Balancing | High | Load balancing for WS servers and API endpoints. |
| AS-PERF-3-3 | Database Read Replicas | Medium | Read replicas and read/write splitting for improved read throughput. |
| AS-PERF-3-4 | Edge Computing | Medium | Edge functions for reduced global latency. |
| AS-PERF-3-5 | Performance Budgets | Low | Define and enforce performance budgets for bundles and load times. |
| AS-PERF-3-6 | DB Latency Optimisation for Call Setup Path | High | Bring DB reads on the Exotel call setup path (e.g. `getAgentConfigBySiteId`) down to ≤300ms, target 5–10ms in‑zone. See `apps/askable/docs/exotel-call-timeline.md` (Phase 1). |
| AS-PERF-3-7 | Redis Latency Optimisation for WS/Session Path | High | Bring Redis reads/writes on hot WS/session paths (e.g. `getSession`, phone mapping) down to ≈5ms per op. See `apps/askable/docs/exotel-call-timeline.md` (Phases 1–2). |

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | TBD | After v0.2.0 release |
| DEV complete | TBD | |
| UT complete | TBD | |
| QA – Smoke | TBD | |
| QA – Regression | TBD | |
| QA – Integration | TBD | |
| QA – Sign-off | TBD | |
| Go/no-go | TBD | Owner: Karthik Bacherao |
| Release date | TBD | e.g. Q2 2026 |

*Update target dates when v0.2.0 is complete and v0.3.0 scope is locked.*

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** Minimum threshold (e.g. 60%+ combined) as per project standards; measured via unit/integration/regression coverage. Exceptions documented in this doc.
- **Integration test pass rate:** 100% (or documented exceptions and process).
- **Regression run status:** All critical tests passing; process for known flakes or skipped tests documented.
- **Perf run status:** No critical regressions; performance tests run if defined.
- **Security test run status:** `npm audit` and secret scan run; no critical/high unmitigated; exceptions require rlse-mgmt owner approval and mitigation plan.
- **Open bugs:** See “Deciding on open bugs at release date” below.

### Deciding on open bugs at release date

- **P0 / P1:** No open P0 or P1 at go/no-go. Fix before release or slip release.
- **P2:** May ship with open P2 only if: (1) documented in “Open bugs and gating issues” below, (2) impact and mitigation/workaround described, (3) rlse-mgmt owner and tech lead approve.
- **P3+:** May be deferred with a tracking issue; list in open bugs with “defer” decision.
- **Approvers for shipping with known bugs:** Rlse mgmt owner + tech lead (or as per project).
- **Per-bug requirement:** Severity, impact, mitigation or workaround, and decision (ship / defer / fix before release) must be recorded in the open bugs section.

---

## Open bugs or other gating issues tracked by rlse-mgmt

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| *(none yet)* | | | | |

*Update this table as bugs are found or resolved. Keep it as the single place for gating items for v0.3.0.*

---

## Related docs

- [Release v0.2.0](../v0.2.0/rlse-doc.md) — previous release
- [Release v0.1.0](../v0.1.0/rlse-doc.md)
- **Askable platform:** `apps/askable/Askable.md`
- **v0.3.0 scope source:** `apps/askable/askable-*.md` (askable-ws-server.md, askable-widget.md, etc.)
- **Testing:** `.cursor/commands/testing/run-tests.md`
- **Security:** `.cursor/commands/security/run-security-checks.md`, optionally `run-audit-reports.md` before release

---

## Next steps

1. **Lock v0.2.0** — Complete and ship v0.2.0; run `.cursor/commands/rlse-mgmt/pre-release-checklist.md` and `.cursor/commands/rlse-mgmt/deploy-release.md`.
2. **Lock v0.3.0 scope and dates** — Confirm which v0.3.0 features ship and set code freeze, DEV complete, QA, and release target dates in this doc.
3. **Optional:** Add a feature for **per-tenant configured admin emails** for conversation summary emails to the roadmap and, if desired, to v0.3.0 scope.
4. **Pre-release** — When v0.3.0 dev is complete, run pre-release checklist and fix any failures.
5. **Deploy** — When checklist passes, use deploy-release command to ship.
