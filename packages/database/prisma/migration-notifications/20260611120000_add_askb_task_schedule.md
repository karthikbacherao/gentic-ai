# Migration: 20260611120000_add_askb_task_schedule

## Summary

Adds **`AskbTaskSchedule`** for durable tenant workflow schedules (P1X-1 / Wave 3). Supports one-time **`runAt`** and recurring **`cronExpression`** rows with **`nextRunAt`** for DB-backed scheduler ticks.

## Risk / impact

- **Low** — new table only; no changes to existing rows.
- Enables product schedules to replace env-only **`WORKFLOW_MANAGER_SCHEDULER_JOBS_JSON`** for tenant workflows.

## Deploy notes

Apply migration before deploying askable Wave 3 (schedules API + voice workflow tools).

```sql
-- packages/database/prisma/migrations/20260611120000_add_askb_task_schedule/migration.sql
```
