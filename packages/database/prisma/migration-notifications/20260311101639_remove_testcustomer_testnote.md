# Migration Notice: 20260311101639_remove_testcustomer_testnote

## Summary
- Removes the temporary `testNote` column from the `TESTCustomer` table.
- This is the clean-up migration corresponding to the earlier test-only column addition.

## Details
- Migration folder: `20260311101639_remove_testcustomer_testnote`
- Affected table: `TESTCustomer`
- Dropped column:
  - `testNote` (string, nullable) that was previously added only for testing the migration flow.

## Data Considerations
- Any data stored in `TESTCustomer.testNote` will be **dropped** by this migration.
- This column was intended solely for testing; no production-critical data should rely on it.
- Staging and production should both have had this column only briefly, between the add/remove test migrations.

## Risk & Rollback
- Risk level: **low**
  - Column is being removed from a test table; it is not used by core application flows.
- Potential issues:
  - If the application code or seeds still reference `testNote`, those paths will fail after this migration.
- Rollback plan:
  - Re-introduce the column via a new migration (or re-apply the original `add_testcustomer_testnote` migration) if needed.
  - Restore from a database backup taken before this migration if any unexpected data loss is discovered.

## Diff SQL (`check_this.sql` / `deploy_production.sql`)

Staging/schema diff (sanity check):

```bash
cd packages/database
npx dotenv -e .env.development -- sh -lc '
  npx prisma migrate diff \
    --from-schema-datamodel prisma/schema.prisma \
    --to-migrations prisma/migrations \
    --shadow-database-url "$SHADOW_DATABASE_URL" \
    --script > check_this.sql
'
```

- File: `packages/database/prisma/check_this.sql`
- After applying this migration, the diff shows:
  - `-- This is an empty migration.`
  - This confirms `schema.prisma` and `prisma/migrations` are in sync.

Production diff (what was applied on deploy):

```bash
cd packages/database
npx dotenv -e .env.production -- sh -lc '
  npx prisma migrate diff \
    --from-url "$DIRECT_URL" \
    --to-migrations prisma/migrations \
    --shadow-database-url "$SHADOW_DATABASE_URL" \
    --script > deploy_production.sql
'
```

- File: `packages/database/prisma/deploy_production.sql`
- This script represents the exact DDL applied to production, including dropping the `testNote` column from `TESTCustomer`.

