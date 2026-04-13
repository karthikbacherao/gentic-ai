# Release v0.4.0 — Master release document

**Release version:** v0.4.0  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-04-02  
**Status:** Planning — foundation release for multi‑industry voice agents.  

**Target release date:** **2026-05-15**

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:#e67700">**Planned**</span> | 2026-05-05 |
| QA status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-05-12 |
| Integration status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-05-12 |
| Overall release status | <span style="color:#e67700">**Planning**</span> | **2026-05-15** |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.4.0 is the **foundation release** for **industry-specific voice agents** shipping through v0.6.0. Building on v0.3.0 (performance, WS hardening, widget audio UX, perf regression tooling), this release delivers **context builders**, **agent memory**, **persona / prompt composition foundations**, **secure conversational data capture**, and **integration contracts** (CRM, calendar, documents) so v0.5.0 and v0.6.0 can implement BFSI/wealth, real estate, and e‑commerce experiences without re‑architecting the core.

**Why it matters:** Wealth, real estate, and e‑commerce agents all need shared primitives: structured context per turn and session, durable memory with tenant isolation, auditable capture of sensitive fields, and tool surfaces for external systems. v0.4.0 implements those primitives and pairs them with **platform reliability** work (pooling, rate limits, error handling, call‑path DB improvements) so vertical features scale safely.

**Target date:** **15 May 2026.**

**Out of scope for v0.4.0:** End‑to‑end vertical products (those land in v0.5.0 / v0.6.0 per plan). Full horizontal scaling, multi‑region load balancing, read replicas, and edge compute remain **post–v0.6.0** unless explicitly reprioritized.

**Perf baseline:** Not a gated deliverable in this doc (per rlse-mgmt direction). Teams may still run optional perf regressions using existing `perf:regression*` flows.

**Project / apps:** Askable (`apps/askable`), Knowledge Service (`apps/knowledge-service`), Dashboard (`apps/dashboard`); shared packages (`packages/ui`, `packages/lib`, `packages/database`).

---

## Industry roadmap (context)

| Industry | v0.4.0 | v0.5.0 | v0.6.0 |
|----------|--------|--------|--------|
| **BFSI / Wealth** | Foundations only (context, memory, secure capture, CRM/calendar hooks) | Advisor augmentation, portfolio briefs, secure onboarding, personas (see v0.5.0) | — |
| **Real estate (residential)** | Foundations + persona/regional scaffolding | Lead qualification, scoring, site‑visit scheduling, CRM writeback | — |
| **E‑commerce / fashion / lifestyle** | Foundations (catalog context, tool contracts) | — | Discovery, WISMO/returns, size & fit, complex product consultation |

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-04-28 | Features locked; fixes and release prep only after. |
| DEV complete | 2026-05-05 | All **committed** v0.4.0 scope merged. |
| UT complete | 2026-05-07 | Unit green; `VERSION_ID=v0.4.0` artifacts as applicable. |
| QA – Smoke | 2026-05-08 | Staging sanity: WS, widget, telephony smoke. |
| QA – Regression | 2026-05-09 | Regression + E2E per project norms. |
| QA – Integration | 2026-05-10 | API/DB/integration on staging. |
| QA – Sign-off | 2026-05-12 | QA → rlse-mgmt. |
| Go/no-go | 2026-05-13 | Owners: rlse-mgmt + tech lead. |
| **Release date** | **2026-05-15** | Production; tag **`v0.4.0-*`**. |

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** **65–70%** combined integration + regression **line** coverage on changed/critical paths (gate deferred from v0.3.0). Store snapshots under `apps/askable/test-results/v0.4.0/coverage/`; document methodology, merge steps if used (`nyc merge`), and threshold pass/fail in **`docs/v0.4/coverage-report.md`**.
- **Integration test pass rate:** 100% or documented exceptions with approval.
- **Regression / E2E:** Critical paths green; flakes documented with rerun evidence.
- **Perf:** No critical regressions on agreed flows; optional comparison vs v0.3.0 where relevant.
- **Security:** Audit + secret scans; no unresolved **critical/high** without mitigation and approval.
- **Open bugs:** No unreviewed P0/P1; P2+ per policy below.

