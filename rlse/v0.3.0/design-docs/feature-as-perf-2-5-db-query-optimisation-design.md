# Design: AS-PERF-2-5 — Database query optimisation (Askable hot paths)

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** 🟢 **Complete (v0.3.0 slice)** — C1, C2, C3, and G3 are implemented and tracked below; deferred items remain under **`AS-PERF-2-6`**.

---

## Summary

AS-PERF-2-5 focuses on **reducing latency and load for Prisma/Postgres queries** across Askable’s **connection establishment**, **live conversation**, and **shared table** hot paths. This doc lists candidate improvements in a tabular form (indexing, query-shape, batching, caching, and observability) and groups them by path. The intent is to complement `AS-PERF-2-1` (Redis read caching) with **structural DB/query improvements** that help both cached and uncached traffic, and to provide a single backlog of safe, incremental changes that can be applied over multiple PRs.

---

## Considerations

### High-level options (approaches)

| Option | Pros | Cons |
|--------|------|------|
| **A. Index + query-shape tuning only** | Low risk; no infra changes. Helps all traffic (cached/uncached). | Requires careful analysis per query; benefits may be modest if app is already indexed well. |
| **B. Systematic N+1 / round-trip reduction** | Directly reduces p95/p99 latency in hot paths; often “free” wins. | Requires code changes in multiple call sites; risk of behaviour changes if not tested well. |
| **C. Connection-path specific optimisations** (widget/voice/telephony) | Addresses the most user-visible latency (first response, call connect time). | Path-specific logic to maintain; must coordinate across HTTP, WS, and telephony handlers. |
| **D. Global read/query caching** (AS-PERF-2-1) | Large wins for read-heavy paths; already implemented. | Still requires **correct invalidation** and does not fix slow uncached / write paths. |
| **E. DB-level tuning (work_mem, statement_timeout, etc.)** | One change benefits many queries; good for heavy reports. | Requires infra-level changes in Supabase; riskier; usually a later step after app-level fixes. |

For AS-PERF-2-5 we prioritise **A+B+C**: safe index/query-shape improvements, fewer round-trips, and targeted changes to connection and conversation paths, using the existing Redis layer as a complement (not a crutch).

---

## Candidate improvements by path (tabulated)

### 1. Connection establishment (widget, voice, telephony)

These are the **“time-to-first-response / call-connect”** paths: widget script → session create, Exotel/voice proxies, and initial agent config resolution.

| # | Path / feature | Current behaviour (at a high level) | Potential optimisation | Category | Risk | Notes / dependencies |
|---|----------------|--------------------------------------|------------------------|----------|------|----------------------|
| C1 | `getAgentConfigBySiteId` (widget, voice, Exotel) | Multiple reads: site → agent → settings/roles → knowledge sources; some via `DatabaseService`. Uses Redis auto-cache when enabled (AS-PERF-2-1). | **a)** Review and minimise selected fields with `select` / `include` to avoid over-fetching JSON blobs. **b)** Ensure all lookups use indexed predicates (`tenantId`, `id`, `status`). **c)** Where possible, collapse multi-step queries into a single Prisma call or a small number of batched lookups. | Query-shape / N+1 reduction | Low–Medium | Measurable via perf regression framework (first-turn latency). |
| C2 | `POST /api/askable/widget-session` | Creates a widget session after resolving agent/site config; may re-fetch config even when already resolved in caller. | **a)** Pass resolved agent config (or agent id + version) through request context to avoid duplicate DB hits. **b)** Cache-per-connection in memory for the lifetime of the HTTP request / WS handshake (beyond Redis). | Round-trips / memoisation | Medium | Must preserve auth/tenant checks; ensure no stale cache cross-request. |
| C3 | Exotel / voice proxy entrypoints | Telephony connect path resolves agent by site/phone mapping, then loads config. | **a)** Ensure phone→agent/tenant mapping tables have proper composite indexes (`tenantId`, phone, status). **b)** Reuse agent config lookups (C1) and avoid repeated calls within the same call setup sequence. | Indexing / N+1 reduction | Medium | Co-ordinate with AS-PERF-3-7 (Redis latency on WS/session path). |
| C4 | RBAC / permissions on connection | Connection paths check `AskbUserRole` and `AskbSettings` for access / flags. | **a)** Ensure unique and covering indexes on (`tenantId`, `userId`, `key`) and other high-cardinality fields. **b)** Review that permission checks use `findFirst` / `findUnique` with targeted predicates, not `findMany` + in-memory filters. | Indexing / query-shape | Low | Pairs well with existing Redis caching for these tables. |

### 2. Conversation hot paths (per-turn work)

These are queries executed **per user turn** in a conversation: fetching agent configuration, knowledge sources, documents, and logging analytics.

