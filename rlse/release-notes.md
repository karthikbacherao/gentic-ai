# Askable — Release notes (public)

Public-facing release notes for the Askable platform. Newest releases first.

---

## v0.3.0 (2026-04-12)

**Third production release** — Faster, more reliable voice on the web, stronger performance foundations, and clearer quality checks behind the scenes.

### Highlights

- **Clearer voice on noisy sites** — Smarter handling of when you are speaking and reduced background noise so conversations feel more natural and responsive.
- **Speed and stability** — Under-the-hood improvements so answers and sessions stay quick as usage grows, with optional caching when your team enables it.
- **Safer rollouts** — Automated performance checks help catch slowdowns before they reach customers.
- **Reliable script hosting** — The current release widget bundle is published under a stable path so your site always loads the right script.

### Improvements and fixes

- Smoother website voice experience with better timing and audio quality in real-world conditions.
- Database and infrastructure tuning for common conversation paths.
- Internal tooling for performance baselines and comparisons (web and phone journeys).

### Upgrade / migration

- If you pin the widget by URL, use your agreed version folder (for example `public/versions/v0.3.0/`) or the current release path your team documents (for example `versions/release-latest/` on the Askable host). Update **integrity (SRI) hashes** whenever the script URL changes.
- No customer-facing breaking changes are intended for standard embeds; confirm with your implementation owner if you use custom integrations.

---

## v0.2.0 (2026-03-15)

**Second production release** — Smarter handoffs, voice forms, e-commerce, and a more reliable website voice experience.

### Highlights

- **Handoff to human agents** — AI agents can hand off to your sales or support team with dynamic phone selection, pre-call summaries, and live CRM updates.
- **Leads and data collection** — Capture lead and customer details (phone, email, name) from both website and phone conversations.
- **LeadsQual and PreSales flows** — Qualify inbound leads and guide users through discovery before handing off warm leads to sales.
- **Voice forms** — Embed voice-powered forms on your site; visitors can fill and submit forms by speaking.
- **E-commerce by voice** — Users can discover products and add items to cart via voice or text.
- **Conversation summaries for your team** — Send conversation summary emails only to the admins you configure per agent.
- **More reliable website voice** — Improved session handling and timeouts so website voice sessions no longer hang or appear unresponsive.
- **Widget improvements** — Embeddable voice widget, basic analytics, better customization and CSP-friendly audio.

### Improvements and fixes

- Voice proxy now uses website-specific timers (silence detection, no-response timeouts, max session length) for a more responsive experience.
- Phone call summaries are sent reliably even when the call ends quickly.
- Versioned widget assets for v0.2.0 and `latest` for safe rollbacks.

### Upgrade / migration

- Use the versioned widget from `public/versions/v0.2.0/` for a pinned release, or `public/versions/latest/` for the current release. No breaking changes from v0.1.0.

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
