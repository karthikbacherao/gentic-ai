# Migration Notice: 20260513180000_askable_wm_phase1_tables

## Summary

- Introduces **Askable Workflow Manager** durable tables: versioned **definitions**, **instances**, and append-only **transitions** (distinct from legacy `Workflow` / `WorkflowStep` models).
- Adds PostgreSQL enums `AskableWmWorkflowClass`, `AskableWmDefinitionStatus`, `AskableWmInstanceStatus`.

## Details

- **Affected tables (mapped names):**
  - `askable_wm_definitions` — `AskableWmDefinition`
  - `askable_wm_instances` — `AskableWmInstance`
  - `askable_wm_transitions` — `AskableWmTransition`
- **Constraints / indexes:** composite unique `(tenantId, definitionKey, definitionVersion)` on definitions; instance FK to definition on that composite; `(instanceId, seq)` unique on transitions; tenant/status and idempotency indexes on instances.

## Data Considerations

- **Backfill:** none; new tables start empty.
- **Seed:** optional sample definitions can be added later under `packages/database/prisma/seed.ts` for staging demos.

## Risk & Rollback

- **Risk:** low for existing apps (additive schema only).
- **Rollback:** drop the three tables and enum types in reverse dependency order (transitions → instances → definitions → types) only if no production data depends on them.

## Review artifact

- Optional local check (per repo Prisma migration skill):

```bash
cd packages/database && npx prisma migrate diff \
  --from-schema-datamodel prisma/schema.prisma \
  --to-migrations prisma/migrations \
  --script
```

Use output to confirm migration folder matches the datamodel before applying to shared staging.

## Follow-up migration

- **`20260514051350_wm_phase1_tables`** — renames FK + indexes to match Prisma defaults after the initial WM DDL landed. See `migration-notifications/20260514051350_wm_phase1_tables.md`.
