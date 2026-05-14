# Migration Notice: 20260514120000_wm_w1_instance_checkpoint_fields

## Summary

Adds optional **`checkpointRef`** and **`checkpointUpdatedAt`** on **`askable_wm_instances`** for **W1** durable checkpoint handoff (large crawl / long-running jobs store payloads in the data plane; WM holds a reference only).

## Details

- **Columns:** nullable `TEXT` + nullable `TIMESTAMP(3)`; no backfill required.
- **Risk:** low (additive only).

## Review artifact

```bash
cd packages/database && DIRECT_URL="$DATABASE_URL" npx prisma migrate diff \
  --from-schema-datamodel prisma/schema.prisma \
  --to-migrations prisma/migrations \
  --script
```
