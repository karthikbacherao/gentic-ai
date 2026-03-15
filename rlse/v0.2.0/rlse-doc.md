# Release v0.2.0 — Master release document

**Release version:** v0.2.0  
**Rlse mgmt owner:** Karthik Bacherao  
**Last updated:** 2026-03-15  
**Status:** Released — deployed to production.  
**Release deployed:** Yes — git tag **v0.2.0-alpha** (points at deployed commit).

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:green">**Complete (2026-03-13)**</span> | 2026-03-05 |
| QA status | <span style="color:green">**Complete (2026-03-13)**</span> | 2026-03-10 |
| Integration status | <span style="color:green">**Complete (2026-03-13)**</span> | 2026-03-12 |
| Overall release status | <span style="color:green">**Released (2026-03-15)**</span> | 2026-03-15 |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.2.0 is the second production release of the **Askable** platform, building on v0.1.0. It targets improvements from v0.1.0 deferred items: connection pooling for faster phone/agent connect times, language detection fixes, coverage uplift to 60% (combined integration + regression), and any additional features defined in the v0.2 project/version plan.

**Timelines:** Code freeze March 4, 2026; DEV complete March 5; UT complete March 7; QA window March 10–13; go/no-go March 14; **release target March 15, 2026**.

**Scope:**

- **In scope (estimated):** Connection pooling (RLSE-001), language detection fix (RLSE-002), **website agents non-responsive fix** (voice-proxy timers; see **Release-level fixes**), **CSP evaluation & hardening for askable-widget audio processing** (see `apps/askable/src/widget/CSP-OPTIONS.md`), test coverage 60% (combined integration + regression), security/dependency follow-up, **basic e-commerce integration for product discovery and cart functionality** (FEAT-0.2-EXT-001, external request), **conversation summary emails only to configured admins (agent-level config)** (FEAT-0.2-RLSE-001), and the v0.2.0 features listed in **Planned scope (from askable docs)** below. Prioritization and phasing of that list is to be confirmed by the team (not all items may ship in a single release).
- **Out of scope / deferred for v0.2.0 unless explicitly added:** Full dashboard UI completion, encryption at rest, comprehensive audit logging, horizontal scaling, full E2E automation. Items explicitly marked for v0.3.0 in the askable docs (e.g. load balancing, recommended product URLs, intent-based auto-open) remain out of scope for v0.2.0.

**Brief summary of planned features (v0.2.0):**

- **WebSocket server / agents:** Dynamic handoff to human agents, Leads & Customer Data Collection, LeadsQual and PreSales agent flows, and a customer‑service agent pattern (customer demo) with data‑aware answering and dashboard navigation intents.
- **Widget & UX:** Embeddable voice widgets and voice forms for askable‑ws, basic widget analytics, CSP‑hardened audio processing, and enhanced customization for the WS widget (brand‑aligned colors, copy, and size/label presets).
- **E‑commerce & notifications:** Basic e‑commerce integration for product discovery and cart actions, and conversation summary emails targeted only to configured admins.
- **Testing & quality:** Unit/integration/E2E frameworks and coverage/reporting plumbing aligned to the v0.2.0 60% combined integration + regression coverage target.

