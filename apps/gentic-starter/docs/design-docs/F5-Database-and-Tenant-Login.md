# F5 — Database service and tenant-scoped login

## A) Introduction and scope

Gentic Starter must persist data and authenticate operators without colliding with other products on a shared Postgres instance. This feature adds an app-owned Prisma schema, a database service reached from env configuration, tenant-id conflict checks, and tenant-scoped login.

### Scope

In scope:

- Prisma models in schema `gentic_starter` (`users`, `sessions`, `items`);
- `DatabaseService` with `memory` and `prisma` backends, selected by `STARTER_DB_MODE` / `DATABASE_URL`;
- tenant id validation that rejects reserved Postgres schemas and other-app identities;
- login / signup / logout / session APIs and a `/login` page outside the dashboard shell;
- items CRUD through the database service, scoped by `tenantId` + `userId`.

Out of scope:

- OAuth, SSO, or magic links;
- per-customer dynamic Prisma schemas (row-level `tenantId` remains the customer boundary);
- applying migrations to the shared Gentic staging `public` schema;
- operator billing or RBAC beyond a `role` string on the user row.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| Architecture spec | Internal | Tenancy and extraction rules |
| F2 items | Internal | Domain resource now stored via `DatabaseService` |
| F3 health | Internal | Payload includes `dbMode` |
| F4 local UI kit | Internal | Login page and shell logout |
| Postgres + Prisma | External | App-owned schema `gentic_starter` |

## C) Core design

### C1. App schema isolation, row-level customer isolation

#### Design choice

This app maps to **one** Postgres schema, `gentic_starter`, declared in `prisma/schema.prisma`. Every row still has `tenantId` and `userId`. Other Gentic apps keep using `public` (or their own schemas).

#### Rationale

Prisma’s `schemas` array is static. A dedicated schema isolates table names from Askable/Dashboard. Customer isolation does not require a schema per login; `tenantId` on the row is enough and stays portable when the app is extracted.

### C2. Tenant ids are validated for conflicts

#### Design choice

`validateTenantId` requires `^[a-z][a-z0-9-]{1,62}$`, rejects reserved Postgres schemas (`public`, `pg_*`, `information_schema`, `prisma`, …) and other-app ids (`askable`, `dashboard`, `gentic`, `workflow-manager`, …), and maps hyphens to underscores for the schema name. The configured app tenant must match `STARTER_PG_SCHEMA`.

#### Rationale

A tenant id that mapped to `public` or `askable` would collide with another product. Fail closed at login and API scope resolution.

### C3. Database service from env, not ad-hoc Prisma calls

#### Design choice

Routes and auth call `getDatabaseService()`. Mode is `STARTER_DB_MODE` (`memory` | `prisma`), defaulting to `prisma` when `DATABASE_URL` is set and `memory` otherwise. Tests and Playwright force `memory`. The memory tables live on `globalThis` so Next.js route compilation does not wipe sessions.

#### Rationale

Cloud Agents and CI can run without Postgres. Operators enable Prisma with env vars. Domain code does not branch on Prisma vs memory.

### C4. Session-first request scope

#### Design choice

`resolveRequestScope` prefers the `gentic_starter_session` cookie. In production, missing sessions fail closed. In development/test, `x-tenant-id` / `x-user-id` remain available for route-handler tests.

#### Rationale

Cookies are not spoofable from the browser the way headers are. Header fallback keeps the existing integration tests and local scripts working.

## D) Design specifications

### D1. Data

| Model | Isolation | Notes |
|-------|-----------|-------|
| `StarterUser` | unique `(tenantId, email)` and `(tenantId, userId)` | Password is scrypt (`salt:hash`) |
| `StarterSession` | `tenantId` + `userId`; FK to user pk | HttpOnly cookie, 7-day TTL |
| `StarterItem` | `tenantId` + `userId` | No FK to users so memory/prisma stay aligned |

Demo user: tenant from `NEXT_PUBLIC_APP_TENANT_ID` (default `gentic-starter`), email/password/userId from `NEXT_PUBLIC_DEMO_USER_*` and `STARTER_DEMO_PASSWORD` (defaults in `.env.example`: `demo@example.com` / `demo-password` / `starter-demo-user`).

### D2. APIs

| Method | Path | Success | Errors |
|--------|------|---------|--------|
| POST | `/api/auth/login` | `{ user }` + session cookie | 400 reserved/invalid tenant, 401 credentials |
| POST | `/api/auth/signup` | 201 `{ user }` + session cookie | 400 validation, 409 exists |
| POST | `/api/auth/logout` | `{ ok: true }` | — |
| GET | `/api/auth/session` | `{ user }` | 401 |
| GET | `/api/health` | includes `dbMode` | — |
| * | `/api/items` | unchanged shapes | tenant from session (or headers in non-prod) |

Env:

- `DATABASE_URL` / `DIRECT_URL`
- `STARTER_PG_SCHEMA` (must be `gentic_starter` unless Prisma schema is also changed)
- `STARTER_DB_MODE`
- `NEXT_PUBLIC_APP_TENANT_ID`
- `STARTER_DEMO_PASSWORD`

### D3. UI

- `/login` is outside `DashboardLayout`. Copy and ids live in `starterLoginPage` / `starterIds.login`.
- Authenticated pages live under `src/app/(app)` and render `StarterShell`.
- Sign out is `#starter-logout` in the side menu.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | tenant conflict, password hash, async items service | `src/__tests__/unit/lib/*` |
| Integration | `ST-IT-AUTH-001`–`004`, existing items cases | `src/__tests__/integration/auth` |
| E2E | login gate `ST-E2E-005`; existing flows after `loginAsDemo` | `e2e/` |

## E) Rollout and progress

Ships in v0.2.0.

- Do **not** run `prisma migrate` against the shared Gentic staging database unless an operator explicitly asks. The SQL only creates schema `gentic_starter`.
- Local/Cloud Agents: `STARTER_DB_MODE=memory` (default in `.env.example`).
- Prisma path: copy `.env.example`, set `STARTER_DB_MODE=prisma` and `DATABASE_URL`, then `npm run db:generate && npm run db:migrate && npm run db:seed`.
