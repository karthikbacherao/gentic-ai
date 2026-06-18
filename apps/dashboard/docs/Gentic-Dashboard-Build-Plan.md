# Gentic Dashboard — Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan for **Gentic Dashboard** at `apps/dashboard` — the internal/platform operator console on shared `Askb*` and `AskableWm*` tables, with **per-user `gentic-{userId}` tenancy** (single workspace, no switcher), **collection-based** knowledge, and **`ai-agent/*` operator UX** repurposed per PRD |
| **Status** | Approved — Sprints 0–16 **shipped**; **Sprint 17** current (demo fixture + operator polish) |
| **Last updated** | 2026-06-18 — User Management wired; workflow sub-pages reuse `@repo/ui`; settings/branding/notifications/api parity; skeleton loaders |
| **Current sprint** | **Sprint 17** — Demo account fixture (`demo@gentic.in`) |
| **Approved by** | Karthik Bacherao — 2026-06-17 |
| **Audience** | Engineering leads, platform squads, product |

## How to read this document

Gentic Dashboard is the **Gentic org operator console**. It reuses the same database tables, Workflow Manager integration, knowledge ingestion pipeline, and agent runtime as **Askable** (`apps/askable`), but differs in **tenancy and knowledge grouping**:

| Dimension | Askable | Gentic Dashboard |
|-----------|---------|------------------|
| `tenantId` | `askable-{userId}` (+ optional **extra workspaces** / tenant switcher) | **`gentic-{userId}`** minted at signup/login — **one workspace per user**, no switcher |
| Product identity | `askable-*` tenant prefix; login via `apps/askable` | **`gentic-*` tenant prefix** + **`User.appProduct = 'gentic-dashboard'`** (proposed) — login via `apps/dashboard` |
| Knowledge grouping | One default collection per workspace; multi-workspace via tenant switcher | **Many collections** under the user's single `gentic-{userId}` tenant |
| Agent ↔ knowledge | `configuration.knowledgeCollectionId` (single) + `knowledgeSourceIds[]` | **Collections** (1..N) + **source bindings** + **skill bindings** on one agent screen |
| RBAC | `AskbUserRole` per workspace (multi-tenant per email) | `AskbUserRole` for **`gentic-{userId}` only** — team invites add roles on **that** tenant, not new personal workspaces |
| Auth | Supabase (same project) | Supabase (same project); **dashboard login route** mints gentic tenant + product flag |
| Operator UX | Askable P1X surfaces (`AgentsGrid`, `KnowledgeOperationsPage`, …) | **`apps/dashboard/src/app/ai-agent/*`** — repurpose existing pages; extend where missing (per PRD) |

Work is sequenced: **foundation (auth, shell) → tenant/product identity → admin APIs scoped to session tenant → repurpose ai-agent UX to `Askb*` → Gentic-only extensions (multi-collection agents, collection CRUD) → observability and search**.

Phases assume the platform spine from [Askable-Platform-Phase-1-Build-Plan.md](../../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) is largely **COMPLETE** (WM, ingestion, integrations). **Gentic reuses Askable's data model and admin API patterns, not Askable's operator UI components.**