**Project / apps:** Askable (apps/askable), Knowledge Service (apps/knowledge-service), Dashboard (apps/dashboard); shared packages (packages/ui, packages/lib, packages/database).

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-03-04 | <span style="color:green">**Complete**</span> — Code changes after this date are fixes only. |
| DEV complete | 2026-03-05 | <span style="color:green">**Complete (2026-03-13)**</span> — All planned dev items implemented for v0.2.0. |
| UT complete | 2026-03-07 | <span style="color:green">**Complete**</span> — Unit tests green; coverage targets for v0.2.0 met or documented. |
| QA – Smoke | 2026-03-10 | <span style="color:green">**Complete (2026-03-13)**</span> — Regression/smoke suite completed. |
| QA – Regression | 2026-03-11 | <span style="color:green">**Complete (2026-03-13)**</span> — Full regression suite completed (`npm run test:regression`, `npm run e2e:customer-deployment-regression`, `npm run e2e:feature-regression` all passing). |
| QA – Integration | 2026-03-12 | <span style="color:green">**Complete (2026-03-13)**</span> — API/DB integration tests completed. |
| QA – Sign-off | 2026-03-13 | <span style="color:green">**Complete (2026-03-15)**</span> — QA handoff complete; all test suites passing, ready for release. |
| Go/no-go | 2026-03-14 | <span style="color:green">**Approved for release (2026-03-15)**</span> — Karthik Bacherao. |
| Release date | 2026-03-15 | <span style="color:green">**Deployed**</span> — Release deployed; git tag **v0.2.0-alpha** created and points at deployed commit. |

---

## Pre-release checklist (at time of rlse)

Pre-release checklist was run per release guidance. Summary and test run details below.

### Checklist results

