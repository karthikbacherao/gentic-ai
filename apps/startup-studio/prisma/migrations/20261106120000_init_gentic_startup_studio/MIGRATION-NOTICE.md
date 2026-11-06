# Migration Notice: 20261106120000_init_gentic_startup_studio

## Summary
- Creates dedicated Postgres schema `gentic_startup_studio` for the LaunchOS experimentation landing page.
- Adds `waitlist` table for priority-access email capture + 3-question qualifier survey.
- Adds `events` table for anonymous funnel analytics (CTA clicks, section views, survey steps).

## Details
- Affected tables: `gentic_startup_studio.waitlist`, `gentic_startup_studio.events` (new)
- New columns: all (initial schema)
- New indexes: unique `(tenantId, email)` on waitlist; funnel indexes on both tables
- Multi-tenancy: every row includes `tenantId` (default app tenant `gentic-startup-studio`)

## Data Considerations
- Backfill strategy: N/A — greenfield tables
- Seed data: sample waitlist rows covering each survey option combo + sample funnel events

## Risk & Rollback
- Risk level: low
- Potential issues: none expected (new isolated schema)
- Rollback plan: `DROP SCHEMA "gentic_startup_studio" CASCADE;`

## Diff SQL
- Generated migration: `prisma/migrations/20261106120000_init_gentic_startup_studio/migration.sql`
