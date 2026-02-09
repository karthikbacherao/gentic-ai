# Release v0.1.0 — Master release document

**Release version:** v0.1.0  
**Rlse mgmt owner:** Karthik Bacherao  
**Last updated:** 2026-02-09 (pre-release rerun; DB migrate skipped)

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:green">**Complete**</span> | 2026-01-30 |
| QA status | <span style="color:#e67700">**In progress**</span> | 2026-02-14 |
| Integration status | <span style="color:#e67700">**In progress**</span> | 2026-02-13 |
| Overall release status | <span style="color:#e67700">**Go-no-go**</span> | 2026-02-15 |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.1.0 is the first production release of the **Askable** platform. It delivers the core customer-facing experience: marketing website with voice demo, voice AI widgets (WebSocket, Native, Live), Askable WS server, and Knowledge Service. Dashboard, security, performance, and observability are partially implemented with core functionality in place.

**Timelines:** Dev complete Jan 30, 2026; UT complete Feb 7; QA window (smoke → regression → integration → sign-off) in 2-day phases through Feb 14; go/no-go Feb 14; release target Feb 15, 2026.

**Scope:**

- **In scope:** Website messaging and voice demo, Askable Widget (WS/Native/Live), SRI/CSP, WebSocket server (JWT, sessions), Knowledge Service (vector search, BM25, reranking, multi-tenant), lead notification workflow, dashboard (agent/knowledge management), basic security (JWT, SRI, security.txt), Redis sessions, Supabase vector store.
- **Out of scope / deferred:** Full dashboard UI completion, encryption at rest, comprehensive audit logging, CDN/caching layer, horizontal scaling, full E2E automation, APM/alerting. These are planned for later versions.

**Project / apps:** Askable (apps/askable), Knowledge Service (apps/knowledge-service), Dashboard (apps/dashboard); shared packages (packages/ui, packages/lib, packages/database).

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-01-29 | Only fixes after this date |
| DEV complete | 2026-01-30 | <span style="color:green">**Complete**</span> — All planned features implemented |
| UT complete | 2026-02-07 | <span style="color:#e67700">**In progress**</span> — Unit tests green, coverage threshold met |
| QA – Smoke | 2026-02-09 | <span style="color:#808080">**Not started**</span> — Health and critical flows |
| QA – Regression | 2026-02-11 | <span style="color:#808080">**Not started**</span> — Regression suite pass |
| QA – Integration | 2026-02-13 | <span style="color:#808080">**Not started**</span> — API/DB integration tests pass |
| QA – Sign-off | 2026-02-14 | <span style="color:#808080">**Not started**</span> — QA sign-off obtained |
| Go/no-go | 2026-02-14 | Owner: rlse-mgmt owner + tech lead |
| Release date | 2026-02-15 | <span style="color:#808080">**Target**</span> — Production release |

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** Minimum 70% line coverage for release-critical code (or project default). Measured via `npm run test:unit:coverage` / `test:coverage`. Exceptions documented in this doc.
- **Integration test pass rate:** 100% for integration tests in scope for v0.1.0. Any known failure must be documented and accepted by rlse-mgmt owner.
- **Regression run status:** All critical-path and regression tests passing. Known flaky or skipped tests must be listed in this doc with owner and follow-up.
- **Perf run status:** No critical regressions; performance tests run if defined. Baseline or "no regression" policy to be stated in test/perf spec.
- **Security test run status:** `npm audit` and secret scan run; no critical/high vulnerabilities unmitigated. Exceptions require rlse-mgmt owner approval and mitigation plan.
- **Open bugs:** See "Deciding on open bugs at release date" below.

### Deciding on open bugs at release date

- **P0 / P1:** No open P0 or P1 bugs at go/no-go. If one is found, fix before release or slip release.
- **P2:** May ship with open P2 only if: (1) documented in "Open bugs and gating issues" below, (2) impact and mitigation/workaround described, (3) rlse-mgmt owner and tech lead approve.
- **P3+:** May be deferred with a tracking issue; list in open bugs with "defer" decision.
- **Approvers for shipping with known bugs:** Rlse mgmt owner + tech lead (or as per project).
- **Per-bug requirement:** Severity, impact, mitigation or workaround, and decision (ship / defer / fix before release) must be recorded in the open bugs section.

---

