# AGENTS.md — Gentic Starter

This repository (or `apps/gentic-starter` while it still lives in the Gentic monorepo) is the **coding-standard baseline** for a Gentic product that Cursor Cloud Agents will extend.

Read this file before any task. If a request conflicts with these rules, follow this file and note the conflict in the PR.

## Non-negotiable workflow

1. Read [docs/architecture/Gentic-Starter-Architecture.md](./docs/architecture/Gentic-Starter-Architecture.md).
2. If the task is a **major feature** (new user-facing surface, API resource, data model, or integration): copy [docs/templates/feature-design-doc.md](./docs/templates/feature-design-doc.md) into `docs/design-docs/`, fill it in, and link it from [README.md](./README.md) **before** writing product code.
3. Put all visible copy (nav, titles, empty states, errors, test ids) in `src/cms/`.
4. Keep app routes thin. Domain logic lives in `src/lib/`. UI building blocks live in `src/components/ui`. Theming lives in `src/theme` (four styles: dashboard, modern, classic, grayscale).
5. Persist and query data with `tenantId` and `userId`. Use `getDatabaseService()`. Validate tenant ids for reserved-schema and other-app conflicts.
6. **Platform mode auth tables:** when `STARTER_DB_MODE=platform`, Askable `/api/platform/db/ops` only allows logical names `starter-users` | `starter-sessions` | `starter-items` (aliases `users` | `sessions` | `items`). Keep `src/lib/platform/platform-db-service.ts` on those names — never invent product-prefixed names (`crm-users`, etc.) or login will fail.
7. **Demo login:** after `db:migrate`, seed the demo user from env (`NEXT_PUBLIC_DEMO_USER_EMAIL`, `STARTER_DEMO_PASSWORD`, defaults in `.env.example`) via **`hashPassword` from `src/lib/auth/password.ts` only** (never a custom Buffer-salt `scryptSync`). Run `npm run auth:verify-demo`. `ensureDemoUser()` self-heals broken hashes on login, but seed must still use the canonical helper. Login hint is built from `formatDemoLoginHint()` — do not hardcode credentials in CMS.
8. Add or update **unit**, **integration**, and **e2e** tests for the behavior you change. Follow [docs/testing/test-guidelines.md](./docs/testing/test-guidelines.md).
9. Update [docs/progress/progress.md](./docs/progress/progress.md) and [docs/progress/CHANGELOG.md](./docs/progress/CHANGELOG.md).

Do not skip the design doc for a major feature because the prompt asked for “just the code”.

## Stack

- Next.js App Router + TypeScript
- MUI with local `src/theme` (`dashboard` | `modern` | `classic` | `grayscale`; sizing `dense` | `compact` | `comfortable`)
- Local shell UI in `src/components/ui`
- Prisma in this app (`prisma/schema.prisma`, schema `gentic_starter`) — not `@repo/database`
- Vitest unit + integration tests
- Playwright e2e tests

## Layout

```text
src/app/          thin routes and API handlers
src/cms/          all visible copy and stable DOM ids
src/theme/        four theme styles + appearance provider
src/components/ui local layout and primitives
src/components/   page assemblies
src/lib/          domain logic, auth, database service, request scope
prisma/           app-owned Postgres schema gentic_starter
docs/             architecture, design docs, tests, progress
```

## Cursor Cloud specific instructions

- Paid Cursor plan. Connect GitHub (or Origin) at cursor.com/dashboard/integrations.
- Launch from the IDE **Cloud** dropdown or [cursor.com/agents](https://cursor.com/agents). Do not build a custom dashboard.
- Install and run from this app directory when this folder is the repo root. In the Gentic monorepo, `cd apps/gentic-starter` (or `npm run <script> --workspace=gentic-starter`).
- Treat setup as `npm install && npm run db:migrate` (postinstall runs `db:generate`). **Always run `db:migrate` before build/deploy.** `DATABASE_URL` is required; if `DIRECT_URL` is omitted, migrate defaults it to `DATABASE_URL`.
- After migrate in platform mode: bootstrap schema tables if needed and seed demo login from `.env.example` values via platform `starter-users` (or rely on `ensureDemoUser` only if platform table names stay `starter-*`).
- After install + migrate, verify with `npm run test:unit && npm run test:integration`. Run `npm run test:e2e` when the change is user-facing.
- Put secrets in the Cloud Agents Secrets tab, not in git. Copy `.env.example` locally. Default `STARTER_DB_MODE=memory` — hosted platform is optional.
- Optional Cursor Cloud Agents config ships in-app as `.cursor/environment.json` and `.cursor/rules/` (not a private machine symlink). Setup notes: [docs/cloud-agents/setup.md](./docs/cloud-agents/setup.md). Contributors can ignore `.cursor` if they are not using Cloud Agents.
- Work on a separate branch and open a PR. Do not commit `.env`, credentials, or `node_modules`.

## Commands

```bash
npm install && npm run db:migrate
npm run dev              # http://localhost:3020
npm run db:generate
npm run db:migrate
npm run test:unit
npm run test:integration
npm run test:e2e
npm run typecheck
```
