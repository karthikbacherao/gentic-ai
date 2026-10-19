# Test specification — v0.2.0

| Field | Value |
|-------|-------|
| Product | Gentic Starter |
| Version | 0.2.0 |
| Status | Active |

## Objectives

1. Prove the template boots and reports health (including `dbMode`).
2. Prove items are tenant-scoped and validated through the database service.
3. Prove tenant-scoped login gates the shell and rejects conflicting tenant ids.
4. Prove overview and items UI are reachable with stable CMS ids so Cloud Agents can extend them.

## Environments

- Unit/integration: Node (Vitest), `STARTER_DB_MODE=memory`, no Postgres.
- E2E: Playwright Chromium against `next dev` on port 3020 (or `PLAYWRIGHT_TEST_BASE_URL`) with memory mode.

## Quality gates

A change is not done until:

- `npm run test:unit` passes;
- `npm run test:integration` passes if APIs or stores changed;
- `npm run test:e2e` passes if UI, auth, or health changed;
- new major features have a design doc and README link.

## Traceability

| Requirement | Tests |
|-------------|-------|
| Health payload | unit health route, ST-IT-HEALTH-001, ST-E2E-003 |
| Overview shell | CMS unit, ST-E2E-001 |
| Item CRUD + isolation | items service unit, ST-IT-ITEMS-001–004, ST-E2E-002 |
| Tenant conflict checks | ST-U-TENANT-003, ST-IT-AUTH-002 |
| Login gate | ST-IT-AUTH-001–003, ST-E2E-005 |
| Four theme styles | ST-U-THEME-001–003, ST-E2E-004 |