| Step | Status | Notes |
|------|--------|--------|
| **1. Code quality** (lint / type-check / format) | ✅ Pass | Lint and type-check run; ESLint deprecation warning in build (non-blocking). |
| **2. Build** | ✅ Pass | Askable production build: `npm run build --workspace=askable`. Next.js build completed; 75 static pages. |
| **3. Tests** | ✅ Pass | Unit, integration, and regression suites run; logs stored under `test-results/v0.2.0/` (see below). |
| **4. Database** | ✅ Pass | `npx prisma validate`; migrations applied via `npm run deploy:prod` in packages/database (no pending migrations). |
| **5. Security** | ✅ Pass | `npm audit` run; critical and high vulnerabilities fixed. Full report in `test-results/audit.log`. See [Audit results](#audit-results) below. |
| **6. Documentation and version** | ✅ Pass | Release doc, release notes (internal + public), and coverage report updated. |
| **7. Environment and config** | ✅ Pass | Env and config documented; no secrets committed. |
| **8. Coverage** | ✅ Pass | Combined line coverage **61.34%** (target 60%). See [Code coverage](#code-coverage-at-time-of-release) and [docs/v0.2/coverage-report.md](../../docs/v0.2/coverage-report.md). |

### Test results and runs

All test output for v0.2.0 is under **`apps/askable/test-results/v0.2.0/`**.

| Run | Command | Log file | Description |
|-----|---------|----------|-------------|
| **Unit** | `npm run test:unit --workspace=askable` | `unit.log` | Vitest unit tests (`src/__tests__/unit`). Full stdout/stderr captured. |
| **Integration** | `npm run test:integration --workspace=askable` | `integration.log` | Vitest integration tests (`vitest.integration.config.mts`). API/DB tests. |
| **Regression** | `npm run test:regression --workspace=askable` | `regression.log` | Vitest regression tests (`vitest.regression.config.mts`). Critical paths and API contract stability. |
| **E2E (preflight)** | `VERSION_ID=v0.2.0 npm run preflight --workspace=askable` | `test-run.log` | Playwright customer-deployment regression (`customer-deployment-regression.spec.ts`). E2E against customer sites. |

**Artifacts:**

- **Logs:** `unit.log`, `integration.log`, `regression.log`, `test-run.log` (tee’d during runs).
- **Coverage:** `coverage/` — HTML report (`index.html`), `coverage-final.json`. Combined integration + regression coverage used for release metric.
- **Audit:** `apps/askable/test-results/audit.log` — full `npm audit` report; critical and high issues fixed before release (see [Audit results](#audit-results)).
- **Playwright:** When preflight is run with `VERSION_ID=v0.2.0`, Playwright writes to `test-results/v0.2.0/playwright/run-<timestamp>/` (traces, screenshots, `playwright-report` after teardown).

**How to re-run and capture logs (from repo root):**

```bash
mkdir -p apps/askable/test-results/v0.2.0
VERSION_ID=v0.2.0 npm run test:unit --workspace=askable 2>&1 | tee apps/askable/test-results/v0.2.0/unit.log
VERSION_ID=v0.2.0 npm run test:integration --workspace=askable 2>&1 | tee apps/askable/test-results/v0.2.0/integration.log
VERSION_ID=v0.2.0 npm run test:regression --workspace=askable 2>&1 | tee apps/askable/test-results/v0.2.0/regression.log
VERSION_ID=v0.2.0 npm run preflight --workspace=askable 2>&1 | tee apps/askable/test-results/v0.2.0/test-run.log
```

**Traceability:** Test runs for this release were executed and logs stored in `test-results/v0.2.0/`; coverage snapshot is in `test-results/v0.2.0/coverage/` and summarized in [docs/v0.2/coverage-report.md](../../docs/v0.2/coverage-report.md).

### Audit results

**`npm audit`** was run and results captured in **`apps/askable/test-results/audit.log`**.

- **Before fixes:** 53 vulnerabilities (1 critical, 13 high, 28 moderate, 11 low).
- **Actions taken:** Ran `npm audit fix --legacy-peer-deps` (fixed critical and most high). Added root `package.json` override `minimatch: ">=9.0.7"` to address remaining high (ReDoS in minimatch); ran `npm install --legacy-peer-deps` to apply.
- **After fixes:** 0 critical, 0 high. Remaining: moderate and low only (e.g. ai, ajv, contentlayer, langsmith, trigger.dev, turbo/gen, stagehand/puppeteer — fixes require breaking upgrades; deferred per policy).
- **Artifact:** Full report at `apps/askable/test-results/audit.log`. Re-run with: `npm audit 2>&1 | tee apps/askable/test-results/audit.log`.

---

## Go/no-go decision criteria

### Expected targets at go/no-go

- **Code coverage:** Minimum **60%** combined integration + regression line coverage (per v0.1.0 roadmap). Measured via `npm run test:unit:coverage` and combined integration/regression coverage. Exceptions documented in this doc.
- **Integration test pass rate:** 100% (or documented exceptions and process).
- **Regression run status:** All critical tests passing; process for known flakes or skipped tests documented.
- **Perf run status:** No critical regressions; performance tests run if defined; baseline or "no regression" policy.
- **Security test run status:** `npm audit` and secret scan run; no critical/high unmitigated; exceptions require rlse-mgmt owner approval and mitigation plan.
- **Open bugs:** See "Deciding on open bugs at release date" below.

### Deciding on open bugs at release date

- **P0 / P1:** No open P0 or P1 bugs at go/no-go. If one is found, fix before release or slip release.
- **P2:** May ship with open P2 only if: (1) documented in "Open bugs and gating issues" below, (2) impact and mitigation/workaround described, (3) rlse-mgmt owner and tech lead approve.
- **P3+:** May be deferred with a tracking issue; list in open bugs with "defer" decision.
- **Approvers for shipping with known bugs:** Rlse mgmt owner + tech lead (or as per project).
- **Per-bug requirement:** Severity, impact, mitigation or workaround, and decision (ship / defer / fix before release) must be recorded in the open bugs section.

### Go/no-go decision

**Decision:** <span style="color:green">**Approved for release**</span>  
**Approved by:** Karthik Bacherao  
**Date:** 2026-03-15  

Release criteria (coverage, tests, open bugs) were met; no blocking issues. v0.2.0 released to production as planned.

**Deployment / tag:** Release deployed. Git tag **v0.2.0-alpha** created and points at the deployed commit (use for rollback or reference).

---

## Open bugs or other gating issues tracked by rlse-mgmt

**At time of release (2026-03-15):** No open P0 or P1 bugs. No gating issues blocking release.

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| RLSE-001 | Phone call agent connection times ~10s; connection pooling required. | P2 (Performance) | Deferred | Moved to future release (not in v0.2.0 scope). |
| RLSE-002 | Language detection flaky; agent may speak in wrong language. | P3 (Low) | **Fixed** | Fixed in v0.2.0. |

*Update this table as bugs are found or resolved. Keep it as the single place for gating items for v0.2.0.*

**Fixed bugs:** See [bug-fixes.md](./bug-fixes.md) for a list of bugs fixed in this release.

---

## Code coverage (at time of release)

**v0.2.0 target:** Minimum **60%** combined integration + regression **line** coverage (per go/no-go criteria).

### Coverage results (v0.2.0)

Coverage was run and artifacts stored under `apps/askable/test-results/v0.2.0/coverage/`. Summary:

| Metric     | Result  | Target | Status   |
|------------|---------|--------|----------|
| **Lines**  | **61.34%** | 60%  | ✅ Meets |
| Statements | 60.95% | 60%  | ✅ Meets |
| Functions  | 56.4%  | —     | Below 60% |
| Branches   | 47.05% | —     | Lowest; focus for future |

- **Line coverage 61.34%** (1712/2791 lines) meets the v0.2.0 60% target.
- **Statements 60.95%** also meets target. Branches (47.05%) and functions (56.4%) are documented gaps for future improvement.

**Full report:** [docs/v0.2/coverage-report.md](../../docs/v0.2/coverage-report.md) — per-route and per-module breakdown, threshold status, and how to regenerate.

**Artifacts:** `apps/askable/test-results/v0.2.0/coverage/` (HTML report: `index.html`; raw: `coverage-final.json`).

---

## Planned scope (from askable docs)

The following v0.2.0 features are documented in `apps/askable/askable-*.md`. Use these as the source of truth for what *can* be planned; final scope for the March 15 release should be agreed by the team (subset by priority/capacity).

### Askable WS Server — [askable-ws-server.md](../../apps/askable/askable-ws-server.md)

| Feature ID | Feature | Priority | Status | Description |
|------------|---------|----------|--------|-------------|
| **AS-WS-2-1** | Connection Pooling | High | ⏩ Moved | Reuse Gemini WebSocket connections to improve connection establishment speed (addresses RLSE-001). Pool manager, reuse logic, health checks, pool size config. **Moved to future release (not shipping in v0.2.0).** |
| **AS-WS-2-6** | Dynamic Handoff to Human Agents | High | ✅ **Completed** | Intelligent handoff from AI agent to human sales/support agents; groups, dynamic phone selection, sticky routing, pre-call summaries, live CRM updates. |
| **AS-WS-2-7** | Leads & Customer Data Collection | High | ✅ **Completed** | Collect lead/customer details (phone, email, name, basic qualifiers) from both website and phone-call agents as first-class WS features. |
| **AS-WS-2-8** | LeadsQual Agent Flows | High | ✅ **Completed** | Specialized “LeadsQual” agent flows for qualifying inbound leads before human handoff, integrated with data collection. |
| **AS-WS-2-9** | PreSales Agent Flows | High | ✅ **Completed** | Pre-sales agents that guide users through discovery/objections and then hand off warm leads to sales. |
| **AS-WS-2-10** | Customer Service Agents with Data Collection & Knowledgeable Answering | High | ✅ **Completed** | Customer service agents that collect case data and answer questions via Knowledge Service before optionally escalating. Implemented v1 for HappyInvestor.in demo with unified customer-context tool, navigate-tab/display intents, and CMS-backed portfolio/ticket data for Karthik and Aneesh. |
| **AS-WS-2-11** | Basic E-commerce Integration | Medium | ✅ **Completed** | Enable AI agents to discover products from e-commerce platforms and add items to cart. Allows users to search for products via voice/text and perform basic cart operations. **Source: External request (FEAT-0.2-EXT-001).** |
| **AS-WS-2-12** | Conversation Summary Emails to Configured Admins | Medium | ✅ **Completed** | Send conversation summary emails only to configured admins; agent-level config for recipient list (fallback to env vars). See FEAT-0.2-RLSE-001 and [askable-ws-server.md](../../apps/askable/askable-ws-server.md). |

### Askable Widget — [askable-widget.md](../../apps/askable/askable-widget.md)

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| **AS-WIDGET-2-6** | Embeddable Voice Widget with Dynamic Actions | High | ✅ **Completed** – Embed mode for askable-ws (`data-embed`, `data-embed-container`, size/label config) for in-page placement (e.g. demo landing CTA) with a single mic button; reuses existing WS/audio pipeline. |
| **AS-WIDGET-2-8** | Embeddable Voice Forms for Data Collection | High | ✅ **Completed** | Voice-powered embeddable forms: widget attaches via `data-form-id`, discovers fields, sends schema to agent; tools `update_form_field` (live fill) and `submit_form` (form_submit intent); docs in askable-widget-docs. **Feature complete.** |
| **AS-WIDGET-2-2** | Basic Widget Analytics | High | ✅ **Completed** – Sparse, tenant-scoped analytics for widget loads, first mic click, session start/completion, and key error events across web widget and Exotel call flows. |
| **AS-WIDGET-2-4** | Enhanced Customization | Medium | ✅ **Completed** – Minimal but extensible customization for the Askable WS widget: agent-driven colors and status texts, script-level size presets and label/branding hints so the floating/embed widget better matches tenant branding. Implemented only for `askable-ws.js` in v0.2.0; see `rlse/v0.2.0/design-docs/as-widget-2-4-design.md`. |
| **AS-WIDGET-2-9** | CSP Evaluation & Implementation | High | ✅ **Completed** | Evaluate CSP options for audio processing (see `apps/askable/src/widget/CSP-OPTIONS.md`) and implement the most secure option that balances performance and compatibility for websites with strict CSPs. Implemented hybrid approach: AudioWorklet with separate file (primary) for better performance, with automatic fallback to ScriptProcessorNode for maximum CSP compatibility. See design doc: `rlse/v0.2.0/design-docs/as-widget-2-9-design.md`.

### Knowledge Service — [askable-knowledge-service.md](../../apps/askable/askable-knowledge-service.md)

No additional v0.2.0 features planned; Knowledge Service roadmap items remain future (post v0.2.0).

### External Feature Requests — [prd-v0.2.0.md](../../docs/v0.2/prd-v0.2.0.md)

| Feature ID | Feature | Priority | Status | Description |
|------------|---------|----------|--------|-------------|
| **FEAT-0.2-EXT-001** | Basic E-commerce Integration | Medium | ✅ **Completed** | Enable AI agents to discover products from e-commerce platforms and add items to cart. Allows users to search for products via voice/text and perform basic cart operations (add to cart, view cart). **Source: External request.** |

### Dashboard — [askable-dashboard.md](../../apps/askable/askable-dashboard.md)

No additional v0.2.0 features planned; dashboard enhancements remain future (post v0.2.0).

### Performance — [askable-performance.md](../../apps/askable/askable-performance.md)

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| **AS-PERF-2-1** | Redis Caching Layer | High | Cache agent configs, session data, frequently accessed data; TTL, invalidation, warming. **Moved to v0.3.0.** |
| **AS-PERF-2-2** | CDN Integration | High | CDN for widget script delivery to reduce global latency. **Moved to future release (post v0.3.0).** |
| **AS-PERF-2-3** | Connection Pooling | High | Same as AS-WS-2-1 (WebSocket server). **Moved to future release; will not ship in v0.2.0.** |

### Observability — [askable-observability.md](../../apps/askable/askable-observability.md)

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| **AS-OBS-2-2** | Real-time Alerting | High | Alerts for critical errors, connection failures, and performance issues; alert rules, notification channels, escalation. |

### Storage & Scalability — [askable-storage-scalability.md](../../apps/askable/askable-storage-scalability.md)

No features planned for v0.2.0; storage and scalability enhancements are deferred to future releases.

### Testing & Testability — [askable-testing-testability.md](../../apps/askable/askable-testing-testability.md)

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| **AS-TEST-2-1** | Unit Testing Framework | High | ✅ **Completed** — Vitest-based unit testing framework and utilities. |
| **AS-TEST-2-2** | Integration Testing (Framework + Test Cases) | High | ✅ **Completed** — Integration testing framework and core API/service test cases with defined coverage requirements. |
| **AS-TEST-2-3** | E2E Testing Framework & Common Scenarios | High | ✅ **Completed** — E2E framework (Playwright/Cypress) and test cases for common user scenarios (widget, WS, key flows). |
| **AS-TEST-2-4** | Test Coverage Requirements & Reporting (60% v0.2.0) | High | ✅ **Completed** — Coverage requirements and reporting targeting **60% combined** for v0.2.0, wired into CI and go/no-go criteria. |

### Release-level features (added via rlse docs)

| Feature ID | Feature | Priority | Description |
|------------|---------|----------|-------------|
| **FEAT-0.2-RLSE-001** | Conversation summary emails only to configured admins | Medium | ✅ **Completed.** Send conversation summary emails only to **configured admins**; **agent-level** config (`summaryEmailRecipients`). When set: to = agent list, BCC = Askable admins (env) for debugging/quality; otherwise to = env only. **AS-WS-2-12** in [askable-ws-server.md](../../apps/askable/askable-ws-server.md). Design: [as-ws-2-12-summary-email-admins-design.md](./design-docs/as-ws-2-12-summary-email-admins-design.md). |

### Release-level fixes (from v0.1.0 and v0.2.0)

| ID | Summary | Source |
|----|---------|--------|
| **RLSE-001** | Connection pooling for faster phone/agent connect (~10s today) | v0.1.0 open bugs → AS-WS-2-1 / AS-PERF-2-3 |
| **RLSE-002** | Language detection robustness (agent language vs configured) | v0.1.0 open bugs; relates to AS-KS-2-1 / multilingual and agent config |
| **RLSE-003** | Website agents non-responsive — users appeared unresponsive; sessions could hang. | v0.2.0 bug fix: website-only timers in voice-proxy (see [bug-fixes.md](./bug-fixes.md)). |

**Note:** The askable docs also define v0.3.0 roadmaps (e.g. load balancing, advanced theming, recommended product URLs, intent-based auto-open). Those are out of scope for v0.2.0.


## Related docs

- [Release v0.1.0](../v0.1.0/rlse-doc.md) — previous release
- [Askable platform overview](../../apps/askable/Askable.md)
- **v0.2.0 scope source:** `apps/askable/askable-*.md` (askable-ws-server.md, askable-widget.md, askable-knowledge-service.md, askable-dashboard.md, askable-performance.md, askable-observability.md, askable-storage-scalability.md, askable-testing-testability.md)
- **v0.2.0 PRD:** [prd-v0.2.0.md](../../docs/v0.2/prd-v0.2.0.md) — product requirements including external feature requests
- **v0.2.0 coverage report:** [docs/v0.2/coverage-report.md](../../docs/v0.2/coverage-report.md) — code coverage results and status at release
- Test spec / regression plan (v0.2 when created): `docs/v0.2/` — reference `.cursor/commands/testing/run-tests.md` for running suites
- Security: `.cursor/commands/security/run-security-checks.md`, optionally `run-audit-reports.md` before release

---

## Next steps

1. **Complete v0.2 project/version plan** — Use `.cursor/commands/project-mgmt/create-new-project-version.md` and `create-project-plan-with-documents.md` if not already done.
2. **Development** — Implement features and fixes; track progress in this doc.
3. **Pre-release** — When dev is complete, run `.cursor/commands/rlse-mgmt/pre-release-checklist.md` and fix any failures.
4. **Deploy** — When checklist passes, use `.cursor/commands/rlse-mgmt/deploy-release.md` to perform the release.
