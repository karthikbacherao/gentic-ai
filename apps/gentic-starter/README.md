# Gentic Starter

Base template for a **new Gentic app** that you extract as its own git repository and hand to [Cursor Cloud Agents](https://cursor.com/docs/cloud-agent). It follows the same coding standards as Askable and the Gentic Dashboard: Next.js App Router, MUI, local theming (four styles), CMS-driven copy, tenant-scoped data, a design doc per major feature, and unit / integration / e2e tests.

**Current version:** [0.2.0](./docs/progress/VERSION.md) · **Progress:** [docs/progress/progress.md](./docs/progress/progress.md)

Cloud Agents must follow **[AGENTS.md](./AGENTS.md)** on every task. You launch them from this IDE (agent input → **Cloud**) or [cursor.com/agents](https://cursor.com/agents) — you do not build a custom dashboard.

---

## Documentation

### Architecture

| Document | Description |
|----------|-------------|
| [Architecture spec](./docs/architecture/Gentic-Starter-Architecture.md) | Layers, tenancy, UI contract, testing, out of scope |

### Design docs

Each major feature has its own design doc. Copy [the template](./docs/templates/feature-design-doc.md) before implementing a new one, then add a row here.

| Feature | Document |
|---------|----------|
| App shell, CMS, theming | [F1](./docs/design-docs/F1-App-Shell-CMS-and-Theming.md) |
| Tenant-scoped items | [F2](./docs/design-docs/F2-Tenant-Scoped-Items.md) |
| Health and observability | [F3](./docs/design-docs/F3-Health-and-Observability.md) |
| Local theming and shell UI | [F4](./docs/design-docs/F4-Local-Theming-and-Shell-UI.md) |
| Database service and tenant login | [F5](./docs/design-docs/F5-Database-and-Tenant-Login.md) |
| Gentic platform API (shared) | [Platform API](./docs/platform/Gentic-Platform-API.md) |

### Version and progress

| Document | Description |
|----------|-------------|
| [VERSION](./docs/progress/VERSION.md) | Current version (keep in sync with `package.json`) |
| [Progress](./docs/progress/progress.md) | Feature status by version |
| [Changelog](./docs/progress/CHANGELOG.md) | Shipped work |

### Testing

| Document | Description |
|----------|-------------|
| [Test guidelines](./docs/testing/test-guidelines.md) | Pyramid, when to add tests, commands |
| [Test spec v0.1](./docs/testing/test-spec-v0.1.md) | Quality gates and traceability |
| [Unit test plan](./docs/testing/unit-test-plan.md) | ST-U cases |
| [Integration test plan](./docs/testing/integration-test-plan.md) | ST-IT cases |
| [E2E test plan](./docs/testing/e2e-test-plan.md) | ST-E2E cases |

### Cloud Agents

| Document | Description |
|----------|-------------|
| [Setup](./docs/cloud-agents/setup.md) | Connect the repo and launch from the IDE |
| [Extract standalone repo](./docs/cloud-agents/extraction.md) | Copy this app out of the monorepo |

---

## What is included

- Operator-style shell with Overview, Items, and Settings
- Four theme styles (dashboard, modern, classic, grayscale) plus dense/compact/comfortable spacing
- CMS in `src/cms/starter.ts` (nav, copy, stable test ids)
- Tenant-scoped login (`/login`) and items CRUD through a database service
- Prisma schema `gentic_starter` for isolation from other apps on a shared Postgres
- Vitest unit + integration tests, Playwright e2e
- `.cursor/rules/` and `.cursor/environment.json` so Cloud Agents inherit the contract

Local-first default: `STARTER_DB_MODE=memory` (see `.env.example`). Demo tenant / email / password come from `NEXT_PUBLIC_APP_TENANT_ID`, `NEXT_PUBLIC_DEMO_USER_*`, and `STARTER_DEMO_PASSWORD` (defaults: `gentic-starter` / `demo@example.com` / `demo-password`). Tests use memory mode and do not need Postgres.

**Optional production path:** extracted apps can call the [Gentic platform API](./docs/platform/Gentic-Platform-API.md) with a tenant access token (`gpt_*`) instead of a local `DATABASE_URL` — not required for first run.

---

## Run locally

From this directory (or `apps/gentic-starter` in the monorepo, after root `npm install`):

```bash
npm install          # monorepo: run from repository root instead
cp .env.example .env.local
npm run dev          # http://localhost:3020
```

Memory mode is the default in `.env.example`. To use Postgres (schema `gentic_starter` only — not `public`):

```bash
# in .env.local
STARTER_DB_MODE=prisma
DATABASE_URL=postgresql://USER:PASSWORD@HOST:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/postgres
npm run db:generate
npm run db:migrate
npm run db:seed
```

Use `DIRECT_URL` (session port 5432) for migrate/seed. Use `DATABASE_URL` (pooler) for the running app.

Do not run starter migrations against the shared Gentic staging `public` schema unless an operator explicitly asks.

For Postgres, put `DATABASE_URL` in `.env` or `.env.local`. Prisma CLI reads `.env` automatically; `npm run db:seed` loads both files via `scripts/load-env.mjs`.

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm run typecheck
```

---

## Agent contract (short)

1. Read architecture.
2. Major feature → design doc + README link **first**.
3. Copy in `src/cms/`. Logic in `src/lib/`. Reuse `src/components/ui` and `src/theme`.
4. `tenantId` + `userId` on data.
5. Unit, integration, and e2e as required by the test guidelines.
6. Update progress + changelog.