| # | Path / feature | Current behaviour | Potential optimisation | Category | Risk | Notes / dependencies |
|---|----------------|-------------------|------------------------|----------|------|----------------------|
| T1 | Conversation handler (web / WS) agent + settings read per turn | Many turns redundantly read the same agent + settings + roles (even though they rarely change mid-session). | **a)** Introduce per-session in-memory cache of agent + settings + roles (keyed by agent id + user id + version). **b)** Ensure session lifecycle invalidates or refreshes when agent version changes. | In-process caching / fewer DB hits | Medium | Needs careful invalidation on agent edits; can coexist with Redis. |
| T2 | Knowledge source / document fetch (`AskbKnowledgeSource`, `AskbDocument`, `AskbDiscoveredUrl`) | Some flows fetch lists or counts separately (e.g. `count` + `findMany`). | **a)** Replace split `count + list` queries with a single `findMany` plus `take/skip` where feasible. **b)** For read-only dashboards, rely on approximate counts or cached aggregates. | Round-trips / query-shape | Low–Medium | Use perf tests to ensure no regression in UX where exact counts are required. |
| T3 | Conversation analytics writes | Each turn writes analytics rows; queries may lack optimal indexes. | **a)** Add composite indexes on common filters (e.g. `tenantId`, `agentId`, `createdAt`). **b)** Consider batching writes in the application where safe (e.g. per-session flush) to reduce `INSERT` pressure. | Indexing / batching | Medium | Must not lose events; start with indexing before batching. |
| T4 | Summary / email flows (`summary-email-options`, summarisation) | Re-resolves agent and settings + roles when generating summaries and email options. | **a)** Reuse agent + settings snapshot from the conversation session if available. **b)** Use Redis read cache where snapshot is not available; avoid duplicate DB hits. | Round-trips / reuse | Low–Medium | Coordinate with AS-PERF-2-1 agent caching behaviour. |

### 3. Cross-cutting table/query improvements (all apps)

These are structural improvements that benefit **all queries** across Askable, Dashboard, and Knowledge Service when using `@repo/database`.

| # | Area | Current behaviour | Potential optimisation | Category | Risk | Notes |
|---|------|-------------------|------------------------|----------|------|------|
| G1 | Global indexing hygiene | Indexes exist per model but may not always match the most common `where` clauses or JOINs. | **a)** For each `askb-*` and `wa-*` model, audit queries (via Prisma logs / pg_stat_statements) and propose new/adjusted composite indexes (e.g. `(tenantId, status, updatedAt)` for recents). | Indexing | Medium | Needs coordination with Prisma migrations and Supabase; run EXPLAIN before/after. |
| G2 | `DatabaseService` generic patterns | Some callers use `findMany` without `take/skip` or with broad filters, then filter in JS. | **a)** Introduce stricter helper methods (e.g. `findFirstByUnique`, `listByTenantWithLimit`) and update callers to avoid unbounded scans. | Query-shape / API design | Medium | Small refactors; guarded by integration tests. |
| G3 | Logging / tracing of slow queries | Slow queries may be opaque without structured logging. | **a)** Enable Prisma query logging (with sampling) and pipe into central logs; mark queries > threshold (e.g. 200–300ms) for review. | Observability | Low | Helps prioritise which options in this table to implement first. |
| G4 | Statement timeouts | Some long-running queries can degrade overall DB health. | **a)** Configure sensible `statement_timeout` / query-level timeouts for non-critical and background jobs. **b)** For hot paths, ensure queries are well-bounded and return quickly. | DB-level tuning | Medium–High | Requires infra coordination; apply only after query/index work. |
| G5 | Read replica / pooler usage | DB pooler is enabled in some environments; read replicas may not be used. | **a)** Where Supabase supports it, route heavy read-only workloads (dashboards, reports) to read replicas or dedicated poolers. | Topology | Medium–High | Outside scope of first AS-PERF-2-5 iteration; track as follow-on. |

---

## Implementation plan — v0.3.0

These items are **in scope for AS-PERF-2-5 in v0.3.0**. Each maps to a row in the candidate tables above.

| ID | Focus | Planned deliverables (high level) | Notes |
|----|--------|-------------------------------------|--------|
| **C1** | `getAgentConfigBySiteId` (widget, voice, Exotel) | Tighten query shape (`select` / avoid over-fetching JSON where possible); ensure lookups use indexed predicates; reduce redundant steps / N+1 where measurable. | Complements **AS-PERF-2-1** (Redis); validate with perf regression / before–after where applicable. |
| **C2** | `POST /api/askable/widget-session` | Avoid duplicate agent-config resolution within the same request/handshake where safe (e.g. pass resolved context, request-scoped memoisation); preserve origin and quota behaviour. | Security-sensitive: no weakening of origin checks. |
| **C3** | Exotel / voice proxy entrypoints | Audit call-setup sequence for repeated `getAgentConfigBySiteId` (or equivalent); add or confirm **composite indexes** on phone/site mapping predicates as needed; align with single-pass setup where possible. | Coordinate with **AS-PERF-3-7** (Redis/session latency on WS path) where overlap exists. |
| **G3** | Slow-query observability | Enable **structured visibility** into slow Prisma/DB operations (e.g. sampled or threshold-based logging, optional duration tags) so G1/T2/T3 can be data-driven post–v0.3.0. | Low infra risk; defines **baseline** for future index work (G1) and conversation analytics (T3). |

