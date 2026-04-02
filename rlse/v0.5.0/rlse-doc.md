# Release v0.5.0 — Master release document

**Release version:** v0.5.0  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-04-02  
**Status:** Planning — wealth management + real estate voice agents (builds on v0.4.0 foundations).  

**Target release date:** **2026-06-15**

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:#e67700">**Planned**</span> | 2026-06-05 |
| QA status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-06-12 |
| Integration status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-06-12 |
| Overall release status | <span style="color:#e67700">**Planning**</span> | **2026-06-15** |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.5.0 delivers the first **vertical voice agent packages** on top of v0.4.0: **BFSI / wealth management** (advisor augmentation, on‑demand portfolio briefs, secure onboarding, empathetic premium personas) and **Indian residential real estate** (24/7 lead qualification with regional personas, instant site‑visit scheduling with CRM/calendar writeback, grounded property and compliance explanations).

**Depends on:** v0.4.0 context builders, memory, secure capture, integration contracts, and document ingestion foundations.

**Target date:** **15 June 2026** (one month after v0.4.0).

**Out of scope:** Full **e‑commerce** agent suite (discovery, WISMO, size & fit) — **v0.6.0**. Multi‑region scale‑out and advanced APM remain backlog unless pulled in.

**Perf baseline:** Not gated in this doc.

**Project / apps:** Askable (`apps/askable`), Knowledge Service, Dashboard; shared packages.

---

## Industry requirements mapping (v0.5.0)

### BFSI / Wealth management

| Capability | Release feature focus |
|------------|------------------------|
| **Advisor augmentation** | Tools to log interaction notes / next steps to **CRM**; **book advisor meetings** via calendar integration; routine policy/KB queries with human‑in‑the‑loop handoff. |
| **On‑demand portfolio reviews** | Short verbal briefs combining **market context** (rates, macro events) with **personal holdings** context from approved data sources; time‑boxed (e.g. ~30s) responses. |
| **Secure onboarding** | Guided flows for **loan origination / mandate registration** using v0.4.0 secure capture; explicit confirmations and audit trail. |
| **Proactive advisory** | **Stretch:** outbound call or scheduled nudge flows (“gold allocation below target”) using memory + market signals; may ship as pilot behind feature flags. |
| **Empathetic “high professional” concierges** | Persona packs: **high professional** / **soft‑spoken narrative**; strict brand tone; lead qualification that preserves trust for HNW users. |

### Indian real estate — residential

| Capability | Release feature focus |
|------------|------------------------|
| **24/7 lead qualification & scoring** | Pre‑sales agent: budget, location, intent, loan pre‑approval **vetting**; **regional personas** (e.g. Mumbaikar, North Indian) where configured. |
| **Instant site‑visit scheduling** | **Native read/write**: create calendar events, send invites, update **CRM** pipeline stages — minimal human latency. |
| **Complex property detailing** | **Retrieve‑then‑answer** over ingested brochures/legal addenda; **carpet vs super built‑up**, **Vastu**, **RERA** status from **documents**, not free‑generated facts. |

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-05-29 | v0.4.0 must be **released** before full v0.5.0 integration hardening. |
| DEV complete | 2026-06-05 | Committed vertical features merged. |
| UT complete | 2026-06-07 | `VERSION_ID=v0.5.0` artifacts as applicable. |
| QA – Smoke | 2026-06-08 | Staging: wealth + real estate happy paths. |
| QA – Regression | 2026-06-09 | Regression + E2E. |
| QA – Integration | 2026-06-10 | CRM/calendar sandbox or mocks + DB. |
| QA – Sign-off | 2026-06-12 | |
| Go/no-go | 2026-06-13 | rlse-mgmt + tech lead. |
| **Release date** | **2026-06-15** | Tag **`v0.5.0-*`**. |

---

## Go/no-go decision criteria

- **Coverage:** **65–70%** combined integration + regression on critical paths; `apps/askable/test-results/v0.5.0/coverage/` when used.  
- **Tests:** 100% integration pass or approved exceptions.  
- **Regression/E2E:** Green on wealth + real estate scenarios.  
- **Security:** No open **critical/high** without mitigation.  
- **Data / compliance:** CRM and calendar writes reviewed for idempotency and tenant isolation.  
- **Open bugs:** P0/P1 none; P2 per policy.

### Go/no-go decision (at release time)

**Decision:** _TBD_ · **Approved by:** _TBD_ · **Date:** _TBD_

---

## Open bugs or other gating issues tracked by rlse-mgmt

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| _TBD_ | | | | |

---

## Planned scope — v0.5.0 (feature items)

### Wealth management (BFSI)

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-WM-5-1** | Advisor augmentation toolkit | High | CRM note logging, task creation, **meeting booking** tools; routine policy/KB retrieval with escalation. |
| **AS-WM-5-2** | On‑demand portfolio brief | High | Synthesize **market** + **holdings** into short voice answers; configurable data boundaries. |
| **AS-WM-5-3** | Secure onboarding flows | High | Loan/mandate style flows on top of v0.4.0 capture; confirmations and audit. |
| **AS-WM-5-4** | Premium personas | High | “High professional” / soft‑spoken narrative; brand‑locked tone packs. |
| **AS-WM-5-5** | Proactive advisory (pilot) | Medium / Stretch | Alerts + optional outbound or scheduled session triggers; feature‑flagged. |

### Real estate

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-RE-5-1** | 24/7 lead qualification & scoring | High | Scripted + LLM scoring; budget, location, intent, loan readiness. |
| **AS-RE-5-2** | Regional persona packs | High | Culturally resonant defaults per region/language where configured. |
| **AS-RE-5-3** | Site‑visit scheduling & CRM | High | Calendar create/update, invite email/SMS hooks, CRM stage updates. |
| **AS-RE-5-4** | Grounded property & legal Q&A | High | Document‑grounded answers for areas, Vastu, RERA; glossary for jargon. |

---

## Handoff to pre-release and deploy

1. `.cursor/commands/rlse-mgmt/pre-release-checklist.md`  
2. `.cursor/commands/rlse-mgmt/deploy-release.md` on **2026-06-15**

---

## Related docs

- **[PRD v0.5.0](./prd-v0.5.0.md)** — product requirements, user journeys, feature catalogue, acceptance criteria  
- [v0.4.0](../v0.4.0/rlse-doc.md) · [v0.6.0](../v0.6.0/rlse-doc.md) · [v0.3.0](../v0.3.0/rlse-doc.md)  
- `apps/askable/askable-ws-server.md`, CMS/site configs for demos  
- Testing / security commands under `.cursor/commands/`
