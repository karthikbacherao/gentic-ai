# Release v0.future — Future / backlog release tracker

**Release version:** v0.future  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-03-18  
**Status:** Planning / Backlog — tracking future release candidates, not yet scheduled.  

---

## Status (top-level)

> This release represents **future / backlog work** rather than a scheduled drop. Dates here are placeholders until specific features are pulled into concrete versions (e.g. v0.3.0, v0.4.0).

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:#c00">**Not scheduled**</span> | TBD |
| QA status | <span style="color:#c00">**Not scheduled**</span> | TBD |
| Integration status | <span style="color:#c00">**Not scheduled**</span> | TBD |
| Overall release status | <span style="color:#e67700">**Future / Backlog**</span> | TBD |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked / Not scheduled*

---

## Executive summary

`v0.future` is a **placeholder / backlog release** used to track **future candidate features and fixes** that are **not yet assigned** to a concrete semantic version (e.g. v0.3.0, v0.4.0). Items listed here may be:

- Lower‑priority roadmap items that won’t fit into the current planned release.
- Exploratory or speculative features that need further design or validation.
- Deferred work from earlier releases that should remain visible but un‑scheduled.

When planning a new concrete release, features from `v0.future` can be **pulled into** that release’s project/version doc and removed or re‑annotated here.

**Timelines:** Not yet defined — this document is not intended to be directly shipped as a release. When items are moved out into a specific version (e.g. v0.4.0), timelines and go/no-go criteria are defined in that version’s release doc.

**Scope:** All out‑of‑band or future items that do not yet belong to a specific version but should remain visible to rlse‑mgmt and product/engineering leads.

---

## Timeline (placeholder)

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | TBD | Will be defined when/if this backlog is converted into a concrete release. |
| DEV complete | TBD | |
| UT complete | TBD | |
| QA – Smoke | TBD | |
| QA – Regression | TBD | |
| QA – Integration | TBD | |
| QA – Sign-off | TBD | |
| Go/no-go | TBD | Owner: rlse-mgmt + tech lead (if/when scheduled). |
| Release date | TBD | |

---

## Go/no-go decision criteria (if converted to a real release)

If `v0.future` (or a subset of its scope) is ever converted into a concrete release (e.g. v0.4.0), that release must define its own **specific** go/no-go criteria. Until then, this section provides a **default template**:

- **Code coverage:** Minimum threshold appropriate for the release (e.g. 65–70%+ combined integration + regression for changed/critical paths), measured via the standard coverage pipeline.
- **Integration test pass rate:** 100% pass on integration suites or clearly documented exceptions with risk/mitigation and approvals.
- **Regression run status:** All critical regression and E2E scenarios green; known flakes documented and mitigated.
- **Perf run status:** No critical performance regressions for affected components; perf tests run as defined in associated perf specs.
- **Security test run status:** Security checks (dependency audit, secret scans, etc.) run; no unresolved critical/high issues without explicit mitigation and approval.
- **Open bugs:** Follow the project’s standard rules for P0/P1/P2/P3+ as per other release docs (no open P0/P1 at go/no-go, documented P2/P3+ with decisions and workarounds).

---

## Open bugs or other gating issues tracked by rlse-mgmt (future)

Use this section to park **known issues** that are future candidates but do not yet belong in a concrete release.

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| _TBD_ | _Use this table to track future bugs or gating issues that we expect to address in a later version._ | _TBD_ | _TBD_ | _TBD_ |

---

## Future feature and scope candidates

This section is intentionally flexible — it is a holding area for **feature ideas, deferred items, and roadmap entries** that have not yet been scheduled. When creating or updating project/version docs (e.g. v0.4.0), items can be migrated out of this section into that release’s scope tables.

You can organize future items by domain (WS server, widget, dashboard, performance, observability, etc.) or just keep a single consolidated table with links back to the authoritative `apps/askable/askable-*.md` docs.

### Future scope (seeded from v0.3.0 deferrals)

