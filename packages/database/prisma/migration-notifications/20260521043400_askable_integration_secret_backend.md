# Migration: `20260521043400_askable_integration_secret_backend`

## Summary

Idempotent **`secretBackend`** on **`askable_integration_connections`** (H12). Fresh installs get the column from **`20260521043340_askable_integration_phase1_tables`**; this migration covers databases that applied phase1 before the reorder.

## Risk / impact

- **Low**: `ADD COLUMN IF NOT EXISTS` with default **`GCP_SECRET_MANAGER`**.

## Deploy notes

If **`20260520121500_askable_integration_secret_backend`** failed in `_prisma_migrations`, run:

```bash
cd packages/database
dotenv -e .env.production -- npx prisma migrate resolve --rolled-back 20260520121500_askable_integration_secret_backend
dotenv -e .env.production -- npx prisma migrate deploy
```

Then `npx prisma generate`.
