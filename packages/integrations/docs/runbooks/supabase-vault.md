# Supabase Vault — tenant integration keys (H12)

**Backend:** `INTEGRATION_SECRET_BACKEND=supabase_vault`

## Prerequisites

- Postgres with [**Supabase Vault**](https://supabase.com/docs/guides/database/vault) (`vault` schema, `vault.decrypted_secrets` view).
- Integration workers and Admin API use a DB role that may call `vault.create_secret` / `vault.update_secret` and read `vault.decrypted_secrets` — **not** exposed to browser or tenant JWTs.

## Pointer shape

| Column | Vault usage |
|--------|-------------|
| `secretBackend` | `SUPABASE_VAULT` |
| `secretResourceName` | Vault secret **uuid** |
| `secretVersion` | Rotation generation marker (timestamp string) |

## Validate-on-save / rotation / soft delete

Same operator flows as [secrets-gcp-sm.md](./secrets-gcp-sm.md):

1. Validate-on-save vendor ping before Vault write.
2. **Replace key** → `vault.update_secret` + DB pointer update.
3. **Soft delete** → `IntegrationConnectionInactiveError` before decrypt; Vault secret retained per compliance.

## Environment

| Variable | Value |
|----------|--------|
| `INTEGRATION_SECRET_BACKEND` | `supabase_vault` |
| `DATABASE_URL` | Service-role Postgres URL with Vault access |

## Backend mismatch

If a connection row has `secretBackend=GCP_SECRET_MANAGER` but env is `supabase_vault` (or the reverse), runners return **`INTEGRATION_SECRET_BACKEND_MISMATCH`** — fix env or recreate connection on the correct backend.

## Regression tests

```bash
cd packages/integrations && npm test
```

- `src/credentials/supabase-vault.test.ts`
- `src/credentials/credentials-lifecycle.test.ts` (Vault section)
- `src/credentials/credentials-backend-mismatch.test.ts`
