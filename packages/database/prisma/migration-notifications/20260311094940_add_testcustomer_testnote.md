# Migration Notice: 20260311094940_add_testcustomer_testnote

## Summary
- Adds a new optional note-style column to the `TESTCustomer` table to support test-only metadata.
- Intended as a safe test migration for validating the staging → production flow and Prisma tooling.

## Details
- Migration folder: `20260311094940_add_testcustomer_testnote`
- Affected table: `TESTCustomer`
- New column (logical intent):
  - `testNote` (string, nullable) used only for non-critical test data

## Data Considerations
- Existing `TESTCustomer` records:
  - The new column is nullable, so no backfill is required.
  - All existing rows remain valid; the column will be `NULL` until explicitly populated.
- New records:
  - Application and seed logic can safely ignore this column or set sample values as needed.

## Risk & Rollback
- Risk level: **low**
  - This is an additive schema change on a non-critical test table.
  - No constraints or indexes are added on the new column.
- Potential issues:
  - None expected beyond normal migration execution time.
- Rollback plan:
  - Create a follow-up migration that drops the column once testing is complete.
  - Alternatively, restore from a DB backup if this change must be removed immediately.

## Diff SQL (`check_this.sql`)

Generated via (staging environment):

```bash
npx dotenv -e .env.development -- sh -lc '
  npx prisma migrate diff \
    --from-schema-datamodel prisma/schema.prisma \
    --to-migrations prisma/migrations \
    --shadow-database-url "$SHADOW_DATABASE_URL" \
    --script > check_this.sql
'
```

- File: `packages/database/prisma/check_this.sql`
- For this migration, the most recent diff after applying the migration is:
  - `-- This is an empty migration.`
  - This confirms that `schema.prisma` and the applied migrations (including `20260311094940_add_testcustomer_testnote`) are now in sync.

