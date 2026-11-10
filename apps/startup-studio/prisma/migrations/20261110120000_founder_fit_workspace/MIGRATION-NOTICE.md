# Migration Notice: 20261110120000_founder_fit_workspace

## Summary
- Adds tenant-scoped dashboard auth (`users`, `sessions`) for LaunchOS Founder Fit.
- Adds stage progress, artifacts, uploads, and workspace fact/event tables for agent-readable memory.

## Details
- Affected schema: `gentic_startup_studio`
- New tables: `users`, `sessions`, `founder_stage_progress`, `founder_stage_artifact`, `founder_upload`, `founder_workspace_fact`, `founder_workspace_event`
- Multi-tenancy: every row includes `tenantId`; authenticated tables also include `userId`

## Data Considerations
- Backfill: none — greenfield tables
- Seed: demo user `demo@gentic.in` / `demo-password` + bootstrap `founder_fit=active` progress rows

## Risk & Rollback
- Risk level: low (additive)
- Rollback: drop the seven new tables (do not drop waitlist/events)

## Diff SQL
- See `migration.sql` in this folder