### Deciding on open bugs at release date

- **P0 / P1:** None open at go/no-go; fix or slip release.
- **P2:** Ship only if listed below with mitigation and **rlse-mgmt + tech lead** approval.
- **P3+:** May defer with tracking; note decision in open bugs table.
- **Per bug:** Severity, impact, mitigation, decision (ship / defer / fix).

### Go/no-go decision (at release time)

**Decision:** _TBD_ · **Approved by:** _TBD_ · **Date:** _TBD_

---

## Open bugs or other gating issues tracked by rlse-mgmt

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| _TBD_ | _Gating items only_ | _TBD_ | _TBD_ | _TBD_ |

---

## Planned scope — v0.4.0 (feature items)

### A. Agent intelligence foundations (unlocks v0.5 / v0.6 verticals)

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-WS-3-7** (foundation) | Conversation & query **context builder** | High | Composable pipeline: session, user, tenant, tool results, and retrieved knowledge assembled into model context; versioning/hashing for debugging. Supports “30‑second brief” and property Q&A later. |
| **AS-FOUND-4-1** | **Agent memory** layer | High | Tenant‑scoped memory (session + configurable persistence), retrieval hooks for follow‑up turns, redaction/audit considerations for PII. |
| **AS-WS-3-6** (foundation) | **Persona / prompt** scaffolding | High | Layered system prompts (brand, compliance, industry pack), “high professional” tone presets without full compliance builder UI. |
| **AS-FOUND-4-2** | **Secure structured capture** | High | Patterns for voice + form capture of sensitive onboarding fields; validation, consent cues, and storage via existing multi‑tenant DB patterns. |
| **AS-FOUND-4-3** | **Integration contracts** (CRM, calendar, documents) | High | Auth patterns, idempotent tool APIs, webhook/callback placeholders; **read/write** interfaces designed for v0.5 scheduling and CRM updates. |
| **AS-FOUND-4-4** | **Document ingestion** (foundation) | Medium | Secure upload/parsing hooks for brochures/legal text; grounding for “carpet vs super built‑up”, RERA fields in v0.5 without hallucination (retrieve‑then‑answer). |

### B. Platform reliability (supports all agents)

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-WS-2-1** / **AS-PERF-2-3** | Upstream **connection pooling** | High | Faster WS establishment; addresses long‑standing connect latency class issues. |
| **AS-WS-2-3** | **Enhanced error handling** | High | Categorized errors, bounded retries, circuit‑breaker‑style backoff. |
| **AS-WS-3-4** | **Rate limiting** | High | Per‑connection / per‑IP limits on WS and critical HTTP routes. |
| **AS-PERF-3-6** (phased) | **DB latency** — telephony call setup | High | Measurable improvement on hot path; full numeric targets may extend past v0.4.0. |

### C. Stretch (defer if not locked by code freeze)

| ID | Feature | Notes |
|----|---------|--------|
| **AS-WS-3-8** | VAD / turn‑end refinements | Only if scoped and tested in time. |

---

## Handoff to pre-release and deploy

1. `.cursor/commands/rlse-mgmt/pre-release-checklist.md`  
2. `.cursor/commands/rlse-mgmt/deploy-release.md` on **2026-05-15**

---

## Related docs

- **[PRD v0.4.0](./prd-v0.4.0.md)** — product requirements, user journeys, feature catalogue, acceptance criteria  
- [v0.5.0](../v0.5.0/rlse-doc.md) · [v0.6.0](../v0.6.0/rlse-doc.md)  
- [v0.3.0](../v0.3.0/rlse-doc.md) · [v0.future](../v0.future/rlse-doc.md)  
- `apps/askable/askable-ws-server.md`, `askable-performance.md`, `Askable.md`  
- Testing: `.cursor/commands/testing/run-tests.md` · Security: `.cursor/commands/security/run-security-checks.md`
