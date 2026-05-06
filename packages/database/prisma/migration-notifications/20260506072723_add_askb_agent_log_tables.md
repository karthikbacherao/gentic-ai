# Migration Notice: 20260506072723_add_askb_agent_log_tables

## Summary
- Adds `AskbAgentActivityLog` for per-event activity tracking by tenant/user/agent.
- Adds `AskbAgentSchedulerLog` for scheduled run tracking by tenant/user/agent.
- Adds supporting indexes for admin log query paths by `tenantId`, `userId`,
  `agentId`, and time/status dimensions.

## Details
- Affected tables:
  - `AskbAgentActivityLog` (new)
  - `AskbAgentSchedulerLog` (new)
- New columns:
  - `AskbAgentActivityLog`:
    - `id`, `tenantId`, `userId`, `agentId`, `sessionId`, `eventType`,
      `payload`, `createdAt`, `updatedAt`
  - `AskbAgentSchedulerLog`:
    - `id`, `tenantId`, `userId`, `agentId`, `scheduleType`, `status`, `runAt`,
      `payload`, `createdAt`, `updatedAt`
- New indexes:
  - `AskbAgentActivityLog_tenantId_idx`
  - `AskbAgentActivityLog_userId_idx`
  - `AskbAgentActivityLog_agentId_idx`
  - `AskbAgentActivityLog_eventType_idx`
  - `AskbAgentActivityLog_createdAt_idx`
  - `AskbAgentSchedulerLog_tenantId_idx`
  - `AskbAgentSchedulerLog_userId_idx`
  - `AskbAgentSchedulerLog_agentId_idx`
  - `AskbAgentSchedulerLog_status_idx`
  - `AskbAgentSchedulerLog_runAt_idx`
  - `AskbAgentSchedulerLog_createdAt_idx`

## Data Considerations
- Backfill strategy:
  - None required. Both tables are newly created and start empty.
- Seed data:
  - No seed rows added in this migration.
  - Admin logs UI supports stub fallback when DB rows are empty.

## Risk & Rollback
- Risk level: low
- Potential issues:
  - Increased write volume on logs tables over time.
  - Query performance if future filters diverge from current indexes.
- Rollback plan:
  - Revert by dropping `AskbAgentActivityLog` and `AskbAgentSchedulerLog`.
  - If data is already in use, snapshot/export before rollback.

## Diff SQL (`check_this.sql`)

Generated via:

```bash
npx prisma migrate diff --from-schema-datamodel prisma/schema.prisma --to-migrations prisma/migrations --script > check_this.sql
```

- File target: `packages/database/check_this.sql`
- Current status:
  - Migration was created and applied successfully with
    `db:migrate:dev -- --name add-askb-agent-log-tables`.
  - `migrate diff` requires a valid `--shadow-database-url` for this repo setup.
  - In the current environment, generating `check_this.sql` is still pending
    until a reachable shadow DB URL is provided for the command.
- Key DDL excerpts from migration:
  - `CREATE TABLE "AskbAgentActivityLog" (...)`
  - `CREATE TABLE "AskbAgentSchedulerLog" (...)`
  - 11 indexes created for tenant/user/agent/status/time filters.

