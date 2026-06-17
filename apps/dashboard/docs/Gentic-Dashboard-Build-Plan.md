# Gentic Dashboard — Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan for **Gentic Dashboard** at `apps/dashboard` — the internal/platform operator console that is a **superset of Askable** on shared `Askb*` and `AskableWm*` tables, with fixed `tenantId = gentic` and **collection-based** knowledge (not multi-workspace tenancy) |
| **Status** | Approved — planning; `apps/dashboard` has legacy `WA*` stubs and partial `/askable/*` port; Askable operator surfaces are **COMPLETE** (P1X Waves 1–3) and are the reuse baseline |
| **Last updated** | 2026-06-17 — agent bindings; table/UI gap audit; **login & form standards (ids, a11y); UX overlay fixes** |
| **Approved by** | Karthik Bacherao — 2026-06-17 |
| **Audience** | Engineering leads, platform squads, product |

## How to read this document

Gentic Dashboard is the **Gentic org operator console**. It reuses the same database tables, Workflow Manager integration, knowledge ingestion pipeline, and agent runtime as **Askable** (`apps/askable`), but differs in **tenancy and knowledge grouping**:

| Dimension | Askable | Gentic Dashboard |
|-----------|---------|------------------|
| `tenantId` | `askable-{userId}` (+ optional extra workspaces) | Fixed **`gentic`** for all Gentic org users |
| Knowledge grouping | One default collection per workspace; multi-workspace via tenant switcher | **Many collections** under one tenant |
| Agent ↔ knowledge | `configuration.knowledgeCollectionId` (single) + `knowledgeSourceIds[]` | **Collections** (1..N) + **source bindings** + **skill bindings** on one agent screen |
| RBAC | `AskbUserRole` per workspace | `AskbUserRole` with `tenantId = gentic` |
| Auth | Supabase (same project) | Supabase (same project); different tenant minting on login |

Work is sequenced: **foundation (auth, shell, prod AppBar) → table wiring parity with Askable → Gentic-only extensions (multi-collection agents, collection CRUD) → observability and search**.

Phases assume the platform spine from [Askable-Platform-Phase-1-Build-Plan.md](../../askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) is largely **COMPLETE** (WM, ingestion, integrations, Askable operator UX).

**Status legend:** **Not started** — no implementation. **In progress** — partial code in repo. **Complete** — meets row outcome for this plan.

---

## Delivery sequence (summary)

1. **Foundation** — `tenantId = gentic` auth, **industry-standard best practices for login & forms** (stable ids, a11y, autocomplete), Gentic operator routes under `/gentic/*`, CMS nav, production AppBar (search + user menu; no debug theme controls).
2. **Shared admin layer** — extract or mirror Askable admin APIs at `/api/gentic/admin/*`; deprecate `WA*` / `src/lib/db/operations.ts`.
3. **Agents** — port agent grid, create wizard; unified **collection + source binding + skill binding** UI; extend multi-collection association.
4. **Knowledge** — port `KnowledgeOperationsPage`; add **collection CRUD** UI (create/rename/archive).
5. **Workflows** — text-first Markdown compile/register/run (same as Askable); add **read-only xyflow** graph from `compiledGraphJson` post-compile.
6. **Schedules, integrations, skills, playground** — port remaining Askable operator surfaces.
7. **Settings** — theme, density, model defaults, team RBAC (theme moved from AppBar).
8. **Gentic superset** — query traces, widget analytics, global search, federated audit view, `WA*` migration cleanup.
9. **Security & compliance surfaces** (Phase 4+) — wire PII/audit/RBAC pages to real `Askb*` tables; do not ship legacy mock UI as prod.

---

## Master work table

Rows are in **recommended build order**. **Depends on** lists immediate predecessors.

