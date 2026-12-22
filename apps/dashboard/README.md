# Gentic Dashboard

Gentic Dashboard is the operator console for auth, tenancy, agents, knowledge, and workflows. Each signed-in user gets one `gentic-{userId}` workspace. The console reuses the Askable platform tables and services, with collection-based knowledge and Gentic-only operator routes.

**Live product:** [app.gentic.in](https://app.gentic.in/)

Local app: [http://localhost:3000](http://localhost:3000) (`npm run dev`). Playwright e2e uses port `3010`.

## What the dashboard does

Operators sign in, create agents, attach knowledge collections, compile workflows, and test sessions before deploy. Copy lives in `src/cms/gentic-dashboard.ts`. Operator data is keyed by `tenantId` and `userId`. Production URLs sit at the app root; legacy `/ai-agent/*` paths redirect.

| Surface | Route | Output |
|---------|-------|--------|
| Login | `/login` | Session on `gentic-{userId}` |
| Overview | `/` | Agents and observability summary |
| Agents | `/agents` | Grid, create wizard, templates, skills, detail |
| Knowledge | `/knowledge` | Collections, crawl, upload, connectors |
| Workflows | `/workflows` | Markdown author, builder, status, schedules |
| Playground | `/playground` | Live agent chat before deploy |
| Integrations | `/integrations` | CRM, marketing, ticketing, API connections |
| Settings | `/settings` | General, users, branding, notifications, API keys |

### Current state

The live console and login are up. Sprints 0–16 shipped the operator shell and wired hub pages. Most PRD routes are live. A few workflow sub-pages still use demo UX, and billing plans plus encryption stay CMS-only.

| Area | Status | Current state |
|------|--------|---------------|
| Live product | Complete | Operator console and login are live at [app.gentic.in](https://app.gentic.in/). |
| Auth + tenancy | Complete | Supabase login mints `gentic-{userId}` with one workspace and no tenant switcher. |
| Operator shell | Complete | Root URLs, PRD submenu, and redirects from `/ai-agent/*`, `/gentic/*`, and `/askable/*`. |
| Agents | Complete | List, create, templates, skills, and detail tabs for profile, collections, sources, and skills. |
| Knowledge | Complete | Collection CRUD, website crawl, document upload, job status, and connector bridge. |
| Workflows | Partial | Hub, Markdown builder, status, and schedules are wired. Logic, escalation, and API-trigger pages still use `@repo/ui` demo UX. |
| Playground | Complete | Agent picker and live Gemini text chat. Voice/widget preview is optional via Askable. |
| Integrations | Complete | Connection CRUD, category pages, and sync-state status on the hub. |
| Analytics + security | Complete | Live counters, performance, leads, reports, audit, PII, and RBAC pages. |
| Billing | Partial | Hub, usage, and history read `TaskBilling`. Plans stay CMS-only until Stripe. |
| Settings + team | Complete | General, users, branding, notifications, API keys, and account save to `Askb*` / `User`. |
| Encryption + compliance meetings | Partial | Encryption is a platform-managed CMS note. Compliance meetings is a CMS defer page. |
| Multi-collection retrieval | Partial | Agents can store multiple collection ids. Retrieval union is still deferred. |
| Demo fixture | Complete | Seed fixture for `demo@gentic.in` exists for local and staging consoles. |

### Related docs

- [Dashboard build plan](./docs/Gentic-Dashboard-Build-Plan.md)
- [Platform architecture spec](../askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md)
- [Askable Phase 1 build plan](../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md)
- [Askable app](../askable/README.md)
- [Knowledge service](../knowledge-source/README.md)

## Local run

```bash
cd apps/dashboard
cp .env.example .env.development
# fill DATABASE_URL, Supabase, and service URLs
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then sign in at `/login`.
