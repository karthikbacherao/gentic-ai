# Gentic Starter — Architecture

| Version | Status | Last updated |
|---------|--------|--------------|
| 0.2.0 | Current | August 2026 |

## Purpose

Gentic Starter is a **product template**, not a customer-facing Gentic product. It exists so a new repo can be extracted, connected to Cursor Cloud Agents, and extended without re-deriving Askable and Dashboard conventions.

Askable is the voice-led product. Dashboard is the operator console. This app copies their **engineering contract**: Next.js App Router, MUI, CMS-driven copy, tenant-scoped data, design docs per major feature, and a three-layer test pyramid. Theming, shell UI, and Prisma schema are **vendored** in this app so extraction does not require `packages/ui`, `packages/themes`, or `packages/database`.

## System context

```text
Cursor Cloud Agent  -->  this repo (branch + PR)
                              |
                              v
                     Next.js app (port 3020)
                     /login
                     /  /items  /settings
                     /api/health  /api/auth/*  /api/items
                              |
                              v
                     DatabaseService (env-selected)
                       memory  |  Prisma → Postgres schema gentic_starter
```

Extract by copying `apps/gentic-starter/` to a new repo root (see [cloud-agents/extraction.md](../cloud-agents/extraction.md)). No workspace packages are required.

## Layering

| Layer | Location | Responsibility |
|-------|----------|----------------|
| Routes | `src/app` | App Router pages and route handlers only |
| CMS | `src/cms` | Navigation, copy, stable DOM ids |
| Theme | `src/theme` | Four styles + sizing + color scheme |
| UI kit | `src/components/ui` | Layout, headers, chips, cards |
| Assemblies | `src/components` | Page UI using the local UI kit |
| Domain | `src/lib` | Auth, DB service, validation, tenancy |
| Prisma | `prisma/` | App-owned schema `gentic_starter` |
| Docs | `docs/` | Architecture, design, tests, progress |

Keep routes thin. Reuse `src/components/ui` before adding new primitives. Put visible copy in `src/cms`. Access data only through `getDatabaseService()`.

## Tenancy

- Default app tenant: `gentic-starter` (`NEXT_PUBLIC_APP_TENANT_ID`).
- That tenant maps to Postgres schema `gentic_starter` (`STARTER_PG_SCHEMA`). Changing the schema name also requires changing `prisma/schema.prisma`.
- Customer rows inside the schema still use `tenantId` + `userId`.
- Tenant ids are validated for format, reserved Postgres schemas, and conflicts with other Gentic apps (`askable`, `dashboard`, …). See [F5](../design-docs/F5-Database-and-Tenant-Login.md).
- APIs resolve scope from the session cookie first. In non-production, `x-tenant-id` / `x-user-id` (then query params) remain as a test/script fallback.
- List/get/update/delete must not cross tenants.

## UI and theming

- Root layout wraps `AppThemeProvider` (`src/theme`) only. Login is unauthenticated.
- Authenticated pages use `src/app/(app)` + local `DashboardLayout`.
- Page headers and cards use `src/components/ui` (`PageHeader`, `OnboardingStepCard`, `StatCard`, `StatusChip`).
- Four styles: **dashboard**, **modern**, **classic**, **grayscale** (`src/theme/styles`).
- Spacing: `dense`, `compact`, `comfortable`.
- Light / dark / system via MUI `useColorScheme` and `InitColorSchemeScript`.

See [F4](../design-docs/F4-Local-Theming-and-Shell-UI.md).

## Persistence and login

- `STARTER_DB_MODE=memory` for tests, Cloud Agents, and local work without Postgres.
- `STARTER_DB_MODE=prisma` (or a set `DATABASE_URL`) uses this app’s Prisma client, not `@repo/database`.
- Demo login: env-driven (`NEXT_PUBLIC_DEMO_USER_*` / `STARTER_DEMO_PASSWORD`; defaults in `.env.example`).
- Do not apply starter migrations to `public`. Do not run migrate against shared staging unless an operator asks.

See [F5](../design-docs/F5-Database-and-Tenant-Login.md).

## Testing

| Layer | Tool | Location |
|-------|------|----------|
| Unit | Vitest | `src/__tests__/unit` |
| Integration | Vitest + route handlers | `src/__tests__/integration` |
| E2E | Playwright | `e2e/` |

Guidelines: [../testing/test-guidelines.md](../testing/test-guidelines.md).

## Out of scope for v0.2

- OAuth / SSO
- Askable voice/widget runtime
- Operator billing, knowledge, and workflow consoles
- Custom Cloud Agent dashboards (use the Cursor IDE or cursor.com/agents)
