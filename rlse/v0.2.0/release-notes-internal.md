# Release notes (internal) — v0.2.0

**Release version:** v0.2.0  
**Target environment:** Production  
**Release date:** 2026-03-15  
**Rlse owner:** Karthik Bacherao

---

## Summary

v0.2.0 is the second production release of the **Askable** platform. It adds dynamic handoff to human agents, leads/customer data collection, LeadsQual and PreSales flows, customer-service agents with data-aware answering, basic e-commerce integration, voice forms and embeddable widgets, widget analytics, CSP-hardened audio, conversation summary emails to configured admins, and the website agents non-responsive fix (voice-proxy timers). Test coverage targets 60% combined integration + regression.

---

## Features and fixes

### WebSocket server / agents

- **Dynamic handoff to human agents (AS-WS-2-6)** — Intelligent handoff from AI to human sales/support; groups, dynamic phone selection, sticky routing, pre-call summaries, live CRM updates.
- **Leads & customer data collection (AS-WS-2-7)** — Collect lead/customer details (phone, email, name, qualifiers) from website and phone-call agents.
- **LeadsQual agent flows (AS-WS-2-8)** — Specialized LeadsQual flows for qualifying inbound leads before human handoff.
- **PreSales agent flows (AS-WS-2-9)** — Pre-sales agents for discovery/objections and warm lead handoff.
- **Customer service agents (AS-WS-2-10)** — Data collection, Knowledge Service–backed answers, navigate-tab/display intents (e.g. HappyInvestor.in demo).
- **Basic e-commerce integration (AS-WS-2-11, FEAT-0.2-EXT-001)** — Product discovery and cart actions from voice/text.
- **Conversation summary emails to configured admins (AS-WS-2-12, FEAT-0.2-RLSE-001)** — Agent-level `summaryEmailRecipients`; emails only to configured admins (BCC to Askable admins for debugging).

### Widget & UX

- **Embeddable voice widget (AS-WIDGET-2-6)** — Embed mode for askable-ws (`data-embed`, `data-embed-container`), single mic button, size/label config.
- **Voice forms (AS-WIDGET-2-8)** — Voice-powered forms: `data-form-id`, `update_form_field`, `submit_form`, form_submit intent.
- **Basic widget analytics (AS-WIDGET-2-2)** — Tenant-scoped analytics for loads, first mic click, session start/complete, key errors (web + Exotel).
- **Enhanced customization (AS-WIDGET-2-4)** — Agent-driven colors/status, size presets, label/branding for askable-ws.js.
- **CSP evaluation & implementation (AS-WIDGET-2-9)** — AudioWorklet with fallback to ScriptProcessorNode for CSP compatibility.

### Bug fixes

- **RLSE-003 — Website agents non-responsive** — Website-only timers in voice-proxy: 750 ms silence → audio_stream_end; 30 s no-response disconnect; 5 min max session.
- **Exotel call summary** — Summarization moved to POST `/api/exotel/trigger-call-summary` so it completes before socket close; handler awaits API on stop, fire-and-forget on close/error.

### Internal / technical

- **Testing** — Unit/integration/E2E frameworks; 60% combined integration + regression coverage target; Playwright customer deployment regression; test results under `apps/askable/test-results/v0.2.0/`.
- **Versioned widget** — `public/versions/v0.2.0/` and `public/versions/latest/` for askable-ws.js and SRI hashes.

---

## Database migrations

- **This release:** Production migrations were run via `npm run deploy:prod` in `packages/database`. No pending migrations at deploy time (4 migrations already applied).
- **Future:** Run `npm run deploy:prod` (or `deploy:staging`) from `packages/database` with appropriate `.env.production` / `.env.staging`.

---

## Breaking changes

- None. Agent-level `summaryEmailRecipients` is additive; existing env-based summary recipients still supported when not set.

---

## Known issues and workarounds

| ID | Summary | Workaround |
|----|---------|------------|
| RLSE-001 | Phone call agent connection times ~10s; connection pooling required. | Deferred; moved to future release. |
| RLSE-002 | Language detection flaky; agent may speak wrong language. | P3; target fix in future release. |

---

## Rollback

- **Application:** Revert to previous deployment (e.g. Vercel rollback or previous release branch). Redeploy previous artifact.
- **Widget:** Point embed to versioned script: `public/versions/v0.2.0/askable-ws.js` (or previous version) and matching `sri-hashes.json` in that folder.
- **Database:** No new migrations applied in this deploy; no DB rollback required. If a future release applies migrations, follow Prisma rollback/restore procedures.
- **Tag:** If tag was pushed, document the rollback commit and notify DEV group.

---

## Links

- [Master release doc (rlse-doc)](./rlse-doc.md)
- [Bug fixes](./bug-fixes.md)
- [Test results](../../apps/askable/test-results/v0.2.0/) — `test-run.log`, Playwright report under `playwright/run-*`
- [Askable platform overview](../../apps/askable/Askable.md)
- Deployment: `.cursor/skills/devops/deployment.md` — Vercel deploy, health checks, rollback.
