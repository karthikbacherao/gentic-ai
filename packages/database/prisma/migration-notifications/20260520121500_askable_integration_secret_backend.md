# Migration: `20260520121500_askable_integration_secret_backend`

## Summary

Adds **`secretBackend`** to **`askable_integration_connections`** so each row records whether its opaque ref points at **GCP Secret Manager** or **Supabase Vault** (H12).

## Risk / impact

- **Low** for existing rows: default **`GCP_SECRET_MANAGER`** preserves current behavior.
- Application code **fails closed** if env `INTEGRATION_SECRET_BACKEND` disagrees with row backend.

## Deploy notes

1. Apply migration before deploying `@repo/integrations` with H12.
2. Run `npx prisma generate` in `packages/database`.
3. Supabase Vault path: enable `vault` extension and set `INTEGRATION_SECRET_BACKEND=supabase_vault` on workers + Admin.

## SQL

See `migrations/20260520121500_askable_integration_secret_backend/migration.sql`.
