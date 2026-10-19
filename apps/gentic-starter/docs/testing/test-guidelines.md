# Test guidelines

These rules apply to every Cloud Agent task. Details and case catalogs live in the sibling plans.

## Pyramid

| Layer | Tool | What it proves | Speed |
|-------|------|----------------|-------|
| Unit | Vitest | Functions, validation, tenant helpers, CMS shape | Fast, default |
| Integration | Vitest + route handlers | HTTP contracts, isolation, error codes | Medium |
| E2E | Playwright | Critical user paths in the browser | Slow, few cases |

Do not replace a unit test with an e2e test. Do not skip a layer because the change “looks small”.

## When to add which test

- **Pure logic changed** (`src/lib`, CMS): unit test.
- **API route or service boundary changed**: integration test with `NextRequest`, case id `ST-IT-…`.
- **User-visible flow changed**: Playwright spec using CMS ids, case id `ST-E2E-…`.
- **Data stored**: assert a second tenant cannot read or mutate the record.

## Conventions

- Unit files: `src/__tests__/unit/**/*.test.ts`
- Integration files: `src/__tests__/integration/**/*.integration.test.ts`
- E2E files: `e2e/*.spec.ts`
- Reset the memory database in `beforeEach` (`resetMemoryDatabaseForTests`).
- Prefer CMS `starterIds` over brittle CSS class selectors.
- Coverage target for domain logic: 70% lines on `src/lib` (same threshold as Askable Vitest config).

## Commands

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:all
```

In the Gentic monorepo, run them from `apps/gentic-starter` or with `--workspace=gentic-starter`.

## Related

- [test-spec-v0.1.md](./test-spec-v0.1.md)
- [unit-test-plan.md](./unit-test-plan.md)
- [integration-test-plan.md](./integration-test-plan.md)
- [e2e-test-plan.md](./e2e-test-plan.md)
- Askable: `apps/askable/src/__tests__/integration/README.md`
- Dashboard: `apps/dashboard/e2e/login.spec.ts`
