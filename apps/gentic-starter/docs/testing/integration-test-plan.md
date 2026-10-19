# Integration test plan — v0.2.0

Framework: Vitest (`vitest.integration.config.mts`). Files: `*.integration.test.ts`. Style matches Dashboard playground route tests: import the App Router handler and call it with `NextRequest`.

| ID | Area | Assertion |
|----|------|-----------|
| ST-IT-HEALTH-001 | Health | 200 `{ status: "ok", product: "gentic-starter", dbMode: "memory" }` |
| ST-IT-ITEMS-001 | Items | POST creates; GET lists for the same tenant |
| ST-IT-ITEMS-002 | Items | GET with another `x-tenant-id` returns zero items |
| ST-IT-ITEMS-003 | Items | POST empty title → 400 `validation_error` |
| ST-IT-ITEMS-004 | Items | PATCH then DELETE; second DELETE → 404 |
| ST-IT-AUTH-001 | Auth | Demo login for `gentic-starter` sets session cookie |
| ST-IT-AUTH-002 | Auth | Login with reserved tenant `askable` → 400 |
| ST-IT-AUTH-003 | Auth | Cookie scopes items; logout invalidates session |
| ST-IT-AUTH-004 | Auth | Signup unique per tenant; same email allowed on another tenant |

Setup: `src/test-utils/setup-integration-tests.ts` forces `STARTER_DB_MODE=memory`. Tests must `resetItemsStoreForTests()` / `resetMemoryDatabaseForTests()` in `beforeEach`.

Run: `npm run test:integration`.
