# F2 — Tenant-scoped items

## A) Introduction and scope

Items are the sample domain resource. They teach Cloud Agents how Gentic apps model data (`tenantId`, `userId`), validate writes, expose App Router APIs, and cover the test pyramid.

### Scope

In scope:

- database-backed item service with Zod validation;
- `GET`/`POST /api/items` and `PATCH`/`DELETE /api/items/[id]`;
- Items page with CMS copy and stable ids;
- tenant isolation tests at unit and integration layers, plus an e2e create flow.

Out of scope:

- OAuth / SSO (later design doc);
- sharing items across tenants.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| F1 App shell | Internal | Layout, CMS pattern |
| Architecture spec | Internal | Tenancy rules |
| Local UI kit | Internal | `PageHeader`, `StatusChip` (`src/components/ui`) |

## C) Core design

### C1. Service owns validation; store owns isolation

#### Design choice
`src/lib/items/service.ts` validates with Zod. Persistence goes through `getDatabaseService()` (memory or Prisma). `store.ts` only resets the memory backend in tests.

#### Rationale
Route handlers stay thin (Dashboard/Askable style). Switching `STARTER_DB_MODE` does not change the service API.

### C2. Explicit request scope

#### Design choice
`resolveRequestScope` prefers the session cookie, then `x-tenant-id` / `x-user-id` in non-production. Unknown or reserved tenant ids return 400.

#### Rationale
Matches the platform rule that table data is retrievable by tenant and user, and fails closed on foreign or colliding tenants.

### C3. CMS-driven page, not inline copy

#### Design choice
The items form and empty/error strings come from `starterItemsPage` and `starterIds`.

#### Rationale
E2E tests and agents share one id catalog.

## D) Design specifications

### D1. Data

| Field | Notes |
|-------|-------|
| `id` | `item_` + UUID |
| `tenantId` | required |
| `userId` | required |
| `title` | trimmed, 1–120 chars |
| `status` | `open` \| `done` |
| `createdAt` / `updatedAt` | ISO timestamps |

### D2. APIs

| Method | Path | Success | Errors |
|--------|------|---------|--------|
| GET | `/api/items` | `{ items }` | 400 invalid tenant |
| POST | `/api/items` | 201 `{ item }` | 400 validation / JSON |
| PATCH | `/api/items/[id]` | `{ item }` | 400, 404 other tenant or missing |
| DELETE | `/api/items/[id]` | `{ ok: true }` | 400, 404 |

### D3. UI

Route `/items` → `StarterItemsPage`. Add form uses `#starter-item-title` and `#starter-item-submit`.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | create/list isolation, validation, update/delete | `src/__tests__/unit/lib/items-service.test.ts` |
| Integration | `ST-IT-ITEMS-001`–`004` | `src/__tests__/integration/items/items-api.integration.test.ts` |
| E2E | `ST-E2E-002` create item | `e2e/items.spec.ts` |

## E) Rollout and progress

Ships in v0.1.0. Persistence through the database service (memory/Prisma) is specified in [F5](./F5-Database-and-Tenant-Login.md).
