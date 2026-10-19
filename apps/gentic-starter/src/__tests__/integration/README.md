# Integration tests — Gentic Starter

Tests in this folder call Next.js route handlers with `NextRequest`, covering API contracts and tenant isolation without a browser.

## Layout

- `health/` — process health (`ST-IT-HEALTH-*`)
- `items/` — tenant-scoped items CRUD (`ST-IT-ITEMS-*`)
- `auth/` — tenant-scoped login (`ST-IT-AUTH-*`)

## Conventions

- File names: `*.integration.test.ts`
- Case ids match [integration-test-plan.md](../../../../docs/testing/integration-test-plan.md)
- Reset the memory database in `beforeEach`
- Never leak data across tenantIds

## Run

```bash
npm run test:integration
```