| # | Work stream | Primary deliverables | Depends on | Reuse / anchors |
|---|-------------|----------------------|------------|-----------------|
| 1 | **App foundation** | `/gentic/*` routes, `gentic-dashboard.ts` CMS, **shared `AuthForm`**, login with `tenantId = gentic`, `AskbTenant` seed row | — | `apps/askable/src/app/login/page.tsx` (reference), `askable-dashboard.ts` |
| 2 | **Production AppBar & form UX** | Search bar, user menu, logout; **fix label/control overlays**; theme in Settings; shared `OutlinedField` helper | 1 | `packages/ui/src/layouts/DashboardLayout.tsx`, `AIAgentDashboard.tsx` |
| 3 | **Admin API layer** | `/api/gentic/admin/*` mirroring Askable admin routes; `resolveAdminSession` scoped to `gentic` | 1 | `apps/askable/src/app/api/askable/admin/*` |
| 4 | **Deprecate `WA*` path** | Stop new reads/writes via `src/lib/db/operations.ts`; migration script `WA*` → `Askb*` | 3 | `packages/database/prisma/schema.prisma` |
| 5 | **Agents** | Grid, create/edit wizard; **collections + source bindings + skills** on agent detail | 3, 6 | `AgentsGrid`, `AgentCreateWizard`, `/askable/admin/skills`, P1X-2 |
| 6 | **Knowledge collections** | Collection CRUD + ingest ops (crawl, upload, jobs, reingest) | 3, 5 | `KnowledgeOperationsPage`, P1X-3 |
| 7 | **Workflows (text + graph)** | Markdown author, compile, validate, register, run; xyflow read-only viewer | 3 | `WorkflowsPage`, `@repo/lib/gentic/wm`, P1X-4 |
| 8 | **Schedules** | `AskbTaskSchedule` admin + WM deep-links | 3, 7 | `SchedulesPage`, P1X-1 |
| 9 | **Integrations & skills** | Connections UI, skills catalog | 3 | `/askable/admin/integrations`, `/askable/admin/skills` |
| 10 | **Playground & settings** | Agent test surface; appearance + team settings | 1, 5 | `DashboardPlayground`, Askable settings |
| 11 | **Schema extensions** | `knowledgeCollectionIds[]` on agents; optional `AskbAgentKnowledgeCollection` join | 5, 6 | `AskbAgent.configuration` |
| 12 | **Observability (Gentic+)** | Query traces, activity logs, widget analytics, federated audit, global search | 5–9 | `AskbKnowledgeQueryTrace`, `AskbWidgetAnalyticsEvent`, `IntegrationAuditEvent` |
| 13 | **Security & compliance UI** | PII ingest stats, audit federation, RBAC team; replace mock `ai-agent/*` security pages | 3, 12 | `AskbIngestTransform`, `AskbAgentActivityLog`; deprecate `piiData` / `auditData` mocks |
| 14 | **Forms & UX standards** | `AuthForm`, `OutlinedField`, id conventions; audit operator forms; Playwright `getByRole`/`getByLabel` tests | 1, 2 | `packages/ui/src/components/auth/`, Askable login reference |

---

## Cross-stream dependency diagram

