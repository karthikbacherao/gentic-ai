# Unit test plan — v0.2.0

Framework: Vitest (`vitest.config.mts`). Files: `src/__tests__/unit/**/*.test.ts`.

| ID | Area | Assertion |
|----|------|-----------|
| ST-U-CMS-001 | CMS | Nav paths are `/`, `/items`, `/settings`; login and e2e ids stable |
| ST-U-TENANT-001 | Tenancy | `gentic-starter` and `gentic-{userId}` accepted by helper |
| ST-U-TENANT-002 | Tenancy | Headers `x-tenant-id` / `x-user-id` win when no session |
| ST-U-TENANT-003 | Tenancy | Reserved ids (`askable`, `public`, `gentic-dashboard`) rejected; schema mismatch fails |
| ST-U-HEALTH-001 | Health | `GET` handler returns `ok`, product, version, `dbMode` |
| ST-U-ITEMS-001 | Items | Create trims title and sets `open` |
| ST-U-ITEMS-002 | Items | List does not leak other tenants |
| ST-U-ITEMS-003 | Items | Empty title throws |
| ST-U-ITEMS-004 | Items | Update/delete no-op for the wrong tenant |
| ST-U-AUTH-001 | Auth | scrypt verify accepts the matching password only |
| ST-U-THEME-001 | Theme | Registry exposes dashboard, modern, classic, grayscale |
| ST-U-THEME-002 | Theme | Each style has a distinct primary color |
| ST-U-THEME-003 | Theme | Sizing changes spacing; unknown ids rejected |

Run: `npm run test:unit`.
