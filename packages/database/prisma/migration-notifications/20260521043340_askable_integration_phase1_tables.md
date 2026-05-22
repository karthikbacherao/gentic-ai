# Migration Notice: 20260521043340_askable_integration_phase1_tables

## Summary

- Adds **Askable Integrations Phase 1** tables: connections (GCP SM refs + `authType`), normalized profiles + per-op configs, sync cursors, changelog facts, and dedicated audit events.
- Introduces enums: `IntegrationAuthType`, `IntegrationConnectionStatus`, `IntegrationChangelogSource`, `IntegrationChangelogChangeType`, `IntegrationAuditOutcome`, `IntegrationSecretBackend`.
- **`askable_integration_connections.secretBackend`** (H12, default `GCP_SECRET_MANAGER`) is created in this migration.

## Details

- **Affected tables (mapped names):**
  - `askable_integration_connections` — `IntegrationConnection`
  - `askable_integration_profiles` — `IntegrationProfile` (1:1 per `connectionId`)
  - `askable_integration_profile_op_configs` — `IntegrationProfileOpConfig`
  - `askable_integration_sync_states` — `IntegrationSyncState`
  - `askable_integration_changelog_facts` — `IntegrationChangelogFact`
  - `askable_integration_audit_events` — `IntegrationAuditEvent`
- **Design reference:** `apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Design-Specification.md` (§3, §1.7).

## Data Considerations

- **Backfill:** none; new tables start empty.
- **Seed:** optional staging fixtures can be added under `packages/database/prisma/seed.ts` when **H8** Admin demos need sample connections.

## Risk & Rollback

- **Risk:** low (additive schema only).
- **Rollback:** drop child tables → connections → enum types in reverse FK order if no production data exists.

## Review artifact

```bash
cd packages/database && npx dotenv-cli -e .env.development -- npx prisma migrate diff \
  --from-schema-datamodel prisma/schema.prisma \
  --to-migrations prisma/migrations \
  --script
```
