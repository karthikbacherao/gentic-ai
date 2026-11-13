# Migration: at-rest encryption auth fields

**Id:** `20261113120000_at_rest_encryption_auth`  
**App:** `apps/startup-studio`  
**Schema:** `gentic_startup_studio`

## Summary

- Add `users.emailHash` and `waitlist.emailHash` (unique with `tenantId`).
- Replace `sessions.token` with `sessions.tokenHash` (existing sessions deleted → force re-login).
- Drop unique constraints on plaintext `email`.

## Risk / impact

- **All active dashboard sessions are invalidated** on apply.
- Existing emails remain plaintext until `scripts/backfill-at-rest-encryption.ts` runs with `LAUNCHOS_DATA_ENCRYPTION=on` and blind-index key.
- Pre-backfill `emailHash` values are `sha256(lower(email))`. After enabling the blind-index key, re-run auth backfill to upgrade hashes to HMAC.

## Backfill / cleanup

1. Apply migration (`npm run db:migrate` in `apps/startup-studio`).
2. Set `LAUNCHOS_DATA_KEK`, `LAUNCHOS_DATA_BLIND_INDEX_KEY`, `LAUNCHOS_DATA_ENCRYPTION=on`.
3. Run `npx tsx scripts/backfill-at-rest-encryption.ts` (encrypts payloads + upgrades email hashes/ciphertext).
4. Set `LAUNCHOS_DATA_ENCRYPTION_POLICY=fail-closed` after plaintext remaining = 0.

## Staging note

Dev and staging share the same Postgres. Coordinate before applying.
