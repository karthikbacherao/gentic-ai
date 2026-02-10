# Release v0.1.0 — DEV notification (draft)

**Subject:** `[Release] v0.1.0 deployed to production`

**To:** DEV EMAIL group(s) (e.g. karthik.bacherao@gentic.in, aneesh@gentic.in)

---

**Version:** v0.1.0  
**Environment:** production  
**Date:** 2026-02-10

**Summary:**  
v0.1.0 is the first production release of Askable. It delivers the core customer-facing experience: marketing website with voice demo, embeddable Voice AI widget (WebSocket) with SRI/CSP, WebSocket server with JWT and Redis sessions, Knowledge Service (vector search, BM25, reranking, multi-tenant), lead notification workflow, and dashboard for agent and knowledge management. Security includes JWT for widget and voice proxy, SRI hashes for the widget script, and security.txt. Exotel telephony integration (VAPI URL, passthru, call summary) and conversation summarization are included. Internally: shared packages (@repo/database, lib, ui, themes), Prisma schema validated, no DB migrations in this release; test suite 34 unit + 144 integration + 21 regression (100% pass); combined coverage 57.08% (meets v0.1.0 target). Widget versioned under public/versions/v0.1.0 and latest.

**Key customer-facing features:**
- Voice AI widget (askable-ws.js) — embeddable WebSocket widget with SRI/CSP and secure proxy
- Website voice demo and industry demos (BFSI, E-commerce, Real Estate, Travel)
- WebSocket server — JWT auth, Redis sessions, quota bypass for local/test
- Knowledge Service — vector search, BM25, reranking, multi-tenant; v1/v2 APIs
- Lead notification workflow — approve, edit, send-sales-email APIs
- Dashboard — agent and knowledge management (create agent, knowledge, settings)
- Exotel telephony — add phone number, create call, get VAPI URL, passthru, call summary
- Conversation summarization and customer demo creation APIs
- Security — JWT, SRI hashes, security.txt, login/logout/session

**Internal / technical:**
- Shared packages: @repo/database (Prisma), @repo/lib, @repo/ui, @repo/themes
- No DB migrations in this release (per release decision); schema validated
- Test suite: 34 unit + 144 integration + 21 regression, 100% pass
- Combined integration+regression coverage 57.08%; versioned widget in public/versions/v0.1.0 and latest

**Links:**
- Internal release notes: `rlse/v0.1.0/release-notes-internal.md`
- Public release notes: `rlse/release-notes.md`
- Master release doc: `rlse/v0.1.0/rlse-doc.md`

**Rollback:** Revert deploy to previous artifact; point widget embed to public/versions/v0.1.0/ if needed. No DB migrations applied.

---

**To send via API when app is running:**  
`curl -X POST "http://localhost:3000/api/release-notification/production" -H "Content-Type: application/json" -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" -d @- <<'JSON'  
{"version":"v0.1.0","environment":"production","summary":"v0.1.0 is the first production release of Askable. It delivers the core customer-facing experience: marketing website with voice demo, embeddable Voice AI widget (WebSocket) with SRI/CSP, WebSocket server with JWT and Redis sessions, Knowledge Service (vector search, BM25, reranking, multi-tenant), lead notification workflow, and dashboard for agent and knowledge management. Security includes JWT for widget and voice proxy, SRI hashes for the widget script, and security.txt. Exotel telephony integration and conversation summarization are included. Internally: shared packages, Prisma validated, no DB migrations; test suite 34+144+21 passing; combined coverage 57.08%. Widget versioned under public/versions/v0.1.0 and latest.","featuresAndFixes":["Voice AI widget (askable-ws.js) with SRI/CSP and secure proxy","Website voice demo and industry demos (BFSI, E-commerce, Real Estate, Travel)","WebSocket server — JWT auth, Redis sessions","Knowledge Service — vector search, BM25, reranking, multi-tenant","Lead notification workflow and Dashboard (agent/knowledge management)","Exotel telephony, conversation summarization, customer demo APIs","Security: JWT, SRI, security.txt, auth","--- Internal ---","Shared packages @repo/database, lib, ui, themes; no DB migrations","Test suite 34+144+21 pass; coverage 57.08%; versioned widget v0.1.0 and latest"],"links":[{"label":"Internal release notes","url":"rlse/v0.1.0/release-notes-internal.md"},{"label":"Public release notes","url":"rlse/release-notes.md"},{"label":"Master release doc","url":"rlse/v0.1.0/rlse-doc.md"}],"rollbackReminder":"Revert deploy to previous artifact; widget to public/versions/v0.1.0/ if needed. No DB migrations applied."}  
JSON`
