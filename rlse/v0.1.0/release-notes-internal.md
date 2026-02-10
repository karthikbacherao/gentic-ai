# Release notes (internal) — v0.1.0

**Release version:** v0.1.0  
**Target environment:** Production  
**Release date:** 2026-02-10  
**Rlse owner:** Karthik Bacherao

---

## Summary

v0.1.0 is the first production release of the **Askable** platform. It delivers the core customer-facing experience: marketing website with voice demo, voice AI widgets (WebSocket, Native, Live), Askable WS server, and Knowledge Service. Dashboard, security, performance, and observability are partially implemented with core functionality in place.

---

## Features and fixes

### Customer-facing

- **Marketing website and voice demo** — Homepage with industry sections (BFSI, E-commerce, Real Estate, Travel), voice demo, and waitlist signup.
- **Askable Voice Widget (WebSocket)** — Embeddable widget (`askable-ws.js`) with SRI/CSP support; WebSocket proxy, JWT auth, session handling.
- **Askable Widget variants** — Native and Live widget builds; versioned assets under `public/versions/` (v0.1.0, latest).
- **WebSocket server** — JWT validation, session storage (Redis), quota bypass for local/test.
- **Knowledge Service integration** — Vector search, BM25, reranking, multi-tenant; v1/v2 API routes.
- **Dashboard (agent/knowledge)** — Agent and knowledge management UI (askable/agent/create, askable/knowledge, askable/settings).
- **Security** — JWT for widget/voice proxy, SRI hashes for widget script, security.txt, basic auth flows (login/logout/session).
- **Exotel telephony** — Add phone number, create call, get VAPI URL, passthru, send call summary.
- **Conversation summarization** — API for summarizing conversations (website type).
- **Customer demo creation** — Create demo agent and customer demo APIs; demo landing and create-demo flows.

### Internal / technical

- **Shared packages** — @repo/database (Prisma), @repo/lib, @repo/ui, @repo/themes; multi-tenant schema with tenantId/userId.
- **Redis sessions** — Session storage for voice proxy and Exotel flows (Upstash Redis).
- **Supabase vector store** — Used by Knowledge Service for vector search.
- **Lead notification workflow** — Workflow APIs: approve, edit, send-sales-email.
- **Release notification workflow** — Pre-release summary and production release emails to DEV group (POST /api/release-notification/pre-release, /production).
- **Test suite** — Unit (34), integration (144), regression (21); combined integration+regression coverage 57.08% (meets v0.1.0 target 50%).

---

## Database migrations

- **This release:** No database migrations were run as part of this deploy (per release decision).
- **If needed later:** Run `npm run db:migrate:deploy` with production `DATABASE_URL` when migrations are required. Schema validated via `npx prisma validate` (packages/database).

---

## Breaking changes

- None for v0.1.0.

---

## Known issues and workarounds

| ID | Summary | Workaround |
|----|---------|------------|
| RLSE-001 | Phone call agent connection times ~10s | Defer; connection pooling planned for next release. |
| RLSE-002 | Language detection occasionally flaky | Defer; fix planned in v0.2. |
| REG-CRIT-006 | Waitlist duplicate test can be flaky | Rerun regression suite if needed; test passed on rerun. |

---

## Rollback

- **Application:** Revert to previous deployment (e.g. previous Docker image or release branch). Redeploy previous artifact.
- **Widget:** Point embed to a versioned script, e.g. `public/versions/v0.1.0/askable-ws.js` and matching `sri-hashes.json` in that folder.
- **Database:** No migrations were applied in this release; no DB rollback required for v0.1.0.
- **Tag:** If tag was pushed, document the rollback commit and notify DEV group.

---

## Links

- [Master release doc (rlse-doc)](./rlse-doc.md)
- [Test spec / regression plan](../../docs/v0.1/test-spec-doc-v0.1.md)
- [Integration test plan](../../docs/v0.1/integration-test-plan-v0.1.md)
- [Test coverage report](../../docs/v0.1/coverage-report.md)
- [Askable platform overview](../../apps/askable/Askable.md)
