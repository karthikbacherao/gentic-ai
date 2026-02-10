# Askable — Release notes (public)

Public-facing release notes for the Askable platform. Newest releases first.

---

## v0.1.0 (2026-02-10)

**First production release of Askable** — Voice AI for your website and phone.

### Highlights

- **Voice AI widget** — Add a voice assistant to your site with one script. Visitors can talk to your AI agent from the browser (WebSocket-based widget with secure proxy).
- **Website voice demo** — Try the voice experience on the marketing site with industry-specific demos (BFSI, E-commerce, Real Estate, Travel).
- **Phone integration (Exotel)** — Connect Askable to phone calls: get WebSocket URL for VAPI, handle call passthru, and send call summaries.
- **Knowledge-backed answers** — AI answers are grounded in your content via vector search, BM25, and reranking (multi-tenant).
- **Lead capture** — Waitlist signup and lead notification workflow so sales can follow up.
- **Agent and knowledge management** — Create and manage agents and knowledge bases from the Askable dashboard.
- **Security** — JWT authentication for widget and voice sessions; SRI hashes for script integrity; security.txt and basic auth for dashboard.

### Improvements and fixes

- First stable release of the Askable WebSocket widget and voice proxy.
- Production-ready widget build with versioned assets (`v0.1.0`, `latest`) for safe rollbacks.
- Full test suite: unit, integration, and regression tests passing; coverage meets v0.1.0 target.

### Upgrade / migration

- N/A — initial release. Use the versioned widget script and SRI hashes from `public/versions/v0.1.0/` for a pinned release.
