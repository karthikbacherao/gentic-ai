# Migration `20260515120000_wm_w12_w13_registration_source`

## Summary

Adds nullable **`registrationSource`** (`VARCHAR(256)`) to **`askable_wm_definitions`** and **`askable_wm_instances`** for **W12** (audit on system-class paths) and **W13** (owning-component labels, e.g. `agent-mem`, `workflow-manager-dashboard`).

## Risk / impact

- **Low** — new nullable columns; no backfill required.
- **Behavioural (opt-in):** When **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** is set on Workflow Manager, **`POST /api/v1/definitions`** with **`workflowClass: SYSTEM`** requires header **`X-WM-System-Registration`**, and **`POST /api/v1/instances`** for SYSTEM definitions requires the same header plus body **`registrationSource`**. When the secret is **unset**, legacy behaviour is unchanged (no extra gate).

## SQL (review)

See `migrations/20260515120000_wm_w12_w13_registration_source/migration.sql`.

Optional diff check:

```bash
cd packages/database && npx prisma migrate diff \
  --from-migrations prisma/migrations \
  --to-schema-datamodel prisma/schema.prisma \
  --script
```
