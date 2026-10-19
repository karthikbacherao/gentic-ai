# F3 — Health and observability baseline

## A) Introduction and scope

Cloud Agents need a cheap, authenticated-free signal that the app process is up. Health is that signal. It also versions the running binary so e2e and ops can assert they hit the expected app.

### Scope

In scope:

- `GET /api/health` returning `{ status, product, version, timestamp }`;
- Overview card that displays health;
- Unit, integration, and e2e coverage.

Out of scope:

- Deep dependency checks (database, Redis);
- Metrics/tracing exporters;
- Authenticated operator health.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| F1 App shell | Internal | Overview card |
| `APP_VERSION` | Internal | Aligns with `docs/progress/VERSION.md` |

## C) Core design

### C1. Liveness only

#### Design choice
Health does not inspect the items store or external systems.

#### Rationale
v0.1 has no durable dependencies. A failing store must not look like a dead process.

### C2. Version in the payload

#### Design choice
`version` is `APP_VERSION` from `src/lib/constants.ts`, kept in sync with `package.json` and `docs/progress/VERSION.md`.

#### Rationale
Agents and CI can assert they are testing the intended release.

## D) Design specifications

### D1. Data

No stored records.

### D2. APIs

`GET /api/health` → 200 `{ status: "ok", product: "gentic-starter", version, dbMode, timestamp }`.

### D3. UI

Overview `StatCard` bound to `#starter-health-status`.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | payload shape | `src/__tests__/unit/api/health-route.test.ts` |
| Integration | `ST-IT-HEALTH-001` | `src/__tests__/integration/health/health-api.integration.test.ts` |
| E2E | `ST-E2E-001`, `ST-E2E-003` | `e2e/overview.spec.ts`, `e2e/health.spec.ts` |

## E) Rollout and progress

Ships in v0.1.0. `dbMode` was added in v0.2.0 (F5). A live Prisma ping remains a later design doc.
