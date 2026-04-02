# Release v0.6.0 — Master release document

**Release version:** v0.6.0  
**Rlse mgmt owner:** Karthik Bacherao (rlse-mgmt)  
**Last updated:** 2026-04-02  
**Status:** Planning — e‑commerce voice agents (discovery + support).  

**Target release date:** **2026-07-15**

---

## Status (top-level)

| Status | Value | Target date |
|--------|--------|-------------|
| Dev status | <span style="color:#e67700">**Planned**</span> | 2026-07-05 |
| QA status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-07-12 |
| Integration status | <span style="color:#e67700">**Planned (not started)**</span> | 2026-07-12 |
| Overall release status | <span style="color:#e67700">**Planning**</span> | **2026-07-15** |

*Legend: <span style="color:green">**Green**</span> = Complete / Released · <span style="color:#e67700">**Orange**</span> = In progress / On track · <span style="color:#c00">**Red**</span> = Not started / Blocked*

---

## Executive summary

v0.6.0 completes the **three‑release industry arc** with **e‑commerce / fashion / lifestyle / fitness** voice agents: **conversational discovery** (natural language “stylist” queries with context like weather and budget), **automated WISMO and returns** via **Shopify** and **logistics** integrations, **24/7 size & fit** guidance from SKU and sizing data, and **complex product consultation** (e.g. electronics spec comparison) to reduce checkout friction.

**Depends on:** v0.4.0 foundations (context, memory, tools, secure patterns) and stable v0.5.0 release practices.

**Target date:** **15 July 2026** (one month after v0.5.0).

**Out of scope (default):** Net‑new wealth or real estate vertical features unless explicitly cherry‑picked; horizontal multi‑region scale‑out.

**Perf baseline:** Not gated in this doc.

**Project / apps:** Askable (`apps/askable`), Knowledge Service, Dashboard; shared packages.

---

## Industry requirements mapping (v0.6.0)

### E‑commerce / fashion / lifestyle / fitness

| Capability | Release feature focus |
|------------|------------------------|
| **Conversational discovery** | Replace heavy filter UX with voice goals: weather + occasion + budget + **past sizing** preferences; curated looks from catalog + policies. |
| **WISMO & returns execution** | Integrations with **Shopify** (orders, refunds where supported) and **logistics** carriers; **resolve on the spot** vs ticket‑only when APIs allow. |
| **Size & fit assistant** | Nuanced fit guidance from **SKU attributes**, size charts, and user‑stated body constraints (e.g. wide hips + nominal size). |
| **Complex product consultation** | Side‑by‑side **spec comparison** for high‑consideration SKUs (laptops, electronics); objection handling at checkout. |

---

## Timeline

| Milestone | Target date | Status / notes |
|-----------|-------------|----------------|
| Code freeze | 2026-06-28 | |
| DEV complete | 2026-07-05 | |
| UT complete | 2026-07-07 | `VERSION_ID=v0.6.0` artifacts as applicable. |
| QA – Smoke | 2026-07-08 | Discovery + order lookup + fit flows. |
| QA – Regression | 2026-07-09 | |
| QA – Integration | 2026-07-10 | Shopify sandbox / mocks; carrier mocks. |
| QA – Sign-off | 2026-07-12 | |
| Go/no-go | 2026-07-13 | rlse-mgmt + tech lead. |
| **Release date** | **2026-07-15** | Tag **`v0.6.0-*`**. |

---

## Go/no-go decision criteria

- **Coverage:** **65–70%** combined integration + regression on critical paths; `apps/askable/test-results/v0.6.0/coverage/` when used.  
- **Tests:** 100% integration pass or approved exceptions.  
- **Regression/E2E:** Green on commerce scenarios (discovery, order status, returns path per integration depth).  
- **Security / fraud:** OAuth and API keys for Shopify/logistics reviewed; **no** open critical/high issues.  
- **Open bugs:** P0/P1 none; P2 per policy.

### Go/no-go decision (at release time)

**Decision:** _TBD_ · **Approved by:** _TBD_ · **Date:** _TBD_

---

## Open bugs or other gating issues tracked by rlse-mgmt

| ID | Summary | Severity | Status | Decision |
|----|---------|----------|--------|----------|
| _TBD_ | | | | |

---

## Planned scope — v0.6.0 (feature items)

### E‑commerce & customer support

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-EC-6-1** | Conversational discovery | High | Voice “stylist” flows: weather APIs, budget, catalog retrieval, preference memory. |
| **AS-EC-6-2** | WISMO automation | High | Order lookup, carrier status, proactive ETA explanations. |
| **AS-EC-6-3** | Returns & refunds execution | High | **Shopify** + policy‑aware returns; logistics alignment; idempotent tool calls. |
| **AS-EC-6-4** | Size & fit assistant | High | SKU + chart reasoning; user body constraints; safe disclaimers. |
| **AS-EC-6-5** | Complex product consultation | High | Spec matrices, compare‑at‑checkout, compatibility checks. |

### Platform / shared (only if required for commerce)

| ID | Feature | Priority | Description |
|----|---------|----------|-------------|
| **AS-EC-6-6** | Commerce tool & auth layer | High | Tenant OAuth, webhook verification, rate limits for partner APIs. |

---

## Handoff to pre-release and deploy

1. `.cursor/commands/rlse-mgmt/pre-release-checklist.md`  
2. `.cursor/commands/rlse-mgmt/deploy-release.md` on **2026-07-15**

---

## Related docs

- **[PRD v0.6.0](./prd-v0.6.0.md)** — product requirements, user journeys, feature catalogue, acceptance criteria  
- [v0.5.0](../v0.5.0/rlse-doc.md) · [v0.4.0](../v0.4.0/rlse-doc.md) · [v0.3.0](../v0.3.0/rlse-doc.md)  
- `apps/askable/askable-ws-server.md`, `askable-widget.md`  
- Testing / security commands under `.cursor/commands/`