**Status legend:** **Not started** — no implementation. **In progress** — partial code in repo. **Complete** — meets row outcome for this plan. **Superseded** — replaced by strategy pivot (see [§Shell strategy](#shell-strategy-repurpose-ai-agent-dashboard)).

---

## Shell strategy: operator console at app root

**Decision (2026-06-17):** Host the Gentic operator console at **minimal root URLs** for production (`app.gentic.in`). Use a Next.js **route group** `(operator)` so the shared shell layout does not appear in the URL. Repurpose existing **`ai-agent/*` page components** as wiring targets; add **redirects** from legacy paths.

| Concern | Approach |
|---------|----------|
| Production URLs | **`/`**, **`/agents`**, **`/agents/create`**, **`/knowledge`**, … — no `/ai-agent` prefix |
| Shared layout | `app/(operator)/layout.tsx` → **`ai-agent/layout.tsx`** (SideMenu, theme AppBar, AppTheme) |
| Legacy bookmarks | `next.config.mjs` redirects: `/ai-agent/agents` → `/agents`, `/gentic/*` → `/*`, etc. |
| Agent detail | `/agents/[agentId]`; middleware redirects `/ai-agent/{id}` → `/agents/{id}` |
| Demo dashboards | `/website-agent/*`, `/regulatory-compliance/*`, … stay as **sibling routes** (unaffected); gate on `app.gentic.in` in prod later |
| Login | `/login` → post-auth **`/`** |

**Hosting example (`app.gentic.in`):**

```
/login              →  sign in
/                   →  overview (auth-gated)
/agents             →  agent grid
/agents/create      →  create wizard
/agents/[agentId]   →  agent detail
/knowledge          →  knowledge ops
/workflows          →  workflows hub + sub-pages (builder, logic, escalation, api-triggers, schedules)
/playground         →  agent test surface (ai-agent/preview)
/integrations       →  integrations (+ crm, marketing, ticketing, api sub-pages)
/agents/skills      →  skills catalog (under Agent Management menu)
/settings           →  settings (+ general, users, branding, notifications, …)
```

**What stays the same:** `AuthForm`, `/api/gentic/admin/*` (Askable admin API **patterns**, not UI), collection-based knowledge, agent bindings model, shared `Askb*` tables.

**What gets deprecated:** `/gentic/*`, `/askable/*` in dashboard app (redirect to root routes), `src/lib/db/operations.ts` → `WA*`, porting Askable operator React components (`AgentsGrid`, `KnowledgeOperationsPage`, …) into dashboard.

**UX source of truth (PRD):** Repurpose **`ai-agent/*`** page components and `@repo/ui` dashboard primitives already used there. Extend or add pages under `ai-agent/` for gaps (schedules, skills, WM workflow author). Root `(operator)/*` routes continue to re-export or thin-wrap `ai-agent/*` implementations.

**Implementation anchors:**

| Path | Role |
|------|------|
| `src/app/ai-agent/layout.tsx` | **Active operator shell** (SideMenu, theme AppBar, `OperatorAuthGate`) |
| `src/app/ai-agent/` | **Primary operator UX** — page implementations, sub-routes, settings/security/analytics trees |
| `src/app/(operator)/` | Production URL aliases — re-export `ai-agent/*` until inlined |
| `src/cms/gentic-dashboard.ts` | Nav paths at root (`/agents`, …) |
| `next.config.mjs` + `src/middleware.ts` | Legacy URL compatibility |

---

## UX strategy: repurpose `ai-agent/*` operator surfaces

**Decision (2026-06-17, reaffirmed):** Gentic Dashboard operator UX is the existing **`apps/dashboard/src/app/ai-agent/*`** tree and its `@repo/ui/dashboard/ai-agent` page components — **not** a port of Askable's operator React surfaces.

**PRD rule (frozen):** Keep **all menus, pages, and sub-pages** exactly as defined in the ai-agent operator IA (see [Operator menu & wiring matrix](#operator-menu--page-wiring-matrix-prd)). Work is **incremental wiring** to `/api/gentic/admin/*` + `Askb*` — no IA redesign, no removal of sub-pages. Where backend exists before UI, ship the page on demo data and upgrade wiring in place.

| Concern | Approach |
|---------|----------|
| Menu / IA | **Frozen per PRD** — full submenus for Knowledge, Workflows, Integrations, Settings, Security, Billing, Support; see menu tree below |
| Menu deltas (2026-06-17) | **Schedules** → child under **Workflows & Rules**; **Agent Skills** → child under **Agent Management** (remove standalone top-level items) |
| Visual design | Same ai-agent components, MUI layout, breadcrumbs — no Askable operator UI |
| Data layer | Replace `WA*` / `demo-data/*` with gentic admin APIs when ready; track status in wiring matrix |
| Root URLs | `(operator)/**` mirrors `ai-agent/**` paths (e.g. `/knowledge/website`, `/workflows/schedules`, `/agents/skills`) |
| Askable operator UI | **Reference only** for API contracts — do not import into dashboard |
| Visual Builder sub-page | Page **stays in menu**; interactive `WorkflowBuilder` / `WAWorkflow` data replaced by WM markdown author over time (same route) |
| **Shell sections UX** | **Reuse `@repo/ui/dashboard/ai-agent` page components** for Analytics, Security, Compliance, Support, Billing, Playground — not simplified `*-hub-client` layouts (Sprint 16) |

### Shell sections — reuse ai-agent page UX (Sprint 16)

**Decision (2026-06-17):** The operator areas below must match the **full ai-agent sub-page UX** from `@repo/ui/dashboard/ai-agent` (StatCards, charts, tables, side panels, embed-code panel on Preview, etc.). Sprint 8 shipped **simplified Gentic hub clients** (`analytics-hub-client`, `security-hub-client`, …) with live API counters but **different layout** from the ai-agent pages. Sprint 16 **replaces** those hubs with thin **`Operator*Page` adapters** that render the shared ui components and inject real data or CMS copy.

**Implementation pattern (all shell sections):**

```
ai-agent/{area}/page.tsx
  → Operator{Area}Page (client, auth + fetch)
    → map API/CMS → props adapter
    → <Analytics | Security | Support | BillingOverview | Preview … /> from @repo/ui
```

| Area | Target `@repo/ui` component(s) | Route(s) | Data source | CMS (`gentic-dashboard.ts`) |
|------|-------------------------------|----------|-------------|----------------------------|
| **Analytics & Reports** | `Analytics` (hub) | `/analytics` | `GET /observability/summary`, widget summary | `genticAnalyticsPage` — titles, category cards, nav labels |
| | `PerformanceDashboard` | `/analytics/performance` | `AskbAgentActivityLog` via `/activity` | time-range labels, empty-state copy |
| | `LeadMetrics` | `/analytics/leads` | `AskbWidgetAnalyticsEvent` via `/analytics/widgets` | funnel copy |
| | `CustomReports` | `/analytics/reports` | observability summary + billing row counts | report templates list |
| **Security & Compliance** | `Security` (hub) | `/security` | observability summary + PII summary | `genticSecurityPage` — categories, encryption note |
| | `AuditLogs` | `/security/audit` | federated `/audit` feed | column labels |
| | `PIIHandling` | `/security/pii` | `/security/pii` → `AskbIngestTransform` | policy explainer text |
| | `DataEncryption` | `/security/encryption` | — (platform-managed) | `genticSecurityPage.encryptionNote` only |
| | `RoleBasedAccess` | `/security/rbac` | `AskbUserRole` via `/team` | role descriptions in CMS |
| | `Compliance` (hub) | `/compliance` | PII + audit summary stats | `genticCompliancePage` |
| | `Compliance` (meetings) | `/compliance/meetings` | — defer | CMS note or hide from prod nav |
| **Support & Documentation** | `Support` (hub) | `/support` | — | `genticSupportPage` — categories, help topics |
| | `ContactSupport` | `/support/contact` | — (form → email defer) | contact copy, SLA text |
| | Help / API docs / Training sub-pages | `/support/help`, `/api-docs`, `/training` | — | `helpTopics`, `apiDocSections`, `trainingLinks` in CMS |
| **Billing & Subscription** | `BillingOverview` (hub) | `/billing` | `TaskBilling` via `/billing` | `genticBillingPage` — plan cards copy |
| | Usage / History sub-pages | `/billing/usage`, `/billing/history` | `TaskBilling` rows | chart labels; **Plans** (`/billing/plans`) CMS-only until Stripe |
| **Agent Preview & Testing** | `Preview` + `LiveAgentPreview` | `/playground` | `GET /agents` for picker; runtime WS when ready | `genticPlaygroundPage` — embed instructions |
| | `Preview` (detail) | `/agents/[agentId]` | `GET/PATCH agents/[id]` | keep for preview tab inside governance shell (Sprint 11) |

**Adapter work (packages):** Prefer optional props on `@repo/ui` pages (`stats`, `events`, `auditRows`, …) over forking layouts. Keep `demo-data/*` as **fallback** when API returns empty. Adapters live in `apps/dashboard/src/lib/gentic/adapters/` or colocated `operator-*-page.tsx`.

**Deprecate after Sprint 16:** ~~`analytics-hub-client`, …~~ **Removed** (Sprint 16). Replaced by `operator-shell-pages.tsx`.

**Post-ship fix (Sprint 16):** `mergeAnalyticsData()` in `packages/ui/.../shell-page-props.ts` — partial observability overrides no longer clobber demo arrays with `undefined` (fixes Performance dashboard `.map` crash when tenant has no activity).

### Operator menu & page wiring matrix (PRD)

**Legend — UI wiring status**

| Status | Meaning |
|--------|---------|
| **Wired** | Page renders real `Askb*` / admin API data end-to-end |
| **Partial** | Page exists; mix of real APIs and legacy `WA*` or mocks |
| **API only** | Gentic admin API ready; UI still on demo / `WA*` |
| **Demo** | `@repo/ui/.../demo-data/*` or hardcoded mock arrays only |
| **Missing page** | Menu item in PRD; Next.js route not created yet (placeholder or 404) |

**Target side menu** (`ai-agent/layout.tsx` — root URLs). Source of truth: PRD + `AIAgentDashboard.tsx` menu tree, with the two deltas below.

```
Overview                          →  /
Agent Management                  →  /agents
  ├─ All Agents                   →  /agents
  ├─ Create Agent                 →  /agents/create
  ├─ Agent Templates              →  /agents/templates
  └─ Agent Skills          [NEW]  →  /agents/skills
Knowledge Sources                 →  /knowledge
  ├─ Website Crawling             →  /knowledge/website
  ├─ Document Upload              →  /knowledge/documents
  └─ Data Connectors              →  /knowledge/connectors
Workflows & Rules                 →  /workflows
  ├─ Visual Builder               →  /workflows/builder
  ├─ Conditional Logic            →  /workflows/logic
  ├─ Human Escalation             →  /workflows/escalation
  ├─ API Triggers                 →  /workflows/api-triggers
  └─ Schedules             [NEW]  →  /workflows/schedules
Analytics & Reports               →  /analytics  (+ performance, leads, reports)
Agent Preview & Testing           →  /playground
Integrations                      →  /integrations  (+ crm, marketing, ticketing, api)
Security & Compliance             →  /security  (+ compliance, rbac, encryption, pii, audit)
Billing & Subscription            →  /billing  (+ usage, history)
Settings                          →  /settings  (+ general, users, branding, notifications, api, account)
Support & Documentation           →  /support  (+ help, api-docs, contact, training)
```

**Page-level wiring matrix** (updated each sprint):

| Menu item | Route (target) | Page / component | Admin API | UI status | Notes |
|-----------|-----------------|------------------|-----------|-----------|-------|
| **Auth** | `/login` | `AuthForm` | login/session | **Wired** | `gentic-{userId}` + `User.appProduct` |
| **Overview** | `/` | `OperatorOverviewPage` | observability + agents | **Wired** | Gentic admin APIs + auth headers |
| **All Agents** | `/agents` | `agents-api-loader` + `AgentsClient` | `GET agents` | **Wired** | Live `AskbAgent` list |
| **Create Agent** | `/agents/create` | `create-agent-api-loader` | `POST agents` | **Wired** | CMS templates (8 starters) + collections/workflows; skeleton loader; `?templateId=` preselect |
| **Agent detail** | `/agents/[agentId]` | `OperatorAgentDetailPage` | `GET/PATCH agents/[id]` | **Wired** | Tabs: Profile, Collections, Sources, Skills, Activity |
| **Agent Templates** | `/agents/templates` | `OperatorTemplatesPage` | `GET agents` + CMS | **Wired** | CMS starters + clone-from-agent templates |
| **Agent Skills** | `/agents/skills` | `OperatorSkillsPage` | `GET /skills`, `PATCH agents` | **Wired** | Packaged registry + per-agent bindings |
| **Knowledge hub** | `/knowledge` | `knowledge-hub-client` | `GET collections`, bindings, query-traces | **Wired** | Collection picker + live bindings + query trace debug panel |
| **Website Crawling** | `/knowledge/website` | `website-crawling-client` | `POST crawl`, collections | **Wired** | Add site + sync via admin API |
| **Document Upload** | `/knowledge/documents` | `document-upload-client` | `POST uploads`, jobs, reingest | **Wired** | Upload + job status polling |
| **Data Connectors** | `/knowledge/connectors` | `OperatorKnowledgeConnectorsPage` | integrations connections | **Wired** | Bridge to `/integrations` hub |
| **Workflows hub** | `/workflows` | `workflows-hub-client` | `GET/POST workflows`, instances | **Wired** | Markdown author + compile/register/run |
| **Visual Builder** | `/workflows/builder` | `OperatorWorkflowBuilderPage` | compile/register + xyflow | **Wired** | Text-first Markdown author + read-only graph |
| **Conditional Logic** | `/workflows/logic` | `@repo/ui` `ConditionalLogic` | — (demo UX) | **Wired** | Full ai-agent page UX; WM wiring deferred |
| **Human Escalation** | `/workflows/escalation` | `@repo/ui` `HumanEscalation` | — (demo UX) | **Wired** | Full ai-agent page UX; WM wiring deferred |
| **API Triggers** | `/workflows/api-triggers` | `@repo/ui` `ApiTriggers` | — (demo UX) | **Wired** | Full ai-agent page UX; schedules remain on `/workflows/schedules` |
| **Workflow Status** | `/workflows/status` | `OperatorWorkflowStatusPage` | WM instances | **Wired** | Table + status filter; instance detail timeline |
| **Schedules** | `/workflows/schedules` | `schedules-client` | schedules CRUD | **Wired** | List, cancel, run-now |
| **Analytics hub** | `/analytics` | `operator-shell-pages` → `@repo/ui` `Analytics` | observability summary | **Wired** | Live counters via `shell-adapters` |
| **Performance Dashboard** | `/analytics/performance` | `PerformanceDashboard` | `AskbAgentActivityLog` | **Wired** | Full charts UX + activity adapter |
| **Lead Metrics** | `/analytics/leads` | `LeadMetrics` | `AskbWidgetAnalyticsEvent` | **Wired** | Widget summary adapter |
| **Custom Reports** | `/analytics/reports` | `CustomReports` | observability + billing | **Wired** | Summary note from live APIs |
| **Playground** | `/playground` | `@repo/ui` `Preview` + `PlaygroundLiveChat` | `GET agents` + Gemini chat | **Wired** | Full preview shell + live chat panel |
| **Integrations hub** | `/integrations` | `integrations-hub-client` | connections CRUD + sync-states | **Wired** | Keys, profiles, scoping, sync cursor table |
| **CRM / Marketing / Ticketing / API** | `/integrations/*` | `integrations-category-client` | connections (filtered) | **Wired** | Category tables + admin panel |
| **Security Overview** | `/security` | `operator-shell-pages` → `Security` | observability + PII summary | **Wired** | Full `@repo/ui` security hub |
| **Compliance Overview** | `/compliance` | `Compliance` | PII + audit summary | **Wired** | Full `@repo/ui` compliance hub |
| **RBAC** | `/security/rbac` | `RoleBasedAccess` | `AskbUserRole` | **Wired** | Full RBAC UX; live team data on `/settings/users` |
| **Encryption / PII / Audit** | `/security/*` | `AuditLogs`, `PIIHandling`, `DataEncryption` | audit + PII APIs | **Wired** | Audit feed mapped to DataGrid rows |
| **Billing** | `/billing`, `/billing/*` | `BillingOverview`, `UsageTracking`, etc. | `TaskBilling` | **Wired** | Live cost/tokens on hub; plans CMS |
| **Support** | `/support`, `/support/*` | `Support`, `HelpCenter`, `ApiDocs`, etc. | CMS | **Wired** | CMS categories + full sub-page UX |
| **Settings hub + sub-pages** | `/settings`, `/settings/*` | wired clients | `AskbSettings`, `ApiKey`, `AskbUserRole`, `User` | **Wired** | General, users, branding, notifications, api, account; `/settings/team` → redirect `/settings/users` |

**Implementation tasks for menu IA**

| Task | Status | Outcome |
|------|--------|---------|
| **GD-1m** | **Superseded** | Sprint 1 flat nav links — replaced by full PRD submenu (**GD-1q**) |
| **GD-1q** | **Complete** | Restore PRD submenu in `ai-agent/layout.tsx` (Knowledge, Workflows, Integrations, Settings children) at **root URLs** |
| **GD-1r** | **Complete** | Move **Schedules** under Workflows; **Agent Skills** under Agent Management; remove top-level `/schedules` and `/skills` |
| **GD-1s** | **Complete** | Add `(operator)/**` re-exports for all submenu paths so root URLs resolve (no 404) |
| **GD-1t** | **Complete** | Create missing pages: `/workflows` hub, `/workflows/schedules`, `/agents/skills` |
| **GD-1u** | **Complete** | Keep wiring matrix row statuses updated each sprint (this table) | Sprint 17: matrix refresh (settings, workflows, loaders) |

**Deprecated interim routes:** top-level `/schedules` and `/skills` (Sprint 1 placeholders) → redirect to `/workflows/schedules` and `/agents/skills`.

---

## Tenancy & product identity

**Decision (2026-06-17):** Mint a **per-user** tenant at Gentic Dashboard signup/login (mirroring Askable's `askable-{userId}` pattern) but **do not** offer multiple workspaces or a tenant switcher. Same `User`, `AskbTenant`, and `AskbUserRole` tables as Askable — discrimination is explicit.

### Tenant minting (Gentic Dashboard login)

```
user signs up / logs in via apps/dashboard
  → ensure User row (shared Supabase project)
  → set User.appProduct = 'gentic-dashboard'   (new field — GD-1n)
  → tenantId = gentic-{user.id}
  → upsert AskbTenant { tenantId, ownerUserId, label }
  → upsert AskbUserRole { email, tenantId, role }   // single role row for this product
  → session carries tenantId; NO workspace switcher UI
```

### Discriminating Gentic vs Askable (same tables)

| Layer | Gentic Dashboard | Askable |
|-------|------------------|---------|
| **Login app** | `apps/dashboard` `/api/auth/login` | `apps/askable` `/api/auth/login` |
| **tenantId prefix** | `gentic-{userId}` | `askable-{userId}` (+ optional extra tenant ids) |
| **User.appProduct** (proposed) | `'gentic-dashboard'` | `'askable'` |
| **Helper** | `isGenticTenantId(t)` → `t.startsWith('gentic-')` | `isAskableTenantId(t)` → `t.startsWith('askable-')` |
| **Multi-workspace** | ❌ one tenant per user | ✅ tenant switcher + invites |

**Interim note (Sprint 0–2):** Code today uses a shared constant `GENTIC_TENANT_ID = 'gentic'` for all users. **Sprint 2b** migrates to `gentic-{userId}` and scopes admin APIs to `auth.tenantId` from session (no client override). Seed data may keep a `gentic` row for demos until migration script runs.

### Team / RBAC (later)

Team invites (Sprint 7) add **`AskbUserRole`** rows for **the inviter's `gentic-{ownerId}` tenant** — not mint a new `gentic-{inviteeId}` personal workspace for each teammate unless product explicitly requires it. Default: one org tenant per primary operator, members share it via roles (TBD in GD-1o).

---

## Sprint delivery plan

Work proceeds **one sprint at a time**. Each sprint has a clear exit criteria before starting the next. Task IDs (GD-*) map to [detailed tables](#detailed-task-tables-by-theme) below.

| Sprint | Focus | Key deliverables | Exit criteria | Status |
|--------|-------|------------------|---------------|--------|
| **0** | Auth & tenant | `AuthForm`, login API, `ensureGenticUserRole`, sign-in user upsert | User signs up/in → session + `AskbUserRole` row | **Complete** |
| **1** | Shell & root routing | PRD submenu (GD-1q/r), `(operator)` mirrors (GD-1s), redirects | Full menu at root URLs resolves | **Complete** |
| **2** | Admin API layer | `/api/gentic/admin/*` mirroring Askable admin routes | All routes auth-gated | **Complete** |
| **2b** | Tenant & product identity | `gentic-{userId}`, `User.appProduct`, API `auth.tenantId` scoping | Per-user tenant minting; product discriminator | **Complete** |
| **3** | Agents UI | Wire **`ai-agent/agents/*`**; **`/agents/skills`** page; admin API loader | Agent grid uses `Askb*` via API | **Complete** |
| **4** | Knowledge | Wire **`ai-agent/knowledge/*`**; restore Knowledge submenu + root mirrors | Ingest/collections wired incrementally; pages unchanged | **Complete** |
| **5** | Workflows & schedules | Wire **`ai-agent/workflows/*`**; add **`/workflows/schedules`** under Workflows submenu | WM APIs wired into existing sub-pages; schedules page created | **Complete** |
| **6** | Integrations & playground | Wire **`ai-agent/integrations/*`**, **`preview/`** | Connections on `Askb*`; pages unchanged | **Complete** |
| **7** | Settings & team | Wire **`ai-agent/settings/*`** to `AskbSettings`, team RBAC | Theme/model defaults + team invites on user's `gentic-{userId}` tenant | **Complete** |
| **8** | Deferred shell sections | **`ai-agent/analytics/*`**, **`security/*`**, **`billing/*`**, **`support/*`** → root + real data | No mock `piiData` / `auditData`; migrate sub-routes to root where needed | **Complete** |
| **9** | Gentic+ & cleanup | Observability, search, `WA*` migration script, prod demo-route gating | `app.gentic.in` serves operator console only | **Complete** |
| **10** | `WA*` / demo purge | Audit operator routes; remove `lib/db` from user paths; gate `/ai-agent/demo` | No operator page hits `/api/db/ops` without auth | **Complete** |
| **11** | Agent detail & skills | `/agents/[agentId]` tabs; `/agents/skills` catalog + bindings | Agent governance on `AskbAgent` | **Complete** |
| **12** | Knowledge & settings | Collection CRUD API + UI; settings branding/notifications/api/account | Remaining settings sub-pages on `Askb*` | **Complete** |
| **13** | Workflow sub-pages | Text-first builder; xyflow preview; instances monitor; api-triggers ↔ schedules | Workflow submenu wired to WM | **Complete** |
| **14** | Playground & UX | Live playground chat; `OutlinedField` audit; login E2E | Runtime preview; form standards | **Complete** |
| **15** | Gentic+ finish | Integration sync UI; query-trace panel; remove `/api/db/ops` | Matrix rows **Wired** or explicit **Deferred** | **Complete** |
| **16** | Shell section UX parity | Reuse `@repo/ui` ai-agent pages: Analytics, Security, Compliance, Support, Billing, Playground | Same layouts as ai-agent; data from tables or CMS | **Complete** |
| **17** | Demo account fixture + polish | Idempotent seed for `demo@gentic.in`; operator UX hardening (settings, workflows, loaders) | Demo login → populated console; PRD pages match ai-agent UX | **In progress** |

---

## Remaining parity audit (2026-06-18)

Sprints 0–16 delivered **shell, auth, admin APIs, and wired clients** for operator hub paths. Sprint 17 adds **demo seed data** and closes remaining **ai-agent UX parity** gaps on settings and workflow sub-pages.

### Summary counts (52 `ai-agent` routes)

| Status | Count | Meaning |
|--------|------:|---------|
| **Wired** | ~48 | Gentic `*-client.tsx` / `Operator*Page` + admin APIs + auth headers |
| **Demo (`@repo/ui`)** | ~2 | Workflow logic / escalation / api-triggers use `@repo/ui` demo data (UX parity; WM wiring deferred) |
| **Partial / CMS note** | ~2 | Hub wired; sub-page is CMS placeholder (encryption, billing plans) |
| **Dev-only** | 1 | `/ai-agent/demo` — explicit `WA*` showcase (gate in prod) |

### Wired today (operator-ready)

| Area | Routes | Data source |
|------|--------|-------------|
| Auth / shell | `/login`, layout | `AuthContext`, `gentic-{userId}`, fixed AppBar + search, sidemenu 240px + profile/logout |
| Overview | `/` | `OperatorOverviewPage` → agents + observability APIs |
| Agents list / create / templates | `/agents`, `/create`, `/templates` | `agents-api-loader`, `create-agent-api-loader`, `OperatorTemplatesPage` |
| Knowledge | `/knowledge`, `/website`, `/documents` | `*-client` + knowledge admin APIs |
| Workflows hub + schedules | `/workflows`, `/workflows/schedules` | `workflows-hub-client`, `schedules-client` |
| Workflows sub-pages | `/workflows/builder`, `/workflows/status`, `/workflows/schedules` | Builder + instances monitor on `/workflows/status`; schedules CRUD |
| Workflows ai-agent UX | `/workflows/logic`, `/escalation`, `/api-triggers` | `@repo/ui` `ConditionalLogic`, `HumanEscalation`, `ApiTriggers` |
| Integrations | `/integrations` + 4 categories | `integrations-*-client` |
| Analytics | `/analytics` + 3 sub-pages | `operator-shell-pages` → `@repo/ui` + `shell-adapters` | **Wired** (Sprint 16) |
| Security | `/security`, `/audit`, `/pii`, `/rbac` | `@repo/ui` Security suite + federated audit adapter | **Wired** (Sprint 16) |
| Compliance hub | `/compliance` | `@repo/ui` `Compliance` | **Wired** (Sprint 16) |
| Billing | `/billing`, `/usage`, `/history` | `@repo/ui` billing pages + `TaskBilling` | **Wired** (Sprint 16) |
| Settings | `/settings`, `/general`, `/users`, `/branding`, `/notifications`, `/api`, `/account` | `AskbSettings`, `AskbUserRole`, `ApiKey`, `User` |
| Support | `/support` + 4 sub-pages | `@repo/ui` Support suite + CMS | **Wired** (Sprint 16) |
| Playground | `/playground` | `@repo/ui` `Preview` + `PlaygroundLiveChat` | **Wired** (Sprint 16) |

### Still pending (match ai-agent UX + real data)

| Priority | Route(s) | Current state | Wire to |
|----------|----------|---------------|---------|
| **P1** | `/settings/users` | `SettingsTeamClient` + live team API | **Complete** — ai-agent UX (DataGrid, invite dialog, RBAC sidebar); roles: admin, manager, editor, viewer |
| **P2** | `/compliance/meetings` | CMS defer page | **Complete** (Sprint 14) |
| **P2** | `/security/encryption`, `/billing/plans` | CMS info alerts | Platform / billing product defer |
| **P1** | Analytics, Security, Compliance, Support, Billing, Playground UX | ~~Simplified `*-hub-client` layouts~~ | **Complete** (Sprint 16) — `operator-shell-pages` + `@repo/ui` adapters |
| **P2** | Playground runtime chat | ~~`Preview` UX after Sprint 16~~ | **Complete** (Sprint 14) — Gemini chat API |
| **P3** | Integration sync status | ~~`IntegrationSyncState` in DB~~ | **Complete** (Sprint 15) — `GET /integrations/sync-states` + hub panel |
| **P3** | Query trace debug | ~~`AskbKnowledgeQueryTrace`~~ | **Complete** (Sprint 15) — knowledge hub debug panel |
| **P3** | `/api/db/ops`, `lib/db/*` | Dev-only legacy; prod **410** | **Complete** (Sprint 15) — archived demo trees; deprecation headers on dev |
| **P2** | Workflow logic / escalation / api-triggers live WM data | `@repo/ui` demo arrays | Wire to WM instances / schedules when product prioritizes |
| **P2** | Demo operator account | Legacy `demo@gentic.com` / shared `gentic` tenant seed | **GD-17a** — `demo@gentic.in` / `demo-password` fixture with `gentic-{userId}` + `Askb*` rows |
| **P3** | Skeleton loaders | ~~Plain "Loading…" text~~ | **Complete** — create-agent, agents, templates, shell pages, settings API |

### Schema: what exists vs what to add

**No new tables required** for core parity — use existing shared schema:

| Capability | Existing tables / fields | New table needed? |
|------------|--------------------------|-------------------|
| Agents, team, settings | `AskbAgent`, `AskbUserRole`, `AskbSettings`, `User` | No |
| Multi-collection agents | `configuration.knowledgeCollectionId` (single) | **Optional** — `knowledgeCollectionIds[]` in JSON **or** `AskbAgentKnowledgeCollection` join (GD-5h) |
| Source bindings | `AskbAgent.knowledgeSourceIds[]` | No — UI missing on agent detail (GD-5e) |
| Skill bindings | `configuration.skillBindings: string[]` | No — catalog code-defined (Askable registry) |
| Knowledge collections | `AskbKnowledgeCollection` | No — **admin POST/PATCH/DELETE missing** (GD-6b/c) |
| Workflows / schedules | `AskableWm*`, `AskbTaskSchedule` | No |
| Integrations + sync | `IntegrationConnection`, `IntegrationSyncState` | No — sync UI on hub (GD-9d **Complete**) |
| Observability | `AskbAgentActivityLog`, `AskbWidgetAnalyticsEvent`, `AskbKnowledgeQueryTrace` | No |
| Billing / API keys | `TaskBilling`, `ApiKey` | No — settings API keys page **Wired** (`SettingsApiClient`) |
| PII / audit | `AskbIngestTransform`, federated audit APIs | No |
| Tenant PII policy | — | **Optional** `AskbPiiPolicy` or settings keys (GD-10b) |
| Legacy demo | `WAAgent`, `WA*` via `/api/db/ops` | **Deprecate** — not Gentic operator |

**Verdict:** ~**95% of PRD routes wired** by count. Remaining work is **GD-17a demo seed**, optional **WM data on workflow demo pages**, and deferred CMS-only surfaces (encryption, billing plans, compliance meetings).

### Sprint 1 — nav link rules (superseded)

Sprint 1 temporarily **flattened** Knowledge, Workflows, Settings, and added top-level Schedules / Skills to avoid 404s before `(operator)` sub-routes existed.

**Superseded by GD-1q (PRD menu):** Restore **full submenus** at root URLs; move Schedules → Workflows, Skills → Agent Management; add `(operator)` mirrors for every submenu path (**GD-1s**). See [Operator menu & wiring matrix](#operator-menu--page-wiring-matrix-prd).

### Sprint 10 — `WA*` / demo purge **(complete)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-10w** | Audit all `ai-agent/**/page.tsx` — flag `@repo/ui` demo imports vs `*-client` | **Complete** — see audit below |
| **GD-4a** | Complete audit of `lib/db/operations.ts` consumers; remove from operator paths | **Complete** |
| **GD-4d** | Remove `/api/db/ops` once no operator UI depends on it | **Partial** — returns **410** on `app.gentic.in`; route kept for local dev demo trees |
| **GD-1l** | Confirm prod middleware gates `/ai-agent/demo`, `/website-agent/*`, `/api/db/ops` | **Complete** |

**Exit:** ✅ Operator routes no longer import `@/lib/db` (WA* layer). Production host blocks demo trees and legacy `/api/db/ops`.

**Sprint 10 audit — `ai-agent/**/page.tsx` (2026-06-17):**

| Category | Routes | Notes |
|----------|--------|-------|
| **Wired (`*-client` / `Operator*Page`)** | `/`, `/agents`, `/agents/create`, `/agents/templates`, `/agents/[agentId]`, `/agents/skills`, `/knowledge/*`, `/workflows`, `/workflows/builder`, `/workflows/status`, `/workflows/schedules`, `/integrations/*`, `/settings` (hub, general, users, branding, notifications, api, account), `/analytics/*`, `/security/*`, `/billing/*`, `/support/*`, `/compliance`, `/playground` | Gentic admin APIs + auth headers |
| **Demo UX (`@repo/ui` data)** | `/workflows/logic`, `/workflows/escalation`, `/workflows/api-triggers` | Full ai-agent page layout; demo arrays until WM wiring |
| **Dev-only (`lib/db` → `/api/db/ops`)** | `/ai-agent/demo` (+ `/website-agent/demo`, `/askable/*`) | Gated on `app.gentic.in`; not operator PRD routes |

**Code changes (Sprint 10):**

- Operator Suspense fallbacks import `@/lib/ui/loading-states` instead of `@/lib/db`.
- Deleted dead WA* server components: `overview-server.tsx`, `agents-server.tsx`, `test-overview.tsx`.
- `src/lib/gentic/prod-operator-host.ts` + middleware: redirect demo routes; **410** for `/api/db/ops` on prod operator host.
- `POST/GET /api/db/ops` returns **410** on prod operator host (dev/local unchanged).

### Sprint 11 — Agent detail & skills **(complete)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-5g** | `/agents/[agentId]` governance shell with tabs | **Complete** — `OperatorAgentDetailPage` |
| **GD-5d–f** | Collections, sources, skills tabs | **Complete** |
| **GD-8e** | `/agents/skills` catalog + bindings | **Complete** — `GET /api/gentic/admin/skills` + `OperatorSkillsPage` |
| **GD-5h** | Multi-collection `knowledgeCollectionIds[]` | **Partial** — saved in `configuration`; retrieval union deferred |

**Exit:** ✅ Agent detail edits profile, collections, source bindings, and skills via gentic admin APIs. Skills catalog served from `@repo/lib` packaged registry.

### Sprint 12 — Knowledge & settings completion **(complete)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-6b/c** | `POST/PATCH/DELETE` collection admin routes + hub UI | **Complete** |
| **GD-6f** | `/knowledge/connectors` → integrations bridge | **Complete** — `OperatorKnowledgeConnectorsPage` |
| **GD-2e** | Wire branding, notifications, api, account settings | **Complete** — `AskbSettings` + `ApiKey` + `User` profile |
| **GD-5b** | Create-agent wizard persistence | **Complete** — collection ids in config; redirect to agent detail |

**Exit:** ✅ Collections CRUD on knowledge hub; all settings sub-pages save to `Askb*` / `ApiKey` / `User` / `AskbUserRole`. User Management consolidated at `/settings/users`.

### Sprint 13 — Workflow sub-pages ✅

| Task | Outcome |
|------|---------|
| **GD-7b** | **Complete** — `OperatorApiTriggersPage` embeds schedules CRUD |
| **GD-7f** | **Complete** — `OperatorWorkflowInstancesPage` on escalation + logic; GET instances APIs |
| **GD-7g** | **Complete** — `OperatorWorkflowBuilderPage` Markdown author + read-only graph |
| **GD-7c–e** | **Complete** — `CompiledWorkflowGraph` in `packages/ui`; `compiledGraphToXyflow` in `@repo/lib` |
| **GD-7a** | **Complete** — interactive `WorkflowBuilder` demo removed from `/workflows/builder` |

**Exit:** ✅ Workflow submenu wired to WM (builder, api-triggers, escalation, logic). Compile API returns `compiledGraph` for xyflow preview. Post-ship: WM upstream errors + compiler `diagnostics` surfaced in builder UI (no generic-only failures).

### Sprint 14 — Playground runtime & UX standards ✅

| Task | Outcome | Status |
|------|---------|--------|
| **GD-8g** | **Complete** — `POST /api/gentic/admin/playground/chat` + `PlaygroundLiveChat` on `OperatorPlaygroundPage` | Live Gemini text chat from agent config |
| **GD-14b** | **Complete** — `OutlinedField` on workflow builder, agent detail, skills, playground chat | Operator form standards |
| **GD-1i / GD-14e** | **Complete** — `apps/dashboard/e2e/login.spec.ts` + `playwright.config.ts` | Auth form ids + invalid login error |
| **GD-10f** | **Complete** — `OperatorComplianceMeetingsPage` CMS defer (replaces `@repo/ui` demo) | `/compliance/meetings` |
| **GD-16g** | **Complete** (Sprint 16) | Full `@repo/ui` `Preview` layout + live chat panel |

**Exit:** ✅ Playground exercises a real agent text session when Gemini is configured. Voice/widget embed optional via `NEXT_PUBLIC_ASKABLE_PLAYGROUND_URL`.

### Sprint 15 — Gentic+ & cleanup **(complete)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-9d** | Integration sync status UI (`IntegrationSyncState`) | **Complete** — `GET /api/gentic/admin/integrations/sync-states` + `IntegrationSyncStatesPanel` |
| **GD-6g** | Query trace debug panel on knowledge hub | **Complete** — `KnowledgeQueryTracesPanel` + existing query-traces API |
| **GD-4b/c** | Complete `WA*` migration; archive demo route trees | **Complete** — migration script; archived banners on `/website-agent`, `/askable`; prod redirect via middleware |
| **GD-4d** | Legacy `/api/db/ops` | **Complete** — prod **410**; dev-only with `Deprecation` headers |
| **GD-1u** | Wiring matrix all rows **Wired** or **Deferred (CMS/Sprint 16)** | **Complete** |

**Exit:** ✅ Production operator paths use `Askb*` admin APIs only; demo trees archived; no mock security/compliance on operator routes.

### Sprint 16 — Shell section UX parity **(complete)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-16a** | `OperatorAnalyticsPage` → `@repo/ui` `Analytics` | **Complete** |
| **GD-16b** | Performance / Leads / Reports sub-pages | **Complete** |
| **GD-16c** | Security hub + audit / PII / encryption / RBAC | **Complete** |
| **GD-16d** | Compliance hub | **Complete** |
| **GD-16e** | Support hub + sub-pages | **Complete** |
| **GD-16f** | Billing hub + usage / history / plans | **Complete** |
| **GD-16g** | Playground → `Preview` + live Gemini chat panel | **Complete** |
| **GD-16h** | Optional props on `@repo/ui` pages; removed `*-hub-client` files | **Complete** |
| **GD-16i** | `mergeAnalyticsData` — safe partial override merge for analytics pages | **Complete** |

**Exit:** ✅ Analytics, Security, Compliance, Support, Billing, and Playground render `@repo/ui` layouts with live tenant data or CMS copy.

### Sprint 17 — Demo account fixture + operator polish **(current)**

| Task | Outcome | Status |
|------|---------|--------|
| **GD-17a** | Idempotent Prisma seed fixture: `demo@gentic.in` / `demo-password` | **Not started** |
| **GD-17b** | User Management ai-agent UX + live team API on `/settings/users` | **Complete** — `SettingsTeamClient`; RBAC roles admin/manager/editor/viewer; `/settings/team` redirects |
| **GD-17c** | Settings branding / notifications / API keys card UX | **Complete** — matches general settings pattern; border radius + custom CSS on branding |
| **GD-17d** | Workflow sub-pages reuse `@repo/ui`; add `/workflows/status` | **Complete** — `ConditionalLogic`, `HumanEscalation`, `ApiTriggers`; instances table on status |
| **GD-17e** | Skeleton loaders (create-agent, agents, templates, shell) | **Complete** — `CreateAgentSkeleton`, `AgentsGridSkeleton`, `TemplatesSkeleton`, `AIAgentDashboardSkeleton` |
| **GD-17f** | CMS agent templates (Receptionist, HR, Lead Qual, Real Estate, Meeting Scheduler, Site Visit) | **Complete** — `genticAgentCreateTemplates` + `?templateId=` on create |
| **GD-17g** | Prisma `prismaUncachedArgs` fix when Redis extension disabled | **Complete** — unblocks knowledge collections on create-agent |
| **GD-17h** | Hydration fixes (`<p>` nesting) on HelpCenter, ApiDocs, User Management grid | **Complete** |

**Exit:** Sign in as demo user → populated console (**GD-17a**). All PRD routes match ai-agent UX or live APIs.

---

### Sprint 2b — tenant & product identity (complete)

| Task | Outcome |
|------|---------|
| **GD-1n** | Add `User.appProduct` (`'gentic-dashboard'` \| `'askable'`) — set only at first provisioning via respective login route |
| **GD-1o** | Replace `GENTIC_TENANT_ID = 'gentic'` with `genticTenantIdForUser(userId)` → `gentic-{userId}` |
| **GD-1p** | Update `ensureGenticUserRole` / login + session routes to mint per-user tenant + `AskbTenant` row |
| **GD-3h** | Refactor `/api/gentic/admin/*` to scope all queries to `auth.tenantId` (remove hardcoded `'gentic'`) |
| **GD-3i** | Add `lib/gentic/tenant-registry.ts` — `isGenticTenantId`, `assertGenticProductUser` (block askable-only users on dashboard APIs) |
| **GD-3j** | Migration / seed: map legacy `gentic` shared tenant demo data → first operator's `gentic-{userId}` or keep seed row documented |

**Exit:** Same email can exist in both products; dashboard session always resolves to **`gentic-{userId}`**; askable session to **`askable-{userId}`**; no cross-product tenant leakage.

### Sprint 2 — admin API checklist (complete)

| Route | Status |
|-------|--------|
| `GET /api/gentic/admin/agents` | **Complete** |
| `GET/PATCH /api/gentic/admin/agents/[agentId]` | **Complete** |
| `GET /api/gentic/admin/agents/suggest-id` | **Complete** |
| `GET /api/gentic/admin/knowledge/collections` | **Complete** |
| `GET /api/gentic/admin/knowledge/jobs` | **Complete** |
| `POST /api/gentic/admin/knowledge/crawl` | **Complete** |
| `POST /api/gentic/admin/knowledge/uploads` | **Complete** |
| `POST /api/gentic/admin/knowledge/reingest` | **Complete** |
| `GET /api/gentic/admin/knowledge/status` | **Complete** |
| `GET/POST /api/gentic/admin/workflows` | **Complete** |
| `POST /api/gentic/admin/workflows/instances` | **Complete** |
| `GET/POST /api/gentic/admin/schedules` | **Complete** |
| `PATCH /api/gentic/admin/schedules/[scheduleId]` | **Complete** |
| `POST /api/gentic/admin/schedules/[scheduleId]/run-now` | **Complete** |
| `GET/POST /api/gentic/admin/integrations/connections` | **Complete** |
| `GET/PATCH/DELETE /api/gentic/admin/integrations/connections/[connectionId]` | **Complete** |
| `POST /api/gentic/admin/integrations/connections/[connectionId]/rotate-key` | **Complete** |
| `GET/PATCH /api/gentic/admin/integrations/profiles/[connectionId]` | **Complete** |
| `GET /api/gentic/admin/integrations/scoping/[vendor]` | **Complete** |

**Auth pattern (all routes):** `requireGenticAdminSession` → `isGenticAuthFailure`; routes scope to **`auth.tenantId`** (Sprint 2b — today some routes still use interim `GENTIC_TENANT_ID = 'gentic'`).

---

## Delivery sequence (summary)

1. **Foundation** — auth, **`(operator)` route group** at root, CMS nav, `ai-agent/layout.tsx` shell; legacy redirects.
2. **Tenant & product identity** — `gentic-{userId}` minting, `User.appProduct`, refactor admin APIs (**Sprint 2b**).
3. **Shared admin layer** — `/api/gentic/admin/*`; deprecate `WA*` / `src/lib/db/operations.ts`.
4. **Agents** — wire **`ai-agent/agents/*`** to `AskbAgent` admin APIs.
5. **Knowledge** — wire **`ai-agent/knowledge/*`** + collection CRUD.
6. **Workflows & schedules** — wire **`ai-agent/workflows/*`**; add **`/workflows/schedules`** under Workflows menu.
7. **Integrations & playground** — wire **`ai-agent/integrations/*`**, **`preview/`**; add **`/agents/skills`** under Agent menu.
8. **Settings** — wire **`ai-agent/settings/*`** to `AskbSettings` / team RBAC.
9. **Gentic superset** — analytics, query traces, search, federated audit; wire **`ai-agent/security/*`** to real tables.
10. **Cleanup** — remove demo route trees from prod host; `WA*` migration.

---

## Master work table

Rows are in **recommended build order**. **Depends on** lists immediate predecessors.

| # | Work stream | Primary deliverables | Depends on | Reuse / anchors |
|---|-------------|----------------------|------------|-----------------|
| 1 | **App foundation** | **`(operator)` root routes**, CMS nav, `AuthForm`, `ai-agent/layout.tsx` shell, legacy redirects | — | `(operator)/layout.tsx`, `gentic-dashboard.ts`, **`ai-agent/*`** |
| 2 | **Tenant & product identity** | `gentic-{userId}` minting, `User.appProduct`, session + API scoping | 1 | `lib/gentic/tenant.ts`, Askable `tenant-registry` pattern |
| 3 | **Production AppBar & form UX** | Search bar, user menu, logout; **fix label/control overlays**; theme in Settings; shared `OutlinedField` helper | 1 | `ai-agent/layout.tsx`, `AIAgentDashboard.tsx` |
| 4 | **Admin API layer** | `/api/gentic/admin/*` mirroring Askable admin routes; session-scoped `tenantId` | 2 | `apps/askable/src/app/api/askable/admin/*` (API only) |
| 5 | **Deprecate `WA*` path** | Stop new reads/writes via `src/lib/db/operations.ts`; migration script `WA*` → `Askb*` | 4 | `packages/database/prisma/schema.prisma` |
| 6 | **Agents** | Wire **`ai-agent/agents/*`**, **`create-agent/`**; collections + source + skills on agent detail | 4, 7 | **`ai-agent/`** pages + gentic admin APIs |
| 7 | **Knowledge collections** | Wire **`ai-agent/knowledge/*`**; collection CRUD + ingest ops | 4, 6 | **`ai-agent/knowledge/`**, P1X-3 API contracts |
| 8 | **Workflows (text + graph)** | Extend **`ai-agent/workflows/`** — Markdown author, compile, validate, register, run; xyflow read-only viewer | 4 | **`ai-agent/workflows/`**, `@repo/lib/gentic/wm` |
| 9 | **Schedules** | **`/workflows/schedules`** under Workflows submenu + `AskbTaskSchedule` admin | 4, 8 | ai-agent shell patterns, P1X-1 APIs |
| 10 | **Integrations & skills** | Wire **`ai-agent/integrations/*`**; **`/agents/skills`** | 4 | **`ai-agent/integrations/`** |
| 11 | **Playground & settings** | **`ai-agent/preview/`**, **`ai-agent/settings/*`** | 1, 6 | **`ai-agent/settings/`** |
| 12 | **Schema extensions** | `knowledgeCollectionIds[]` on agents; optional `AskbAgentKnowledgeCollection` join | 6, 7 | `AskbAgent.configuration` |
| 13 | **Observability (Gentic+)** | Query traces, activity logs, widget analytics, federated audit, global search | 6–11 | `AskbKnowledgeQueryTrace`, `AskbWidgetAnalyticsEvent` |
| 14 | **Security & compliance UI** | Wire **`ai-agent/security/*`** to `Askb*`; replace mock `piiData` / `auditData` | 4, 13 | Existing ai-agent security pages |
| 15 | **Forms & UX standards** | `AuthForm`, `OutlinedField`, id conventions; audit operator forms; Playwright tests | 1, 3 | `packages/ui`, **`ai-agent/*`** forms |

---

## Cross-stream dependency diagram

```mermaid
flowchart TB
  subgraph foundation [Foundation]
    AUTH[Auth gentic-userId tenant]
    SHELL["(operator) root routes + ai-agent shell"]
    APPBAR[Prod AppBar]
  end
  subgraph apis [API layer]
    GA[/api/gentic/admin/*]
  end
  subgraph surfaces [Operator surfaces]
    AG[Agents]
    KC[Knowledge collections]
    WF[Workflows text + xyflow]
    SCH[Schedules]
    INT[Integrations + skills]
    SET[Settings + playground]
  end
  subgraph data [Shared data]
    ASKB[Askb* tables]
    WM[AskableWm* + Workflow Manager]
    KS[knowledge-source service]
  end
  AUTH --> SHELL
  SHELL --> APPBAR
  AUTH --> GA
  GA --> ASKB
  GA --> WM
  GA --> KS
  GA --> AG
  GA --> KC
  GA --> WF
  GA --> SCH
  GA --> INT
  SHELL --> SET
  AG --> KC
  WF --> SCH
```

---

## Current state vs target

| Area | Askable (`apps/askable`) | Dashboard today (`apps/dashboard`) | Target |
|------|--------------------------|----------------------------------|--------|
| Data model | `Askb*`, `AskableWm*`, `Integration*` | Legacy `WA*` via `src/lib/db/operations.ts` | `Askb*` only; `WA*` deprecated |
| Auth / login | `askable-{userId}` + tenant switching | **`AuthForm`** + interim `tenantId = gentic` | **`gentic-{userId}`** + `User.appProduct` (Sprint 2b) |
| Operator UI | Askable P1X operator surfaces | **`(operator)/*`** re-exports **`ai-agent/*`** | Repurpose **ai-agent UX**; wire to `Askb*` admin APIs |
| Workflows | Text-first compile → register → run | None | Same + xyflow read-only graph |
| xyflow | None | `@xyflow/react` in `packages/ui` (legacy interactive editor) | New **read-only** `CompiledWorkflowGraph` |

**Recommendation:** Operator console at **root URLs** via `(operator)` route group; wire to **`Askb*`** stack; keep demo dashboards as siblings until prod gating.

---

## Detailed task tables by theme

### GD-1. App foundation and auth

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-1a** | **Complete** | `gentic-dashboard.ts` — root nav paths (`/agents`, …), copy | CMS drives `OperatorShell` menu |
| **GD-1b** | **Superseded** | ~~`/gentic/*`~~ | Replaced by **`(operator)`** route group |
| **GD-1c** | **Complete** | Login/signup mints `AskbUserRole` for `gentic-{userId}` | auth routes + `lib/gentic/tenant.ts` |
| **GD-1d** | **Complete** | `AskbTenant` row per `gentic-{userId}` | `ensureGenticWorkspace()` |
| **GD-1e** | **Complete** | No workspace switcher | `showWorkspaceSwitcher={false}` on `OperatorShell` |
| **GD-1f** | **Complete** | `AuthContext` + Supabase session | Returns `gentic-{userId}` |
| **GD-1g** | **Complete** | Shared `AuthForm` in `@repo/ui` | |
| **GD-1h** | **Complete** | `/login` → `AuthForm`; post-login **`/`** | |
| **GD-1i** | **Complete** | Login E2E / a11y tests | Playwright — `apps/dashboard/e2e/login.spec.ts` |
| **GD-1j** | **Complete** | **`(operator)` shell** uses **`ai-agent/layout.tsx`** + `OperatorAuthGate` | Root URLs |
| **GD-1k** | **Complete** | Legacy redirects | `next.config.mjs`, `middleware.ts` |
| **GD-1l** | **Complete** | Prod host gating for demo routes + legacy DB API on `app.gentic.in` | Middleware redirects demo trees; **410** `/api/db/ops` |
| **GD-1m** | **Superseded** | Sprint 1 flat nav (interim 404 fix) | Replaced by **GD-1q** full PRD submenu |
| **GD-1n** | **Complete** | `User.appProduct` — `'gentic-dashboard'` \| `'askable'` | Migration `20260617120000_add_user_app_product` |
| **GD-1o** | **Complete** | `genticTenantIdForUser(userId)` → `gentic-{userId}` | `lib/gentic/constants.ts` |
| **GD-1p** | **Complete** | Dashboard login sets `appProduct` on user create | `assertGenticDashboardUser` on admin APIs |
| **GD-1q** | **Complete** | Restore full PRD submenu in `ai-agent/layout.tsx` at root URLs | Knowledge, Workflows (+ Schedules), Integrations, Settings children |
| **GD-1r** | **Complete** | Schedules → Workflows submenu; Agent Skills → Agent Management submenu | Remove top-level `/schedules`, `/skills` |
| **GD-1s** | **Complete** | `(operator)/**` re-exports for all submenu paths | No 404 on `/knowledge/website`, `/settings/general`, etc. |
| **GD-1t** | **Complete** | Create `/workflows` hub, `/workflows/schedules`, `/agents/skills` pages | Missing routes from matrix |
| **GD-1u** | **Complete** | Maintain page wiring matrix (this doc) each sprint | Updated Sprint 17 (2026-06-18) |

### GD-2. Production AppBar, settings, and overlay fixes

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-2a** | **Complete** | Prod AppBar on `OperatorShell` | `DashboardLayout` `appBarVariant="production"` |
| **GD-2b** | **Complete** | No debug theme controls in operator shell | `debug={false}` |
| **GD-2c** | **Complete** | Global search bar (Phase 1) | `GET /api/gentic/admin/search` + AppBar `OperatorGlobalSearch` |
| **GD-2d** | **Complete** | **`ai-agent/settings/general`** — Appearance: theme, light/dark, density | `AskbSettings` via `/api/gentic/admin/settings`; moved from AppBar |
| **GD-2e** | **Complete** | Settings — branding, notifications, API keys, account, users | `AskbSettings` + `ApiKey` + `GET/PATCH /account` + `SettingsTeamClient` on `/settings/users` |
| **GD-2f** | **Complete** | **Fix `ThemeSelector` mobile overlay** | xs uses icon + menu instead of invisible `Select` |
| **GD-2g** | **Not started** | Debug toolbar responsive layout | Wrap debug AppBar controls; prevent Select/Slider overlap on narrow viewports |
| **GD-2h** | **Complete** | SideMenu width + profile footer | 240px drawer; profile/logout like Askable |

**`DashboardLayout` API additions (proposed):**

```typescript
type DashboardLayoutProps = {
  debug?: boolean;
  appBarVariant?: 'minimal' | 'production';
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  showUserMenu?: boolean;
};
```

---

## Login, forms, and UX standards

Gentic Dashboard must follow **industry-standard auth and form patterns** (WCAG 2.x aligned, password-manager friendly, testable). Implement once in `@repo/ui`, reuse across Gentic (and backport to Askable login where practical).

### Form field standards (all Gentic surfaces)

| Requirement | Rationale | Implementation |
|-------------|-----------|----------------|
| Stable **`id`** and **`name`** on every control | Autofill, E2E, `label[for]` | Prefix: `gentic-{surface}-{field}` (e.g. `gentic-login-email`) |
| **`autoComplete`** tokens | Password managers, browser autofill | `email`, `current-password`, `new-password`, `name` |
| **`variant="outlined"`** + label notch fix | Prevents label/border **overlap** on outlined fields | Shared `outlinedFieldSx` / `OutlinedField` wrapper |
| **`InputLabelProps={{ shrink: true }}`** when value may be empty on focus | Avoids floating label collision with placeholder | Login + dense dashboard forms |
| **`noValidate`** on form + server/inline errors | Custom error copy; avoid native browser bubbles fighting MUI | `role="alert"` on `Alert` for errors |
| Toggle actions use **`type="button"`** | Prevents accidental form submit | Sign-in / sign-up mode toggle link |
| Submit button **`type="submit"`** + loading state | Clear primary action; disable fields while loading | `aria-busy` on form when loading |
| Trim email / normalize input before API | Fewer false auth failures | `email.trim()` on submit |
| CMS-driven labels and headings | No hardcoded product copy in components | `gentic-dashboard.ts` → `authPage` section |
| Prefer **`getByRole` / `getByLabelText`** in tests | Resilient vs implementation detail | Playwright; ids as secondary selectors |

### Shared components (target)

| Component | Location | Responsibility |
|-----------|----------|----------------|
| `AuthForm` | `packages/ui/src/components/auth/AuthForm.tsx` | Sign-in / sign-up; all ids, autocomplete, error region |
| `OutlinedField` | `packages/ui/src/components/forms/OutlinedField.tsx` | MUI `TextField` with `outlinedFieldSx`, shrink, optional `data-testid` |
| `authPage` CMS slice | `apps/dashboard/src/cms/gentic-dashboard.ts` | Headlines, steps, button labels, error fallbacks |

**Reference implementation:** `apps/askable/src/app/login/page.tsx` (already has ids, autocomplete, `outlinedFieldSx`). **Gap:** `apps/dashboard/src/app/login/page.tsx` is an older copy without these fixes.

### Identified UX issues (audit — fix in P0)

| Issue | Location | Symptom | Fix (task) |
|-------|----------|---------|------------|
| Missing `id` / `name` / `autoComplete` on login fields | `apps/dashboard/src/app/login/page.tsx` | Password managers fail; E2E brittle | **GD-1g**, **GD-1h** |
| Outlined label overlaps border | Dashboard login (default MUI outlined) | Label text clips or sits on border | Use `outlinedFieldSx` + `shrink` (**GD-14a**) |
| Mode toggle `Link` without `type="button"` | Dashboard login | Can trigger submit in some browsers | `type="button"` (**GD-1g**) |
| Wrong product copy ("Welcome to Askable") | Dashboard login | Confusing for Gentic operators | CMS `authPage` (**GD-1h**) |
| Post-login redirect | Dashboard login | **`/`** ✅ |
| **`ThemeSelector` invisible select on mobile** | `DashboardLayout.tsx` L131–137; `AIAgentDashboard.tsx`; `WebsiteAgentDashboard.tsx`; `Dashboard.tsx` | `opacity: 0` + `position: absolute` on select — invisible text, confusing tap target | **GD-2f** — use icon-only `IconButton` + menu on xs, or visible compact label |
| Debug AppBar control crowding | `DashboardLayout` `debug={true}` | Selects, color inputs, slider overlap on narrow widths | **GD-2g** — responsive wrap / overflow menu |
| Operator stub forms without ids | `apps/dashboard/src/app/askable/settings/page.tsx`, `askable/agent/create/page.tsx`, `ai-agent/create-agent/*` | Same overlap/autofill issues when ported | **GD-14b** — apply `OutlinedField` when wiring Gentic pages |
| Main content `pt: 5` vs fixed AppBar | `DashboardLayout` main `Stack` | Possible double spacing or content feeling cramped under AppBar | **GD-2h** — align padding to `--template-frame-height` token |

### GD-14. Forms and UX standards (implementation)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-14a** | **Complete** | `OutlinedField` + `outlinedFieldSx` export from `@repo/ui` | `packages/ui/src/components/forms/OutlinedField.tsx` |
| **GD-14b** | **Complete** | Audit Gentic operator forms; add ids + `OutlinedField` | Workflow builder, agent detail, skills, playground chat |
| **GD-14c** | **Complete** | `AuthForm` + Gentic login page | **GD-1g**, **GD-1h** |
| **GD-14d** | **Complete** | Fix `ThemeSelector` xs overlay in `DashboardLayout` | **GD-2f**; `AIAgentDashboard` / others remain |
| **GD-14e** | **Complete** | Playwright login regression | `apps/dashboard/e2e/login.spec.ts` |
| **GD-14f** | **Partial** | Document id convention in CMS | `genticFormIds` + auth ids; extend per sprint |

### Login field id convention (Gentic)

```typescript
// apps/dashboard/src/cms/gentic-dashboard.ts (proposed)
export const genticAuthFormIds = {
  form: 'gentic-auth-form',
  name: 'gentic-signup-name',
  email: 'gentic-login-email',
  password: 'gentic-login-password',
  submit: 'gentic-auth-submit',
  error: 'gentic-auth-error',
  toggleMode: 'gentic-auth-toggle-mode',
} as const;
```

---

### GD-3. Admin API layer

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-3a** | **Complete** | Gentic admin session helper | `lib/gentic/admin-session.ts`, `lib/gentic/admin/route-auth.ts` |
| **GD-3b** | **Complete** | `GET /api/gentic/admin/agents` | Interim shared tenant — **GD-3h** scopes to session |
| **GD-3c** | **Complete** | `/api/gentic/admin/knowledge/*` | collections, crawl, jobs, status, uploads, reingest |
| **GD-3d** | **Complete** | `/api/gentic/admin/workflows/*` + instances | compile, register, list, run |
| **GD-3e** | **Complete** | `/api/gentic/admin/schedules/*` | CRUD + run-now |
| **GD-3f** | **Complete** | `/api/gentic/admin/integrations/*` | connections, profiles, scoping |
| **GD-3g** | **Complete** | Session resolves to `gentic-{userId}`; no client override | `auth.tenantId` on all admin routes |
| **GD-3h** | **Complete** | Refactor admin routes from hardcoded `'gentic'` to `auth.tenantId` | Sprint 2b |
| **GD-3i** | **Complete** | `isGenticTenantId` + `assertGenticDashboardUser` | `lib/gentic/tenant-registry.ts` |
| **GD-3j** | **Complete** | Legacy shared `gentic` tenant migration script | `scripts/migrate-legacy-gentic-tenant.ts` (dry-run + `--apply`); superseded for new envs by **GD-17a** demo fixture |

**Alternative (not recommended):** proxy to Askable admin APIs with service token — creates deployment coupling.

### GD-4. Deprecate `WA*` and migrate data

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-4a** | **Complete** | Audit pages using `src/lib/db/operations.ts` | Operator paths decoupled; `lib/db` demo-only |
| **GD-4b** | **Complete** | Migration script: legacy `gentic` → `gentic-{userId}` | `scripts/migrate-legacy-gentic-tenant.ts` (dry-run + `--apply`) |
| **GD-4c** | **Complete** | Archive placeholder route trees | `ArchivedDemoRouteBanner` on `/website-agent`, `/askable`; prod redirect via middleware |
| **GD-4d** | **Complete** | Legacy `/api/db/ops` | Prod **410**; dev-only with deprecation headers (Sprint 15) |

### GD-5. Agents — collections, source bindings, and skills

Agents require **three distinct binding layers**. All three must be manageable from Gentic (ideally on one **Agent detail** screen with tabs).

| Layer | Storage today | ai-agent UX today | Gentic requirement |
|-------|---------------|-------------------|-------------------|
| **Knowledge collections** | `configuration.knowledgeCollectionId` (single) | ai-agent knowledge sub-pages | **Multi-collection** (`knowledgeCollectionIds[]`) + picker on create **and** edit |
| **Knowledge source bindings** | `AskbAgent.knowledgeSourceIds[]` → `AskbSourceBinding.id` | ai-agent knowledge/website, documents | Explicit bind/unbind within selected collections |
| **Skill bindings** | `configuration.skillBindings: string[]` (JSON) | No dedicated page today | **`/agents/skills`** + bind/unbind on agent detail |

**Note:** The design doc’s `AgentSkillBinding` table ([B1-Task-B-Gentic-Admin-Page-Design.md](../../askable/docs/architecture-voice-led-agents/design-docs/B1-Task-B-Gentic-Admin-Page-Design.md)) was **never implemented** — skills persist in `configuration` JSON only.

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-5a** | **Complete** | `/agents` — agent grid | **`agents-api-loader`** → gentic admin API |
| **GD-5b** | **Complete** | `/agents/create` — wizard | Collection ids in configuration; redirect to agent detail |
| **GD-5c** | **Complete** | Agent edit on detail page | **`OperatorAgentDetailPage`** — profile PATCH |
| **GD-5d** | **Complete** | Agent detail — Collections tab | `knowledgeCollectionIds[]` + legacy `knowledgeCollectionId` |
| **GD-5e** | **Complete** | Agent detail — Source bindings tab | PATCH `knowledgeSourceIds[]` |
| **GD-5f** | **Complete** | Agent detail — Skills tab | `configuration.skillBindings` |
| **GD-5g** | **Complete** | `/agents/[agentId]` — unified governance | Tabs: Profile \| Collections \| Sources \| Skills \| Activity |
| **GD-5h** | **Partial** | Multi-collection schema + retrieval | JSON `knowledgeCollectionIds[]` saved; `fetch-agent-knowledge` union TBD |

**Askable baseline:** P1X-2 **COMPLETE** — wizard, taxonomy, `usageExplanation` panels, config versioning. **Gap:** post-create knowledge/source binding editor; skills not co-located with agent knowledge config.

### GD-6. Knowledge (collections-first)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-6a** | **Complete** (Askable) | List collections + bindings | `GET /api/askable/admin/knowledge/collections` |
| **GD-6b** | **Complete** | `POST /api/gentic/admin/knowledge/collections` — create collection | `AskbKnowledgeCollection` |
| **GD-6c** | **Complete** | `PATCH` / `DELETE` (soft-archive) collection | `status: archived` |
| **GD-6d** | **Complete** | Collection picker at top of Knowledge page | `collection-picker.tsx` on hub, website, documents |
| **GD-6e** | **Complete** | Crawl, upload, job grid, reingest in ai-agent knowledge UX | `use-knowledge-ops` + wired clients under `ai-agent/knowledge/` |
| **GD-6f** | **Complete** | `/knowledge` | Wired clients; `(operator)/knowledge/*` re-export paths fixed |
| **GD-6g** | **Complete** | Query trace debug panel (Gentic+) | `KnowledgeQueryTracesPanel` on `/knowledge` |

**Gentic UX difference:** websites are **sources bound to a collection**, not new tenants. "Add website" creates a `AskbSourceBinding` under the selected collection.

### GD-7. Workflows — text-first + xyflow preview

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-7a** | **Complete** | Markdown author → compile → validate → register → run | `OperatorWorkflowBuilderPage`; interactive demo removed |
| **GD-7b** | **Complete** | `/workflows` + api-triggers | Hub + `OperatorApiTriggersPage` schedules CRUD |
| **GD-7g** | **Complete** | Rebuild `/workflows/builder` as **text-first** + view-only xyflow graph | Split-view: Markdown editor → compile → graph |
| **GD-7c** | **Complete** | `CompiledWorkflowGraph` in `packages/ui` — read-only xyflow from `compiledGraphJson` | `packages/ui/src/components/workflow/CompiledWorkflowGraph.tsx` |
| **GD-7d** | **Complete** | Map `compiledGraphJson.steps[]` to nodes/edges | `compiledGraphToXyflow` in `@repo/lib/gentic/wm` |
| **GD-7e** | **Complete** | Split-view layout: Markdown editor \| graph \| step detail panel | Graph updates after successful compile |
| **GD-7f** | **Complete** | Instance monitor + transition timeline | `GET /api/gentic/admin/workflows/instances`; escalation + logic pages |

**Post-Sprint 13:** compile proxy forwards WM `error` / HTTP status; builder shows compiler `diagnostics` on failure (requires `WORKFLOW_MANAGER_BASE_URL`, matching `WORKFLOW_MANAGER_API_TOKEN`, and Gemini key on WM).

**Compile pipeline (unchanged):**

```
Markdown source
  → WM POST /api/v1/definitions/compile
  → compiledGraphJson (steps[], policySnapshot, I/O schemas)
  → validateWorkflowDependencies(graph, depCtx)
  → register → AskableWmDefinition (tenantId = gentic-{userId})
  → run → AskableWmInstance
```

**Step schema reference:** `@repo/lib/gentic/wm/compile-workflow-llm.ts` — `compiledStepSchema` (`stepId`, `order`, `kind`, `agentId`, `task`, `knowledgeScope`, `human_approval` timeout fields).

### GD-8. Schedules, integrations, playground

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-8a** | **Complete** | Schedules CRUD + WM deep-links | **`/workflows/schedules`** under Workflows submenu (**GD-1r**) |
| **GD-8b** | **Complete** | Workflows submenu includes Schedules | Redirect `/schedules` → `/workflows/schedules` |
| **GD-8c** | **Complete** | Integrations connections UI | `integrations-hub-client` + category clients on gentic admin APIs |
| **GD-8d** | **Complete** | `/integrations` | Wired hub + CRM/marketing/ticketing/api sub-pages |
| **GD-8e** | **Complete** | Skills catalog | **`/agents/skills`** — `GET /api/gentic/admin/skills` + bindings via `PATCH agents` |
| **GD-8f** | **Complete** | Redirect legacy `/skills` | → `/agents/skills` |
| **GD-8g** | **Complete** | `/playground` | `OperatorPlaygroundPage` + `POST /api/gentic/admin/playground/chat` (Gemini); optional Askable voice link |

### GD-9. Observability and Gentic-only enhancements

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-9a** | **Complete** | Activity log viewer | `/api/gentic/admin/activity` + performance page |
| **GD-9b** | **Complete** | Widget analytics dashboard | `/api/gentic/admin/analytics/widgets` + leads page |
| **GD-9c** | **Complete** | Integration audit log viewer | `/api/gentic/admin/integrations/audit` |
| **GD-9d** | **Complete** | Integration sync status | `GET /integrations/sync-states` + hub panel |
| **GD-9e** | **Complete** | Global search server endpoint | `GET /api/gentic/admin/search?q=` |
| **GD-9f** | **Not started** | System workflow management (`tenantId = genticPlatform`) | Platform-owned `AskableWmDefinition` rows |
| **GD-9g** | **Partial** | Federated audit API + UI | `/api/gentic/admin/audit` merges activity, integration, scheduler |

### GD-16. Shell section UX parity (reuse ai-agent `@repo/ui` pages)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-16a** | **Complete** | Analytics hub → `@repo/ui` `Analytics` | `operator-shell-pages` + `shell-adapters` |
| **GD-16b** | **Complete** | Performance / Leads / Reports sub-pages | `PerformanceDashboard`, `LeadMetrics`, `CustomReports` |
| **GD-16c** | **Complete** | Security hub + audit / PII / encryption / RBAC | `Security`, `AuditLogs`, `PIIHandling`, `DataEncryption`, `RoleBasedAccess` |
| **GD-16d** | **Complete** | Compliance hub + meetings | `Compliance`; meetings CMS-defer (Sprint 14) |
| **GD-16e** | **Complete** | Support hub + sub-pages | `Support`, `HelpCenter`, `ApiDocs`, `ContactSupport`, `TrainingResources` |
| **GD-16f** | **Complete** | Billing hub + usage / history / plans | `BillingOverview`, `UsageTracking`, `PaymentHistory`, `SubscriptionPlans` |
| **GD-16g** | **Complete** | Playground → `Preview` + live chat | `PlaygroundLiveChat` in `previewPanel` slot |
| **GD-16h** | **Complete** | Optional props on `@repo/ui` pages; deleted `*-hub-client` | `lib/gentic/adapters/shell-adapters.ts` |
| **GD-16i** | **Complete** | `mergeAnalyticsData` partial override merge | Prevents undefined array clobber on Performance dashboard |

### GD-17. Demo account fixture (operator seed data)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-17a** | **Not started** | Idempotent seed fixture for dashboard demo login | `demo@gentic.in` / `demo-password`; details finalized during implementation |

**Goal:** Provide a **repeatable, idempotent** seed (invoked from `packages/database/prisma/seed.ts` or `seed-data/gentic-dashboard-demo.ts`) so engineers and staging can log into a **fully populated** Gentic operator console without manual setup or `@repo/ui` `demo-data/*` fallbacks.

**Account (frozen credentials):**

| Field | Value |
|-------|--------|
| Email | `demo@gentic.in` |
| Password | `demo-password` |
| `User.appProduct` | `gentic-dashboard` |
| `tenantId` | `gentic-{userId}` (minted for demo user — **not** legacy shared `gentic`) |
| `AskbUserRole` | Owner/admin on demo tenant |

**Tables to populate (representative rows — exact counts and shapes TBD during implementation):**

| Surface | Tables / records |
|---------|------------------|
| Agents | `AskbAgent` (2–4 sample agents with `configuration.skillBindings`, collection refs) |
| Knowledge | `AskbKnowledgeCollection`, `AskbSourceBinding`, optional ingest job rows |
| Workflows | `AskableWmDefinition` (+ optional `AskableWmInstance` for monitor UI) |
| Schedules | `AskbTaskSchedule` |
| Integrations | `IntegrationConnection` (1–2 vendors) |
| Team / RBAC | `AskbUserRole` (+ optional secondary member) |
| Settings | `AskbSettings` (theme, density, defaults) |
| Observability | `AskbAgentActivityLog`, `AskbWidgetAnalyticsEvent` (7d/30d samples) |
| Billing | `TaskBilling` usage rows |
| Security / PII | `AskbIngestTransform` redaction samples (optional) |

**Implementation notes:**

- Follow [prisma-migrations skill](../../../.cursor/skills/prisma-migrations/SKILL.md) — extend `packages/database/prisma/seed-data/*`; keep **idempotent** (`upsert` by stable ids).
- Hash password via same path as dashboard login (`User` + auth provider used by `AuthForm`).
- Do **not** rely on legacy `GENTIC_TENANT_ID = 'gentic'` or `demo@gentic.com` seed user — supersede with this fixture (**GD-3j** migration script remains for existing shared-tenant rows).
- Document run instructions in seed header comment: `npx prisma db seed` (or dedicated `npm run seed:gentic-demo` if added).
- **Product owner supplies** final agent names, collection topics, workflow markdown samples, and billing amounts during implementation — this task tracks the fixture shell only.

### GD-10. Security, PII, and compliance surfaces

Legacy `apps/dashboard` routes (`ai-agent/security/*`, `website-agent/security/*`) render **`@repo/ui` components backed by demo data** — not production-ready. Gentic must **reimplement or wire** these to `Askb*` tables.

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-10a** | **Complete** | PII / redaction operator view | `/api/gentic/admin/security/pii` + ingest transform stats |
| **GD-10b** | **Not started** | Tenant PII policy table (optional) | No table today for regex rules / retention |
| **GD-10c** | **Partial** | Audit logs page | Federated audit feed (no WM transitions yet) |
| **GD-10d** | **Complete** | RBAC / team page | `/security/rbac` + `/settings/users` on `AskbUserRole` (admin/manager/editor/viewer) |
| **GD-10e** | **Partial** | Billing / usage | `/api/gentic/admin/billing` + usage/history pages |
| **GD-10f** | **Partial** | Replace mock data in security pages | Audit + PII wired; encryption CMS-only |

---

## Table wiring matrix

> **Page-level UI status** (Wired / Partial / API only / Demo / Missing) is maintained in [Operator menu & page wiring matrix](#operator-menu--page-wiring-matrix-prd) (**GD-1u**). This section covers schema/backend readiness.

### Target operator pages — schema vs backend

| Page / capability | Tables exist? | Gentic admin API | ai-agent UI (PRD) | Gap |
|-------------------|---------------|------------------|-------------------|-----|
| Auth / team | `User`, `AskbUserRole`, `AskbTenant` | login/session ✅ + team API | **Wired** | Team invites on `gentic-{userId}` tenant |
| Agents | `AskbAgent` | ✅ CRUD | **Partial** (`WA*`) | Wire agents/* pages |
| Agent skills | `configuration.skillBindings` | TBD catalog API | **Missing** `/agents/skills` | GD-1t, GD-5f |
| Knowledge / collections | `AskbKnowledgeCollection` + ingest | ✅ list/crawl/upload/jobs | **Wired** (hub/website/documents) | GD-6b collection CRUD API; connectors demo |
| Workflows | `AskableWm*` | ✅ compile/register/run | **Wired** (hub + sub-pages + schedules) | Builder, escalation, logic, api-triggers on WM |
| Schedules | `AskbTaskSchedule` | ✅ CRUD | **Wired** `/workflows/schedules` | Create UI deferred (voice/API) |
| Integrations | `Integration*` | ✅ connections | **Wired** | Knowledge connectors page still demo |
| Settings | `AskbSettings`, `UserSettings` | ✅ settings + team | **Partial** (hub/general/team) | Wire branding/notifications/api sub-pages |
| Activity | `AskbAgentActivityLog` | ✅ activity API | **Wired** (performance) | — |
| Widget analytics | `AskbWidgetAnalyticsEvent` | ✅ widgets API | **Wired** (leads) | — |
| Query debug | `AskbKnowledgeQueryTrace` | knowledge hub panel | — | **Complete** (GD-6g) |
| Playground | runtime | — | **Partial** | Wire preview/ |

### Legend

- ✅ Wired in Askable UI today
- 🔧 Needs Gentic-specific adaptation
- ❌ Missing / not implemented
- 📦 Schema change needed

### Core identity and RBAC

| Table | Askable | Gentic Dashboard |
|-------|---------|----------------|
| `User` | ✅ login | ✅ same Supabase flow |
| `AskbTenant` | ✅ per workspace | 🔧 **`gentic-{userId}`** one row per dashboard user (Sprint 2b) |
| `AskbUserRole` | ✅ multi-tenant | 🔧 one primary **`gentic-{userId}`** role; team invites on same tenant |
| `AskbSettings` | ✅ model/voice/theme | ✅ + appearance prefs from AppBar |
| `WACompany` / `WAUser` | — | ❌ **Deprecate** |

### Agents

| Table / field | Askable | Gentic |
|---------------|---------|--------|
| `AskbAgent` | ✅ CRUD, wizard | ✅ **`ai-agent/agents/*`**; `tenantId = gentic-{userId}` |
| `configuration.knowledgeCollectionId` | ✅ single (wizard) | 📦 extend to `knowledgeCollectionIds: string[]` |
| `knowledgeSourceIds[]` | ✅ API + wizard auto-set | 🔧 **explicit bind/unbind UI** on agent detail (GD-5e) |
| `configuration.skillBindings` | ✅ Askable skills page | 🔧 **`/agents/skills`** under Agent submenu (GD-1r, GD-5f) |
| `AskbAgentActivityLog` | ✅ admin logs API | 🔧 analytics dashboard (GD-9a) |
| `WAAgent` | — | ❌ deprecate |

### Knowledge

| Table | Askable | Gentic |
|-------|---------|--------|
| `AskbKnowledgeCollection` | ✅ list + default | 🔧 **Collection CRUD UI** (GD-6b–d) |
| `AskbSourceBinding` | ✅ crawl/upload per collection | ✅ |
| `AskbKnowledgePublication` | ✅ stats in grid | ✅ per collection |
| `AskbIngestJob` + pipeline | ✅ job grid | ✅ |
| `AskbSourceDocument` / `AskbSourceChunk` | ✅ via jobs | ✅ |
| `AskbKnowledgeQueryTrace` | ❌ no UI | ✅ query trace panel on knowledge hub |
| `WAKnowledgeSource` | — | ❌ deprecate |

### Workflows (WM)

| Table | Askable | Gentic |
|-------|---------|--------|
| `AskableWmDefinition` | ✅ compile/register/list | ✅ |
| `AskableWmInstance` | ✅ manual run + status | ✅ + timeline UI |
| `AskableWmTransition` | ✅ deep-link | 🔧 transition viewer |
| `AskbTaskSchedule` | ✅ schedules page | ✅ |
| `WAWorkflow` | — | ❌ deprecate |

### Integrations

| Table | Askable | Gentic |
|-------|---------|--------|
| `IntegrationConnection` | ✅ connections UI | ✅ |
| `IntegrationProfile` + ops | ✅ partial | 🔧 profile editor completeness |
| `IntegrationSyncState` | backend only | ✅ sync-states panel on hub |
| `IntegrationAuditEvent` | backend only | ❌ GD-9c |

### Analytics

| Table | Askable | Gentic |
|-------|---------|--------|
| `AskbWidgetAnalyticsEvent` | backend | ❌ GD-9b |
| `WAAnalytics` / `WAConversation` | dashboard stubs | ❌ replace with `AskbAgentActivityLog` |

### PII and privacy (ingest pipeline)

| Table / capability | Schema | Askable UI | Gentic |
|--------------------|--------|------------|--------|
| `AskbIngestTransform` (`redactionCount`) | ✅ | ❌ | 🔧 per-job/collection redaction stats (GD-10a) |
| `AskbIngestDeidMapping` (token ↔ original) | ✅ | ❌ | 🔧 ingest-scoped view only; no re-id export UI |
| Tenant PII policy / regex rules | ❌ no table | ❌ | 📦 optional `AskbPiiPolicy` or `Config` keys (GD-10b) |
| Legacy `PIIHandling.tsx` | — | — | ❌ **mock** (`piiData`) — do not ship as prod |

### Audit and compliance

| Source | Schema | Askable UI | Gentic |
|--------|--------|------------|--------|
| `AskbAgentActivityLog` | ✅ | API only (`/admin/logs`) | 🔧 GD-9a |
| `IntegrationAuditEvent` | ✅ | ❌ | 🔧 GD-9c |
| `AskableWmTransition` | ✅ | WM app / deep-links | 🔧 timeline in workflows |
| `AskbKnowledgeQueryTrace` | ✅ | ✅ | query trace debug panel |
| `AskbAgentSchedulerLog` | ✅ | partial (schedules) | ✅ |
| Unified audit table | ❌ | ❌ | 🔧 federated API (GD-9g) — or query layer only |
| Compliance attestations | ❌ no table | ❌ | ❌ legacy `Compliance.tsx` is mock |
| Legacy `AuditLogs.tsx` | — | — | ❌ **mock** (`auditData`) — do not ship as prod |

### Legacy route trees — deprecate (not primary shell)

| Route tree | Status | Action |
|------------|--------|--------|
| **`/ai-agent/*`** | **Primary shell** | Repurpose layout + wire each page to `Askb*` (**GD-1j** onward) |
| **`/gentic/*`** | Sprint 1 prototype | Redirect → `/ai-agent/*`; delete after **GD-1k** |
| **`/askable/*`** | Partial port in dashboard app | Redirect → `/ai-agent/*`; delete (**GD-1l**) |
| **`/website-agent/*`** | Duplicate stub tree | Delete after parity (**GD-4c**) |
| **`/regulatory-compliance/*`** | Placeholder | Out of scope unless product requests |

These pages under **`/ai-agent/*`** today use `src/lib/db/operations.ts` → `WA*` or hardcoded demo data. **Repurpose the shell; replace the data layer.**

| Dashboard area | UI component | Real tables? | Data source today |
|----------------|--------------|--------------|-------------------|
| PII handling | `PIIHandling.tsx` | Partial (ingest only) | **`piiData` mock** |
| Audit logs | `AuditLogs.tsx` | Partial (fragmented) | **`auditData` mock** |
| RBAC | `RoleBasedAccess.tsx` | `AskbUserRole` ✅ / `WARole` legacy | **Hardcoded fallback** |
| Billing | `BillingOverview.tsx` | `TaskBilling` partial | **Mock subscription** |
| Analytics / leads | various | `AskbWidgetAnalyticsEvent` partial | **Mock** |
| Compliance | `Compliance.tsx` | ❌ | **Mock** |
| Encryption / security | `DataEncryption.tsx` etc. | ❌ | **Mock** |
| Notifications | settings pages | could use `Config` / `AskbSettings` | **Mock** |
| Branding | settings pages | `Config` / `UserSettings` | **Not wired** |
| API keys | `ApiSettings.tsx` | `ServiceToken` ✅ | **Not wired** |
| Workflow builder (interactive) | `WorkflowBuilder.tsx` | `WAWorkflow` (wrong model) | Superseded by `AskableWm*` |
| Knowledge (legacy) | `DocumentUpload.tsx` etc. | `WAKnowledgeSource` | Superseded by `AskbKnowledgeCollection` |
| Agents (legacy) | `Agents.tsx` | `WAAgent` | Superseded by `AskbAgent` |
| Regulatory compliance | `regulatory-compliance/*` | ❌ | Placeholder only |

**Verdict:** Core Gentic operator tables (`Askb*`, `AskableWm*`, `Integration*`) are **largely complete** for agents, knowledge ingest, WM, schedules, and integrations. Gaps are **UI wiring**, **collection CRUD**, **unified agent bindings UI**, and **security/compliance pages** that today are mock-only.

---

## Schema extensions (Gentic superset)

### Principle: one schema, two products

```
Askb* tables
├── tenantId = askable-{userId}   → Askable customers (multi-workspace optional)
└── tenantId = gentic-{userId}    → Gentic Dashboard (single workspace per user)
```

Discriminator: **`User.appProduct`** + **`isGenticTenantId()`** / **`isAskableTenantId()`** helpers.

Askable features land in shared tables first. Gentic-only fields are **additive** (nullable JSON keys or new optional tables).

### Agent multi-collection (recommended)

**Option A (fastest):** extend `AskbAgent.configuration` JSON:

```json
{
  "knowledgeCollectionIds": ["col_abc", "col_def"],
  "primaryKnowledgeCollectionId": "col_abc"
}
```

**Option B (queryable):** new join table `AskbAgentKnowledgeCollection` (`tenantId`, `agentId`, `knowledgeCollectionId`, `priority`).

Update retrieval in `fetch-agent-knowledge` to union across collections with priority ordering.

### Agent skill bindings

Skills remain in `configuration.skillBindings: string[]` for Phase 1 (no new table). Catalog is code-defined (`apps/askable` skills registry). Optional later: `AskbAgentSkillBinding` join table per [Agent-Registry-Design-Doc.md](../../askable/docs/architecture-voice-led-agents/design-docs/Agent-Registry-Design-Doc.md).

### Agent source bindings

`knowledgeSourceIds[]` on `AskbAgent` stores `AskbSourceBinding.id` values (typically `WEBSITE_URL` and `FILE_UPLOAD`). APIs already accept updates via `PATCH /api/askable/admin/agents/[agentId]` and `POST /api/create-agent`. Gentic adds the missing **operator UI** (GD-5e).

### Collection admin API gaps

| Endpoint | Askable | Gentic action |
|----------|---------|---------------|
| `GET /knowledge/collections` | ✅ | Port |
| `POST /knowledge/collections` | ❌ | **Implement** |
| `PATCH /knowledge/collections/[id]` | ❌ | **Implement** |
| `DELETE /knowledge/collections/[id]` | ❌ | Soft-archive |
| `POST /knowledge/collections/[id]/set-default` | ❌ | Optional |

### Reuse strategy

| Layer | Approach |
|-------|----------|
| **Prisma schema** | Single `schema.prisma`; Gentic extensions nullable or scoped by `tenantId` |
| **API handlers** | Shared functions in `@repo/lib/gentic/admin/`; thin route wrappers per app |
| **UI components** | Repurpose **`apps/dashboard/src/app/ai-agent/*`** + `@repo/ui` dashboard pages; extract shared pieces to `packages/ui` only when needed |
| **CMS** | `askable-dashboard.ts` vs `gentic-dashboard.ts` per app |
| **Auth** | Shared Supabase; **per-app login route** mints `askable-{userId}` vs `gentic-{userId}` + `User.appProduct` |
| **WM / ingest** | Same Workflow Manager + `apps/knowledge-source` |

### Avoiding schema drift

- Any Askable schema change must work for both `askable-*` and `gentic-*` tenant prefixes.
- PR checklist: migration + `gentic` seed update + dashboard wiring if user-facing.
- Shared unit tests in `packages/lib` with parameterized `tenantId`.

---

## Route map (target)

Primary operator console: **root URLs** via `app/(operator)/` mirroring **full PRD menu** (all sub-pages). Nav: `ai-agent/layout.tsx` + `gentic-dashboard.ts`. See [Operator menu & wiring matrix](#operator-menu--page-wiring-matrix-prd).

### Core routes (summary)

| Area | Target pattern | Wiring |
|------|----------------|--------|
| Agents | `/agents`, `/agents/create`, `/agents/[id]`, `/agents/templates`, **`/agents/skills`** | ai-agent pages; skills **new** |
| Knowledge | `/knowledge`, `/knowledge/website`, `/knowledge/documents`, `/knowledge/connectors` | all ai-agent pages exist |
| Workflows | `/workflows`, `/workflows/builder`, `/workflows/logic`, `/workflows/escalation`, `/workflows/api-triggers`, **`/workflows/schedules`** | hub + schedules **new** |
| Integrations | `/integrations` + 4 sub-pages | ai-agent pages exist |
| Settings | `/settings` + general, users, branding, notifications, team, api | ai-agent pages exist |
| Analytics, security, billing, support | `/analytics/*`, `/security/*`, `/billing/*`, `/support/*`, `/compliance` | Wired at root via `(operator)` mirrors |
| Playground | `/playground` | `ai-agent/preview/` |
| Login | `/login` | ✅ |

### Legacy redirects (`next.config.mjs` + `middleware.ts`)

| Legacy | Redirects to |
|--------|----------------|
| `/gentic`, `/gentic/:path*` | `/`, `/:path*` |
| `/askable`, `/askable/:path*` | `/`, `/:path*` |
| `/ai-agent` | `/` |
| `/ai-agent/agents` | `/agents` |
| `/ai-agent/create-agent` | `/agents/create` |
| `/ai-agent/knowledge`, `…/:path*` | `/knowledge` |
| `/ai-agent/preview` | `/playground` |
| `/ai-agent/integrations`, `…/:path*` | `/integrations` |
| `/ai-agent/settings`, `…/:path*` | `/settings` |
| `/ai-agent/workflows`, `…/:path*` | `/workflows`, `/workflows/:path*` |
| `/schedules`, `/schedules/:path*` | `/workflows/schedules` |
| `/skills`, `/skills/:path*` | `/agents/skills` |
| `/ai-agent/{agentId}` | `/agents/{agentId}` (middleware) |

### Demo dashboards (sibling routes — not in operator nav)

`/website-agent/*`, `/regulatory-compliance/*`, `/bpo-dashboard`, etc. remain available in dev; **GD-1l** gates them on `app.gentic.in`.

---

## Implementation phases

| Phase | Scope | Exit criteria |
|-------|-------|---------------|
| **P0 — Foundation** | Auth, `(operator)` shell, nav links, legacy redirects | **Complete** |
| **P1 — Admin APIs** | `/api/gentic/admin/*` scaffold | **Complete** (Sprint 2; tenant scoping in **2b**) |
| **P2 — Workflows** | `/workflows/*` + `/workflows/schedules` | ai-agent workflow sub-pages wired; schedules under Workflows menu |
| **P3 — Full superset** | `/integrations/*`, `/agents/skills`, `/playground` | ai-agent surfaces on `Askb*` |
| **P4 — Gentic+** | Analytics, query traces, search, federated audit | Gentic-only enhancements |
| **P5 — Security** | Wire security surfaces to real tables | No mock PII/audit/RBAC data |
| **P6 — Cleanup** | `WA*` migration; gate demo routes on `app.gentic.in` | Single operator shell at root; `Askb*` only |

---

## Key files to create or modify

| Action | Path |
|--------|------|
| **Complete** | `lib/gentic/admin-session.ts`, `lib/gentic/admin/route-auth.ts`, full `/api/gentic/admin/*` tree |
| **Complete** | Sprint 1 nav repair in `ai-agent/layout.tsx`, `OperatorAuthGate` |
| **Complete** | `apps/dashboard/src/components/operator/OperatorShell.tsx`, `buildOperatorMenuItems.tsx` |
| **Complete** | `apps/dashboard/src/cms/gentic-dashboard.ts` — root paths (`/agents`, …) |
| **Complete** | `apps/dashboard/next.config.mjs`, `src/middleware.ts` — legacy redirects |
| **Create** | `ai-agent/workflows/page.tsx`, `workflows/schedules/`, `agents/skills/` — missing PRD pages |
| **Modify** | `ai-agent/layout.tsx` — GD-1q full submenu; GD-1r menu deltas |
| **Modify** | `apps/dashboard/src/app/(operator)/**` — GD-1s re-exports for all submenu paths |
| **Sprint 2b** | `User.appProduct` migration, `lib/gentic/tenant-registry.ts`, refactor admin API tenant scoping |
| **Complete** | `apps/dashboard/src/app/api/gentic/admin/**` |
| **Complete** | `apps/dashboard/src/app/login/page.tsx`, auth routes ✅ |
| **Deprecate** | `apps/dashboard/src/app/gentic/**` (deleted) |
| **Deprecate** | `apps/dashboard/src/app/askable/**`, `website-agent/**` (**GD-1l**, **GD-4c**) |
| **Eventually remove** | `apps/dashboard/src/app/ai-agent/layout.tsx` after all pages live under `(operator)` |

---

## Risks and decisions

| Topic | Decision / risk | Mitigation |
|-------|-----------------|------------|
| Shared vs duplicated APIs | Prefer colocated `/api/gentic/admin/*` with shared `@repo/lib` helpers | Extract before drift |
| Agent multi-collection | JSON array fastest; join table better for queries | Start JSON; migrate if needed |
| Same Supabase project | Gentic and Askable share auth provider | **`User.appProduct`** + `gentic-*` vs `askable-*` tenant prefixes; separate login routes |
| ai-agent vs Askable UI | Two operator UX codebases | Gentic uses **ai-agent only**; Askable APIs as contract reference |
| xyflow licensing | Read-only viewer lower risk than full editor | MIT attribution; no drag-edit in v1 |
| Internal company dashboard | `apps/askable/internal/company-dashboard/*` is separate (lead gen) | Do not merge unless intentional |
| Agent skill bindings | JSON in `configuration` sufficient for v1 | Optional `AskbAgentSkillBinding` table later |
| Mock security UI | `/ai-agent/security/*` looks production-ready but uses demo data | **GD-10f**: wire same pages to `Askb*` — keep routes, replace data |
| `/gentic/*` prototype | Deleted; redirects to root | **GD-1k** ✅ |
| `WA*` migration | May have seed/demo data only | Audit before migration script (GD-4b) |

---

## Exit checklist

- [ ] Gentic user logs in via dashboard → `tenantId = gentic-{userId}`, `User.appProduct = 'gentic-dashboard'`, **no workspace switcher**
- [ ] Same email can use Askable separately with `askable-{userId}` — no cross-product tenant bleed
- [ ] Login → **`/`**; operator shell at root URLs with **full PRD submenu** (GD-1q)
- [ ] **PRD menu IA** restored at root URLs with all sub-pages (GD-1q); Schedules under Workflows; Skills under Agent Management (GD-1r)
- [x] Page wiring matrix kept current (**GD-1u**) — updated 2026-06-18
- [x] **User Management** wired at `/settings/users` with live team API + ai-agent UX (**GD-17b**)
- [x] **Settings** branding, notifications, API keys on `Askb*` (**GD-17c**)
- [x] **Workflow status** page + ai-agent UX on logic/escalation/api-triggers (**GD-17d**)
- [x] Skeleton loaders on primary data-fetch pages (**GD-17e**)
- [ ] Legacy `/ai-agent/*`, `/gentic/*`, `/askable/*` redirect correctly
- [ ] **Single operator shell** at `(operator)` — demo dashboards gated on `app.gentic.in` (**GD-1l**)
- [ ] Operator forms use shared **`OutlinedField`** with ids (workflows, agents, settings, knowledge)
- [ ] Agent detail: bind/unbind **collections**, **source bindings** (`knowledgeSourceIds`), and **skills** (`skillBindings`)
- [ ] Create/manage multiple knowledge collections; bind crawl/upload sources to each
- [ ] Agent associates with 1+ collections; retrieval respects union/priority
- [ ] Workflow: Markdown compile → xyflow preview → register → run (same tables as Askable)
- [ ] AppBar: search + user menu; no debug theme controls; theme in Settings
- [ ] All operator data in `Askb*` / `AskableWm*`; `WA*` unused
- [ ] New Askable features work on `gentic-*` tenants without schema forks
- [ ] Shared admin tests parameterized by `tenantId`
- [x] **Shell sections** use `@repo/ui` ai-agent page UX — Analytics, Security, Compliance, Support, Billing, Playground (**GD-16**)
- [x] Analytics / Security / Support pages match ai-agent layouts; data from `Askb*` tables or CMS — not slim hub clients
- [ ] **Demo fixture** — `demo@gentic.in` / `demo-password` seeds representative `Askb*` data for staging and local dev (**GD-17a**)

---

## References

- [Askable-Platform-Phase-1-Build-Plan.md](../../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) — platform spine; P1X operator waves **COMPLETE**
- [Askable-Gentic-AI-Platform-Architecture-Spec.md](../../askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) — system vs tenant workflows, multi-tenancy
- [B1-Task-B-Gentic-Admin-Page-Design.md](../../askable/docs/architecture-voice-led-agents/design-docs/B1-Task-B-Gentic-Admin-Page-Design.md) — early Gentic admin page design (Askable-hosted)
- [Askable-Workflow-Manager-Design-Specification.md](../../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md) — WM compile/bind, `compiledGraphJson`
- [Askable-Knowledge-Ingestion-Design-Specification.md](../../askable/docs/architecture-voice-led-agents/design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) — collections, `AskbKnowledgeCollection`
- [packages/database/prisma/schema.prisma](../../../packages/database/prisma/schema.prisma) — shared schema
- [apps/askable/src/cms/askable-dashboard.ts](../../askable/src/cms/askable-dashboard.ts) — Askable operator CMS baseline
- [apps/askable/src/app/login/page.tsx](../../askable/src/app/login/page.tsx) — reference login (ids, autocomplete, `outlinedFieldSx`)
- [apps/dashboard/src/app/login/page.tsx](../src/app/login/page.tsx) — **needs GD-1h** (missing standards)
- [packages/ui/src/layouts/DashboardLayout.tsx](../../../packages/ui/src/layouts/DashboardLayout.tsx) — ThemeSelector xs overlay (**GD-2f**)
- [packages/ui/src/components/workflow/](../../../packages/ui/src/components/workflow/) — legacy xyflow editor (do not reuse for WM graphs)
- [Agent-Registry-Design-Doc.md](../../askable/docs/architecture-voice-led-agents/design-docs/Agent-Registry-Design-Doc.md) — `AgentSkillBinding` (planned, not in schema)
- [Agent-Skills-Design-Doc.md](../../askable/docs/architecture-voice-led-agents/design-docs/Agent-Skills-Design-Doc.md) — skills catalog and bindings
- [packages/ui/src/components/dashboard/ai-agent/pages/PIIHandling.tsx](../../../packages/ui/src/components/dashboard/ai-agent/pages/PIIHandling.tsx) — legacy mock (do not ship)
- [packages/ui/src/components/dashboard/ai-agent/pages/AuditLogs.tsx](../../../packages/ui/src/components/dashboard/ai-agent/pages/AuditLogs.tsx) — legacy mock (do not ship)
