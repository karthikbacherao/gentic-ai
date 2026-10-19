# Migration Notice: 20260819100000_init_gentic_starter

## Summary
- Create Postgres schema `gentic_starter` so this app does not share tables with Askable/Dashboard on a common database.
- Add tenant-scoped `users`, `sessions`, and `items` tables.

## Details
- Affected schemas: `gentic_starter` (new)
- New tables: `users`, `sessions`, `items`
- Isolation: schema-level (other apps) + `tenantId`/`userId` row-level (customers)

## Data Considerations
- No backfill. Demo user is created by `npm run db:seed` when `STARTER_DB_MODE=prisma`.
- Memory mode (`STARTER_DB_MODE=memory`) does not apply this SQL.

## Risk & Rollback
- Risk level: low (new schema, no changes to `public`)
- Rollback: `DROP SCHEMA IF EXISTS gentic_starter CASCADE;`

## Apply

```bash
cd apps/gentic-starter
npx prisma migrate deploy
# or apply prisma/migrations/20260819100000_init_gentic_starter/migration.sql
```

Do not apply this against the shared Gentic staging `public` schema, and do not run it against production without reviewing `DATABASE_URL`. This migration only creates `gentic_starter`.