**Acceptance (v0.3.0):** Changes shipped in PRs with no regressions in critical paths; observability (G3) in place; optional perf notes or comparison captured for C1–C3.

---

## Future scope (post–v0.3.0)

Not committed for v0.3.0; prioritise using **G3** signals and product load. In **`apps/askable/askable-performance.md`**, this backlog is tracked under feature ID **`AS-PERF-2-6`** (phase 2); **`AS-PERF-2-5`** remains the v0.3.0 slice (C1–C3, G3).

| ID | Summary | Notes |
|----|---------|--------|
| **C4** | RBAC / `AskbUserRole` + `AskbSettings` on authenticated connection paths | Indexing and `DatabaseService.hasPermission` query-shape; overlaps dashboard/session flows—defer until C1–C3 are stable. |
| **T1** | Per-session cache of agent + settings + roles (in-process) | Invalidation story; pairs with Redis + session objects. |
| **T2** | Knowledge / document `count` + `findMany` consolidation | Dashboard and KS flows; use G3 to find worst offenders. |
| **T3** | Analytics writes: composite indexes + optional batching | `AskbWidgetAnalyticsEvent` growth; batching only with durability guarantees. |
| **T4** | Summary / email: reuse session snapshot vs re-fetch | `getSummaryEmailOptions`, `/api/conversations/summarize` dedup. |
| **G1** | Broad composite index audit (`askb-*`, `wa-*`) | After G3: migrate indexes with `EXPLAIN` evidence. |
| **G2** | `DatabaseService` stricter list/read helpers | Refactor callers; medium breadth. |
| **G4** | `statement_timeout` / query timeouts | Supabase / infra; after app queries are bounded. |
| **G5** | Read replicas / pooler routing for reports | Topology change; not required for first perf slice. |

---

## Design choice and rationale (v0.3.0)

| Topic | Decision | Rationale |
|-------|----------|-----------|
| **Connection hot paths** | Ship **C1 + C2 + C3** in v0.3.0. | Largest impact on **time-to-first-response** and telephony setup; aligns with existing AS-PERF-2-1 caching. |
| **Observability before broad indexing** | Ship **G3** in v0.3.0; defer **G1** to a later release. | Avoid speculative indexes; use logs to prioritise G1/T2/T3 with evidence. |
| **Deferred** | **C4**, **T1–T4**, **G1–G2**, **G4–G5** (tracked as **`AS-PERF-2-6`** in `askable-performance.md`) | Conversation-phase and RBAC refinements, broad schema/index work, and infra tuning after v0.3.0 slice is proven. |

---

## Tracking implemented changes

| ID | Release | Status | Notes / links |
|----|---------|--------|----------------|
| C1 | v0.3.0 | Done | `getAgentConfigBySiteId`: shared `select`, `findFirst` for tenant path; composite index `@@index([tenantId, status, updatedAt])` on `AskbAgent`. |
| C2 | v0.3.0 | Done | Widget-session: `getWidgetSessionAgentConfig` (`react` `cache` → `getAgentConfigBySiteId`) in `lib/db/widget-session-agent-config.ts`; used by `widget-session/route.ts` and `v1/route.ts`. |
| C3 | v0.3.0 | Done | Exotel `get-vapi-url` + voice proxy: `getConnectionPathAgentConfig` (`react` `cache`); WS fallback: `getTelephonySetupAgentConfig` (in-flight dedupe). Phone→agent remains Redis; agent reads use C1 `AskbAgent` index. |
| G3 | v0.3.0 | Done | Opt-in Prisma query events: `PRISMA_LOG_SLOW_QUERIES=true`, `PRISMA_SLOW_QUERY_MS` (default 250), optional `PRISMA_QUERY_LOG_SAMPLE_RATE`. Implementation: `packages/database/prisma/prisma-slow-query.ts` + `prisma.ts`. |

---

## References

- `rlse/v0.3.0/rlse-doc.md` — v0.3.0 release scope and status.  
- `rlse/v0.3.0/design-docs/feature-as-perf-2-1-redis-cache-design.md` — AS-PERF-2-1 Redis caching layer (Prisma).  
- `apps/askable/askable-performance.md` — Askable performance roadmap and perf items.  
- `packages/database/prisma/schema.prisma` — shared Prisma schema for Askable and Dashboard apps.  
- `packages/prisma-extension-redis/` — Redis caching and invalidation extension (AS-PERF-2-1).  