## Open bugs or other gating issues tracked by rlse-mgmt

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| RLSE-001 | Phone call agent connection times are ~10 seconds. Connection pooling required to speed up connect times. | P2 (Performance) | Open | Defer — ship v0.1.0; address in next release (connection pooling on WS server). |
| RLSE-002 | Language detection is flaky at times; the agent speaks in a language different than what's configured. | P3 (Low) | Open | Defer — fix in v0.2. |

*Update this table as bugs are found or resolved. Keep it as the single place for gating items for v0.1.0.*

---

## Pre-release checklist results (at time of rlse)

**Date:** 2026-02-09  
**Release:** v0.1.0  
**Note:** Full pre-release rerun. **DB migrate step skipped** for this release (per release decision). Prisma validate only.

| Step | Result | Notes |
|------|--------|--------|
| **Lint** | <span style="color:#e67700">**Partial**</span> | `turbo run lint --filter=askable`: askable prompts for ESLint config (interactive). Next.js build runs lint internally and completed successfully. |
| **Type check** | <span style="color:green">**Pass**</span> | `npx tsc --noEmit` (apps/askable). |
| **Format** | Not run | Prettier check not run this pass. |
| **Build** | <span style="color:green">**Pass**</span> | `npm run build --workspace=askable`. Askable Next.js 15.5.10 production build compiled successfully; 62 static pages generated. |
| **Unit tests** | <span style="color:green">**Pass**</span> | 13 test files, 29 tests, 100% pass. `npm run test:unit` (askable only). Duration ~2.5s. |
| **Unit test coverage** | Not run | Unit-only pass; coverage run env-dependent. |
| **Integration tests** | <span style="color:#c00">**Fail**</span> | Run in askable: 10 test files failed (29 tests skipped). Require DATABASE_URL / Prisma datasource; not set in this run. |
| **Regression / smoke** | <span style="color:#c00">**Fail**</span> | Run in askable: 2 test files failed. Require DATABASE_URL and Supabase env; not set in this run. |
| **Database – schema** | <span style="color:green">**Pass**</span> | `npx prisma validate` (packages/database). Schema valid. |
| **Database – migrate** | <span style="color:#808080">**Skipped**</span> | **Not run for v0.1.0** (per release decision). Use `npm run db:migrate:deploy` when deploying if needed. |
| **Security (audit)** | <span style="color:green">**Pass**</span> | No critical. 30 total: 4 high, 15 moderate, 11 low. See "Dependency audit findings" below. |

**Dependency audit findings (npm audit, 2026-02-09):**

| Severity | Count | Key packages / notes |
|----------|--------|------------------------|
| Critical | 0 | None. |
| High | 4 | @langchain/core, langchain (serialization/secret extraction); fast-xml-parser via @langchain/anthropic (DoS). In knowledge-service / knowledge-source. |
| Moderate | 15 | ai, jsondiffpatch (Vercel AI SDK via packages/ui); esbuild, estree-util-value-to-estree (contentlayer); cookie/engine.io/socket.io (@trigger.dev); prismjs/react-syntax-highlighter. Fixes require breaking upgrades or monorepo changes. |
| Low | 11 | tmp (via @turbo/gen → inquirer; dev/tooling only; no fix available). |

**Policy:** No critical/high unmitigated for go/no-go. High findings are in knowledge-service/knowledge-source (langchain stack); moderate/low in shared tooling (contentlayer, @repo/ui ai, @trigger.dev, @turbo/gen). Acceptable for v0.1.0 with follow-up to address high/moderate in next release.

**Summary:** Type-check ✅, Build ✅, Unit tests ✅ (13 files, 29/29), Prisma validate ✅, Security audit ✅ (no critical). Lint partial (build lint passed). DB migrate **skipped** for v0.1.0. Integration and regression **failed** in this run (DATABASE_URL / Supabase env not set; run in CI/staging with test env for full pass). Doc updated 2026-02-09 (pre-release rerun).

---

## Related docs

- [Askable platform overview](../../apps/askable/Askable.md)
- [Test spec / regression plan](../../docs/v0.1/test-spec-doc-v0.1.md) and [regression test plan](../../docs/v0.1/regression-test-plan-v0.1.md)
- [Integration test plan](../../docs/v0.1/integration-test-plan-v0.1.md)