```mermaid
flowchart TB
  subgraph foundation [Foundation]
    AUTH[Auth tenantId=gentic]
    SHELL[/gentic routes + CMS]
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
| Auth / login | `askable-{userId}` + tenant switching | Copied Askable login; **missing ids/autocomplete**; wrong copy (`Askable`); redirects to `/askable` | **Shared `AuthForm`**; Gentic CMS copy; redirect `/gentic` |
| Forms (operator) | Askable login + operator pages partially hardened | Stubs lack `id`/`name`; outlined label overlap | Shared `OutlinedField`; ids on all Gentic forms |
| AppBar | `DashboardLayout` `debug={false}` | `DashboardLayout` default `debug={true}`; **ThemeSelector xs overlay** | Prod AppBar; fix mobile select overlay pattern |
| Operator UI | Full P1X operator surfaces | Partial `/askable/*` (4 menu items); many `website-agent/*` / `ai-agent/*` stubs | `/gentic/*` superset |
| Workflows | Text-first compile → register → run | None | Same + xyflow read-only graph |
| xyflow | None | `@xyflow/react` in `packages/ui` (legacy interactive editor) | New **read-only** `CompiledWorkflowGraph` |

**Recommendation:** Rebuild Gentic Dashboard on the **Askable stack**, not the `WA*` stack.

---

## Detailed task tables by theme

### GD-1. App foundation and auth

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-1a** | **Not started** | `apps/dashboard/src/cms/gentic-dashboard.ts` — nav, copy, workflow default source | Mirror `apps/askable/src/cms/askable-dashboard.ts` |
| **GD-1b** | **Not started** | Route tree `/gentic/*` with auth-gated layout | `apps/dashboard/src/app/gentic/layout.tsx`; redirect `/` → `/gentic` |
| **GD-1c** | **Not started** | Login/signup mints `AskbUserRole` with `tenantId: 'gentic'` | Update `apps/dashboard/src/app/api/auth/login/route.ts`, `session/route.ts` |
| **GD-1d** | **Not started** | Seed / ensure `AskbTenant { tenantId: 'gentic', label: 'Gentic' }` | Align with `packages/database/prisma/seed*.ts` |
| **GD-1e** | **Not started** | Remove tenant switcher from side menu | No `tenants` / `websites` props on `DashboardLayout` |
| **GD-1f** | **In progress** | `AuthContext` + Supabase session | Exists at `apps/dashboard/src/contexts/AuthContext.tsx`; needs gentic tenant wiring |
| **GD-1g** | **Not started** | Shared **`AuthForm`** in `@repo/ui` | Extract from `apps/askable/src/app/login/page.tsx`; CMS-driven copy via props |
| **GD-1h** | **Not started** | Gentic `/login` uses `AuthForm` + `gentic-dashboard.ts` auth copy | Replace `apps/dashboard/src/app/login/page.tsx`; post-login → `/gentic` |
| **GD-1i** | **Not started** | Login E2E / a11y tests | Playwright: `getByRole('textbox', { name })`, `getByLabelText`, stable `#gentic-login-email` ids |

### GD-2. Production AppBar, settings, and overlay fixes

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-2a** | **Not started** | `DashboardLayout` `appBarVariant: 'production'` — logo, search, user menu, logout | Extend `packages/ui/src/layouts/DashboardLayout.tsx` |
| **GD-2b** | **Not started** | Remove from prod AppBar: sizing, color pickers, radius slider, theme selector, mode toggle | Askable uses `debug={false}` (minimal logo-only bar); Gentic gets richer prod bar |
| **GD-2c** | **Not started** | Global search bar (Phase 1: client filter; Phase 2: `GET /api/gentic/admin/search`) | Agents, collections, workflow defs |
| **GD-2d** | **Not started** | `/gentic/settings` — Appearance section: theme preset, light/dark, density | Persist via `AskbSettings` / `UserSettings` `tenantId: gentic` |
| **GD-2e** | **Not started** | Settings — Model defaults, team/roles, API keys | `AskbUserRole` invite to `gentic` tenant |
| **GD-2f** | **Not started** | **Fix `ThemeSelector` mobile overlay** | Remove `opacity: 0` + `position: absolute` on `.MuiSelect-select` at xs — breaks visible label/value and creates invisible hit targets (`DashboardLayout`, `AIAgentDashboard`, `WebsiteAgentDashboard`, `Dashboard.tsx`) |
| **GD-2g** | **Not started** | Debug toolbar responsive layout | Wrap debug AppBar controls; prevent Select/Slider overlap on narrow viewports |
| **GD-2h** | **Not started** | `SideMenu` / drawer alignment with fixed AppBar | Review `mt: 10` on drawer vs `--template-frame-height`; avoid content underlap |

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
| Post-login redirect to `/askable` | Dashboard login | Wrong destination | Redirect `/gentic` (**GD-1h**) |
| **`ThemeSelector` invisible select on mobile** | `DashboardLayout.tsx` L131–137; `AIAgentDashboard.tsx`; `WebsiteAgentDashboard.tsx`; `Dashboard.tsx` | `opacity: 0` + `position: absolute` on select — invisible text, confusing tap target | **GD-2f** — use icon-only `IconButton` + menu on xs, or visible compact label |
| Debug AppBar control crowding | `DashboardLayout` `debug={true}` | Selects, color inputs, slider overlap on narrow widths | **GD-2g** — responsive wrap / overflow menu |
| Operator stub forms without ids | `apps/dashboard/src/app/askable/settings/page.tsx`, `askable/agent/create/page.tsx`, `ai-agent/create-agent/*` | Same overlap/autofill issues when ported | **GD-14b** — apply `OutlinedField` when wiring Gentic pages |
| Main content `pt: 5` vs fixed AppBar | `DashboardLayout` main `Stack` | Possible double spacing or content feeling cramped under AppBar | **GD-2h** — align padding to `--template-frame-height` token |

### GD-14. Forms and UX standards (implementation)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-14a** | **Not started** | `OutlinedField` + `outlinedFieldSx` export from `@repo/ui` | Single source for label-notch background fix |
| **GD-14b** | **Not started** | Audit Gentic operator forms; add ids + `OutlinedField` | Workflows, agent wizard, settings, collection dialogs |
| **GD-14c** | **Not started** | `AuthForm` + Gentic login page | **GD-1g**, **GD-1h** |
| **GD-14d** | **Not started** | Fix `ThemeSelector` xs overlay in all dashboard shells | **GD-2f** |
| **GD-14e** | **Not started** | Playwright login regression | `apps/dashboard/e2e/login.spec.ts` — labels, submit, error alert |
| **GD-14f** | **Not started** | Document id convention in CMS | `gentic-dashboard.ts` → `formIds` map for stable references |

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
| **GD-3a** | **Not started** | Extract shared admin helpers to `@repo/lib/gentic/admin/` | `admin-fetch`, `resolveAdminSession`, `workflow-dependency-context`, `ingest-job-ui` |
| **GD-3b** | **Not started** | `/api/gentic/admin/agents/*` | Mirror `apps/askable/src/app/api/askable/admin/agents/` |
| **GD-3c** | **Not started** | `/api/gentic/admin/knowledge/*` | collections, crawl, jobs, status, uploads, reingest |
| **GD-3d** | **Not started** | `/api/gentic/admin/workflows/*` + instances | compile, register, list, run |
| **GD-3e** | **Not started** | `/api/gentic/admin/schedules/*` | CRUD + run-now |
| **GD-3f** | **Not started** | `/api/gentic/admin/integrations/*` | connections, profiles, scoping |
| **GD-3g** | **Not started** | Constant `GENTIC_TENANT_ID = 'gentic'`; session always resolves to gentic | No client-supplied `tenantId` override in prod |

**Alternative (not recommended):** proxy to Askable admin APIs with service token — creates deployment coupling.

### GD-4. Deprecate `WA*` and migrate data

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-4a** | **Not started** | Audit `apps/dashboard` pages using `src/lib/db/operations.ts` | `website-agent/*`, `ai-agent/*` stubs |
| **GD-4b** | **Not started** | Migration script: `WAAgent` → `AskbAgent`, `WAKnowledgeSource` → `AskbSourceBinding` + collection | `tenantId = gentic` |
| **GD-4c** | **Not started** | Archive or delete placeholder routes | Remove `website-agent/`, `ai-agent/` after parity |
| **GD-4d** | **Not started** | Remove `/api/db/ops` generic route once UI on Prisma admin paths | `apps/dashboard/src/app/api/db/ops/route.ts` |

### GD-5. Agents — collections, source bindings, and skills

Agents require **three distinct binding layers**. All three must be manageable from Gentic (ideally on one **Agent detail** screen with tabs).

| Layer | Storage today | Askable UI today | Gentic requirement |
|-------|---------------|------------------|-------------------|
| **Knowledge collections** | `configuration.knowledgeCollectionId` (single) | Set in create wizard only | **Multi-collection** (`knowledgeCollectionIds[]`) + picker on create **and** edit |
| **Knowledge source bindings** | `AskbAgent.knowledgeSourceIds[]` → `AskbSourceBinding.id` | Auto-set at create from website bindings for chosen collection; **no edit UI** | Explicit bind/unbind for `WEBSITE_URL` and `FILE_UPLOAD` bindings within selected collections |
| **Skill bindings** | `configuration.skillBindings: string[]` (JSON; no FK table) | `/askable/admin/skills` only (separate page) | Same catalog + bind/unbind on agent detail; not skills-only page |

**Note:** The design doc’s `AgentSkillBinding` table ([B1-Task-B-Gentic-Admin-Page-Design.md](../../askable/docs/architecture-voice-led-agents/design-docs/B1-Task-B-Gentic-Admin-Page-Design.md)) was **never implemented** — skills persist in `configuration` JSON only.

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-5a** | **Not started** | `/gentic/agents` — agent grid | Port `AgentsGrid` |
| **GD-5b** | **Not started** | `/gentic/agents/create` — wizard | Port `AgentCreateWizard`; P1X-2 taxonomy |
| **GD-5c** | **Not started** | Agent edit, archive, config versioning | Same as Askable |
| **GD-5d** | **Not started** | **Agent detail — Collections tab** | Multi-select `AskbKnowledgeCollection`; set `primaryKnowledgeCollectionId` |
| **GD-5e** | **Not started** | **Agent detail — Source bindings tab** | List tenant `AskbSourceBinding` rows filtered by linked collections; PATCH `knowledgeSourceIds[]` via admin agents API |
| **GD-5f** | **Not started** | **Agent detail — Skills tab** | Port `/askable/admin/skills` bind/unbind; persist `configuration.skillBindings` |
| **GD-5g** | **Not started** | Unified agent governance route | `/gentic/agents/[agentId]` with tabs: Profile \| Collections \| Sources \| Skills \| Activity |
| **GD-5h** | **Not started** | Multi-collection schema + retrieval | See [§Schema extensions](#schema-extensions-gentic-superset); update `fetch-agent-knowledge` |

**Askable baseline:** P1X-2 **COMPLETE** — wizard, taxonomy, `usageExplanation` panels, config versioning. **Gap:** post-create knowledge/source binding editor; skills not co-located with agent knowledge config.

### GD-6. Knowledge (collections-first)

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-6a** | **Complete** (Askable) | List collections + bindings | `GET /api/askable/admin/knowledge/collections` |
| **GD-6b** | **Not started** | `POST /api/gentic/admin/knowledge/collections` — create collection | `AskbKnowledgeCollection` |
| **GD-6c** | **Not started** | `PATCH` / `DELETE` (soft-archive) collection | `status: archived` |
| **GD-6d** | **Not started** | Collection picker at top of Knowledge page | Not implicit default-only |
| **GD-6e** | **Complete** (Askable) | Crawl, upload, job grid, reingest, processor column | `KnowledgeOperationsPage`; P1X-3 |
| **GD-6f** | **Not started** | Port Knowledge page to `/gentic/knowledge` | Wire to gentic admin APIs |
| **GD-6g** | **Not started** | Query trace debug panel (Gentic+) | `AskbKnowledgeQueryTrace` — no Askable UI today |

**Gentic UX difference:** websites are **sources bound to a collection**, not new tenants. "Add website" creates a `AskbSourceBinding` under the selected collection.

### GD-7. Workflows — text-first + xyflow preview

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-7a** | **Complete** (Askable) | Markdown author → compile → validate → register → run | `WorkflowsPage`; P1X-4 |
| **GD-7b** | **Not started** | Port workflows page to `/gentic/workflows` | Same compile/register/run flow |
| **GD-7c** | **Not started** | `CompiledWorkflowGraph` in `packages/ui` — read-only xyflow from `compiledGraphJson` | Do **not** reuse legacy interactive `packages/ui/src/components/workflow/index.js` |
| **GD-7d** | **Not started** | Map `compiledGraphJson.steps[]` to nodes/edges | `sequential` → taskNode; `human_approval` → approvalNode; `parallelMap` → parallelNode |
| **GD-7e** | **Not started** | Split-view layout: Markdown editor \| graph \| step detail panel | Graph updates after each successful compile |
| **GD-7f** | **Not started** | Instance monitor + transition timeline | Deep-link to WM or embed timeline |

**Compile pipeline (unchanged):**

```
Markdown source
  → WM POST /api/v1/definitions/compile
  → compiledGraphJson (steps[], policySnapshot, I/O schemas)
  → validateWorkflowDependencies(graph, depCtx)
  → register → AskableWmDefinition (tenantId = gentic)
  → run → AskableWmInstance
```

**Step schema reference:** `@repo/lib/gentic/wm/compile-workflow-llm.ts` — `compiledStepSchema` (`stepId`, `order`, `kind`, `agentId`, `task`, `knowledgeScope`, `human_approval` timeout fields).

### GD-8. Schedules, integrations, playground

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-8a** | **Complete** (Askable) | Schedules CRUD + WM deep-links | `SchedulesPage`; P1X-1 |
| **GD-8b** | **Not started** | Port `/gentic/schedules` | |
| **GD-8c** | **Complete** (Askable) | Integrations connections UI | P1X-5 partial (functional, not tile-first) |
| **GD-8d** | **Not started** | Port `/gentic/integrations` | |
| **GD-8e** | **Complete** (Askable) | Skills catalog | `/askable/admin/skills` |
| **GD-8f** | **Not started** | Port `/gentic/skills` | |
| **GD-8g** | **Not started** | Port `/gentic/playground` | `DashboardPlayground` |

### GD-9. Observability and Gentic-only enhancements

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-9a** | **Not started** | Activity log viewer | `AskbAgentActivityLog`; API at `/api/admin/logs/[agentId]` exists |
| **GD-9b** | **Not started** | Widget analytics dashboard | `AskbWidgetAnalyticsEvent` |
| **GD-9c** | **Not started** | Integration audit log viewer | `IntegrationAuditEvent` |
| **GD-9d** | **Not started** | Integration sync status | `IntegrationSyncState` |
| **GD-9e** | **Not started** | Global search server endpoint | `GET /api/gentic/admin/search?q=` |
| **GD-9f** | **Not started** | System workflow management (`tenantId = genticPlatform`) | Platform-owned `AskableWmDefinition` rows |
| **GD-9g** | **Not started** | Federated audit API + UI | Merge `AskbAgentActivityLog`, `IntegrationAuditEvent`, `AskableWmTransition`, `AskbKnowledgeQueryTrace` — no unified table today |

### GD-10. Security, PII, and compliance surfaces

Legacy `apps/dashboard` routes (`ai-agent/security/*`, `website-agent/security/*`) render **`@repo/ui` components backed by demo data** — not production-ready. Gentic must **reimplement or wire** these to `Askb*` tables.

| Task | Status | Outcome | Notes |
|------|--------|---------|-------|
| **GD-10a** | **Not started** | PII / redaction operator view | Wire to `AskbIngestTransform`, `AskbIngestDeidMapping`, ingest job summaries — **not** `piiData` mock |
| **GD-10b** | **Not started** | Tenant PII policy table (optional) | No table today for regex rules / retention; ingest de-id is pipeline-only |
| **GD-10c** | **Not started** | Audit logs page | Federated query (GD-9g) — **not** `auditData` mock |
| **GD-10d** | **Not started** | RBAC / team page | `AskbUserRole` for `tenantId = gentic` — **not** `WARole` / fallback mock in `RoleBasedAccess.tsx` |
| **GD-10e** | **Not started** | Billing / usage (if in scope) | `TaskBilling` exists; no subscription table; legacy billing UI is mock |
| **GD-10f** | **Not started** | Deprecate mock security pages | Remove or redirect `ai-agent/security/*`, `website-agent/security/*` after Gentic equivalents ship |

---

## Table wiring matrix

### Target `/gentic/*` operator pages — schema vs UI

| Page / capability | Tables exist? | Backend wired (Askable)? | Gentic UI | Gap |
|-------------------|---------------|--------------------------|-----------|-----|
| Auth / team | `User`, `AskbUserRole`, `AskbTenant` | ✅ | ❌ | `tenantId = gentic` login; team invite |
| Agents | `AskbAgent` | ✅ CRUD | ❌ | Unified collections + sources + skills editor |
| Knowledge / collections | `AskbKnowledgeCollection` + ingest pipeline | ✅ ingest; list only | ❌ | Collection CRUD APIs + UI |
| Workflows | `AskableWm*` | ✅ | ❌ | Port + xyflow viewer |
| Schedules | `AskbTaskSchedule` | ✅ | ❌ | Port |
| Integrations | `Integration*` | ✅ connections | ❌ | Port; audit/sync viewers |
| Skills | JSON in `configuration` | ✅ separate page | ❌ | Move to agent detail tab |
| Settings | `AskbSettings`, `UserSettings` | ✅ | ❌ | Theme from AppBar |
| Activity | `AskbAgentActivityLog` | ✅ API | ❌ | Dashboard page |
| Widget analytics | `AskbWidgetAnalyticsEvent` | backend only | ❌ | Dashboard page |
| Query debug | `AskbKnowledgeQueryTrace` | backend only | ❌ | Dashboard page |
| Playground | runtime | ✅ | ❌ | Port |

### Legend

- ✅ Wired in Askable UI today
- 🔧 Needs Gentic-specific adaptation
- ❌ Missing / not implemented
- 📦 Schema change needed

### Core identity and RBAC

| Table | Askable | Gentic Dashboard |
|-------|---------|----------------|
| `User` | ✅ login | ✅ same Supabase flow |
| `AskbTenant` | ✅ per workspace | 🔧 single `gentic` row |
| `AskbUserRole` | ✅ multi-tenant | 🔧 all users → `gentic`; team UI in Settings |
| `AskbSettings` | ✅ model/voice/theme | ✅ + appearance prefs from AppBar |
| `WACompany` / `WAUser` | — | ❌ **Deprecate** |

### Agents

| Table / field | Askable | Gentic |
|---------------|---------|--------|
| `AskbAgent` | ✅ CRUD, wizard | ✅ reuse; `tenantId = gentic` |
| `configuration.knowledgeCollectionId` | ✅ single (wizard) | 📦 extend to `knowledgeCollectionIds: string[]` |
| `knowledgeSourceIds[]` | ✅ API + wizard auto-set | 🔧 **explicit bind/unbind UI** on agent detail (GD-5e) |
| `configuration.skillBindings` | ✅ `/askable/admin/skills` | 🔧 agent detail Skills tab (GD-5f); no `AgentSkillBinding` table |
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
| `AskbKnowledgeQueryTrace` | ❌ no UI | ❌ GD-6g |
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
| `IntegrationSyncState` | backend only | ❌ GD-9d |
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
| `AskbKnowledgeQueryTrace` | ✅ | ❌ | 🔧 GD-6g |
| `AskbAgentSchedulerLog` | ✅ | partial (schedules) | ✅ |
| Unified audit table | ❌ | ❌ | 🔧 federated API (GD-9g) — or query layer only |
| Compliance attestations | ❌ no table | ❌ | ❌ legacy `Compliance.tsx` is mock |
| Legacy `AuditLogs.tsx` | — | — | ❌ **mock** (`auditData`) — do not ship as prod |

### Legacy dashboard stubs (`WA*` / mock UI) — out of scope for Gentic v1

These pages exist under `apps/dashboard` (`ai-agent/*`, `website-agent/*`, `regulatory-compliance/*`) but are **not** part of the `/gentic/*` target. They use `src/lib/db/operations.ts` → `WA*` or hardcoded demo data.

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
├── tenantId = askable-{userId}   → Askable customers
└── tenantId = gentic             → Gentic Dashboard (platform ops)
```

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
| **UI components** | Move operator components to `packages/ui/src/gentic/operator/` over time |
| **CMS** | `askable-dashboard.ts` vs `gentic-dashboard.ts` per app |
| **Auth** | Shared Supabase; different tenant minting in login route |
| **WM / ingest** | Same Workflow Manager + `apps/knowledge-source` |

### Avoiding schema drift

- Any Askable schema change must work for both `askable-*` and `gentic` tenants.
- PR checklist: migration + `gentic` seed update + dashboard wiring if user-facing.
- Shared unit tests in `packages/lib` with parameterized `tenantId`.

---

## Route map (target)

| Page | Route | Component source |
|------|-------|------------------|
| Overview | `/gentic` | `AskableDashboardHome` (simplified) |
| Agents | `/gentic/agents` | `AgentsGrid` |
| Agent detail | `/gentic/agents/[agentId]` | New: tabs Profile \| Collections \| Sources \| Skills \| Activity |
| Create agent | `/gentic/agents/create` | `AgentCreateWizard` |
| Knowledge | `/gentic/knowledge` | `KnowledgeOperationsPage` + collection CRUD |
| Workflows | `/gentic/workflows` | `WorkflowsPage` + `CompiledWorkflowGraph` |
| Schedules | `/gentic/schedules` | `SchedulesPage` |
| Integrations | `/gentic/integrations` | integrations page |
| Skills (catalog) | `/gentic/skills` | skills catalog page (bindings live on agent detail) |
| Playground | `/gentic/playground` | `DashboardPlayground` |
| Settings | `/gentic/settings` | Askable settings + appearance + team |
| Audit (Phase 4+) | `/gentic/security/audit` | Federated audit (GD-9g) — replace mock `AuditLogs` |
| PII (Phase 4+) | `/gentic/security/pii` | Ingest redaction stats (GD-10a) — replace mock `PIIHandling` |
| Login | `/login` | Askable login (gentic tenant) |

All nav and copy: `apps/dashboard/src/cms/gentic-dashboard.ts`.

---

## Implementation phases

| Phase | Scope | Exit criteria |
|-------|-------|---------------|
| **P0 — Foundation** | Auth (`gentic`), **`AuthForm` + form standards**, `/gentic` layout, CMS nav, prod AppBar, **overlay fixes** | Login passes a11y/autofill audit; no xs ThemeSelector overlay; redirect `/gentic` |
| **P1 — Core parity** | Agents, knowledge (with collection CRUD), settings w/ theme | Operator can create agent, collection, crawl site |
| **P2 — Workflows** | Text compile + xyflow preview + schedules | WM author/run with graph visualization |
| **P3 — Full superset** | Integrations, skills, playground | Feature parity with Askable operator |
| **P4 — Gentic+** | Multi-collection agents, query traces, analytics, federated audit, search | Gentic-only enhancements live |
| **P5 — Security surfaces** | PII ingest view, audit federation, RBAC team; deprecate mock pages | No prod reliance on `piiData` / `auditData` |
| **P6 — Cleanup** | `WA*` migration, delete stubs | Single data path via `Askb*` |

---

## Key files to create or modify

| Action | Path |
|--------|------|
| **Create** | `apps/dashboard/docs/Gentic-Dashboard-Build-Plan.md` (this document) |
| **Create** | `apps/dashboard/src/cms/gentic-dashboard.ts` |
| **Create** | `apps/dashboard/src/app/gentic/layout.tsx` |
| **Create** | `apps/dashboard/src/app/gentic/**/page.tsx` (operator pages) |
| **Create** | `apps/dashboard/src/app/api/gentic/admin/**` |
| **Modify** | `apps/dashboard/src/app/api/auth/login/route.ts` → `tenantId: 'gentic'` |
| **Create** | `packages/ui/src/components/auth/AuthForm.tsx` |
| **Create** | `packages/ui/src/components/forms/OutlinedField.tsx` |
| **Modify** | `apps/dashboard/src/app/login/page.tsx` → thin wrapper around `AuthForm` |
| **Modify** | `packages/ui/src/layouts/DashboardLayout.tsx` → prod AppBar + **GD-2f** ThemeSelector fix |
| **Create** | `packages/ui/src/components/workflow/CompiledWorkflowGraph.tsx` |
| **Create** | `packages/lib/src/gentic/admin/` (shared admin helpers) |
| **Create** | `packages/ui/src/gentic/operator/AgentDetailPage.tsx` (collections + sources + skills tabs) |
| **Migration** | `AskbAgent.configuration` → `knowledgeCollectionIds[]` |
| **Deprecate** | `apps/dashboard/src/lib/db/operations.ts`, `WA*` pages |

---

## Risks and decisions

| Topic | Decision / risk | Mitigation |
|-------|-----------------|------------|
| Shared vs duplicated APIs | Prefer colocated `/api/gentic/admin/*` with shared `@repo/lib` helpers | Extract before drift |
| Agent multi-collection | JSON array fastest; join table better for queries | Start JSON; migrate if needed |
| Same Supabase project | Gentic and Askable share auth provider | Separation via `AskbUserRole.tenantId` |
| xyflow licensing | Read-only viewer lower risk than full editor | MIT attribution; no drag-edit in v1 |
| Internal company dashboard | `apps/askable/internal/company-dashboard/*` is separate (lead gen) | Do not merge unless intentional |
| Agent skill bindings | JSON in `configuration` sufficient for v1 | Optional `AskbAgentSkillBinding` table later |
| Mock security UI | `ai-agent/security/*` looks production-ready but uses demo data | GD-10f: deprecate or gate behind dev flag until wired |
| `WA*` migration | May have seed/demo data only | Audit before migration script (GD-4b) |

---

## Exit checklist

- [ ] Gentic user logs in → always `tenantId = gentic`, no workspace switcher
- [ ] Login form: stable **ids**, **autocomplete**, outlined label fix, CMS copy, redirect **`/gentic`**
- [ ] No **ThemeSelector / control overlay** issues on mobile (xs) in prod or debug AppBar
- [ ] Operator forms use shared **`OutlinedField`** with ids (workflows, agents, settings, knowledge)
- [ ] Agent detail: bind/unbind **collections**, **source bindings** (`knowledgeSourceIds`), and **skills** (`skillBindings`)
- [ ] Create/manage multiple knowledge collections; bind crawl/upload sources to each
- [ ] Agent associates with 1+ collections; retrieval respects union/priority
- [ ] Workflow: Markdown compile → xyflow preview → register → run (same tables as Askable)
- [ ] AppBar: search + user menu; no debug theme controls; theme in Settings
- [ ] All operator data in `Askb*` / `AskableWm*`; `WA*` unused
- [ ] New Askable features work on `gentic` tenant without schema forks
- [ ] Shared admin tests parameterized by `tenantId`
- [ ] No production Gentic route serves mock PII/audit/RBAC data from `@repo/ui` demo files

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