| ID / Name | Area | Source doc | Status | Notes |
|-----------|------|-----------|--------|-------|
| AS-WS-3-1 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Load Balancing Support — multiple server instances with load balancing; sticky sessions, shared Redis state. |
| AS-WS-3-2 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Horizontal Scaling — multi-instance deployment with shared state and session management. |
| AS-WS-2-3 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Enhanced Error Handling — error categorization, retry logic, circuit breaker. |
| AS-WS-3-3 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Advanced Monitoring — APM, distributed tracing, performance profiling. |
| AS-WS-3-4 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Rate Limiting — per-connection and per-IP rate limiting. |
| AS-WS-3-6 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Hierarchical System Prompt & Compliance Builder — see `rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md`. |
| AS-WS-3-7 | WS Server | `apps/askable/askable-ws-server.md` | Deferred from v0.3.0 | Conversation & Query Context Builder — context pipeline per system prompts design. |
| AS-WIDGET-3-8 | Widget | `apps/askable/askable-widget.md` | Deferred from v0.3.0 | Intent-Based Auto-Open Triggers — auto-open/expand based on scroll, time-on-page, exit intent, etc. |
| AS-WIDGET-3-7 | Widget | `apps/askable/askable-widget.md` | Deferred from v0.3.0 | Recommended Product URLs — product URL display/redirect with allowlist and open-redirect prevention. |
| AS-PERF-2-3 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Connection Pooling — improve WS connection establishment speed. |
| AS-PERF-2-4 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Performance Monitoring — comprehensive metrics, APM, dashboards, alerting. |
| AS-PERF-3-1 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Advanced Caching Strategies — multi-level caching, warming, intelligent invalidation. |
| AS-PERF-3-2 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Load Balancing — WS/API load balancing (beyond v0.3.0 scope). |
| AS-PERF-3-3 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Database Read Replicas — read/write splitting, improved read throughput. |
| AS-PERF-3-4 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Edge Computing — edge functions for reduced global latency. |
| AS-PERF-3-5 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | Performance Budgets — define and enforce budgets for bundles/load times. |
| AS-PERF-3-6 | Performance | `apps/askable/askable-performance.md` | Deferred from v0.3.0 | DB Latency Optimisation for call setup path (Exotel) — bring DB reads to ≤300ms, target 5–10ms in-zone. |
| AS-WS-3-8 | WS Server | `rlse/v1.future/design-docs/askable-ws-server-vad-turn-end.md` | Backlog candidate | Improved barge-in behavior and speaker voice isolation - VAD-driven user turn end for serverVad mode; disable proxy time-based silence timer; route VAD `audioStreamEnd` to `silence_detected` + no-agent-response timeout. |
| AS-W-2-6-C / AS-WS-2-6-C | WS / Telephony | [`feature-as-w-2-6-handoff-completion-twilio.md`](./feature-as-w-2-6-handoff-completion-twilio.md) · [design](./design-docs/feature-as-w-2-6-handoff-completion-twilio-design.md) | <span style="color:green">**Dev complete (Phases 0–2)**</span>; Phase 3 optional open | Twilio default handoff; API/UI/`[HANDOFF]`/CLI done. Remaining: groups/sticky, CRM, frustration heuristic, marketing copy honesty. |
| AS-AVATAR-1 | Widget / Avatar | [`feature-as-avatar-protoface.md`](./feature-as-avatar-protoface.md) · [design](./design-docs/feature-as-avatar-protoface-design.md) | <span style="color:#e67700">**Phase 1 largely complete**</span>; Phases 2–3 open | Askable Avatars via Protoface. Phase 1: `/dev/avatar/[agentId]` + Pipecat WS relay. Phase 2: photo create, agent↔avatar config, dashboard/scripts/docs. Phase 3: list Askable on Protoface integrations. |

---

## How to use this doc

1. **Add new future items:** When a feature or fix is agreed as “not for the current release” but should remain visible, add it here with a short ID, area, and a link back to its detailed spec or roadmap entry.
2. **Review during release planning:** When planning a new release (e.g. v0.4.0), review this document with product/eng/rlse‑mgmt and move selected items into that version’s project/version and release docs.
3. **Keep in sync with source docs:** Treat the `apps/askable/askable-*.md` and version docs as the source of truth for detailed definitions; keep this doc aligned by updating IDs/links as they evolve.
4. **Clean up after migration:** When an item has been moved into a concrete release, either remove it from `v0.future` or mark it as “Moved to vX.Y” with a link to the new release doc.

