# Migration: add User.appProduct

Adds optional `appProduct` on `User` to distinguish Gentic Dashboard (`gentic-dashboard`) vs Askable (`askable`) provisioning while sharing the same Supabase auth project.

## Impact

- Nullable column; no backfill required for existing users.
- Dashboard login sets `appProduct` on **create** only; Askable login sets `askable` on create.

## Deploy

Apply with standard Prisma migrate deploy after merging.
