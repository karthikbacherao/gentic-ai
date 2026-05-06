# B1 Task B — Activity and Scheduler Logs Design

## Introduction

This design defines Task B row 3 implementation for Askable admin: activity and
scheduler logs visibility for operators.

## Scope

In scope:

- activity log view across all users and filtered `userId`;
- scheduler log view across all users and filtered `userId`;
- DB-first reads with stub fallback for incomplete pipelines;
- admin routes for local testing and authenticated usage.

Out of scope:

- final analytics pipeline and long-term historical aggregation;
- alerting and anomaly detection.

## Routes

- `apps/askable/src/app/admin/logs/[agent-id]/page.tsx`
- `apps/askable/src/app/api/admin/agents/route.ts`
- `apps/askable/src/app/api/admin/logs/[agentId]/route.ts`

## Data contracts

Activity row fields:

- `id`, `agentId`, `userId`, `eventType`, `sessionId`, `createdAt`

Scheduler row fields:

- `id`, `agentId`, `userId`, `scheduleType`, `status`, `runAt`, `createdAt`

## DB wiring

DB access is implemented directly in API routes via Prisma (same pattern as
`/api/create-agent`), not through `dbOperation` service wrappers.

Prisma models:

- `AskbAgentActivityLog`
- `AskbAgentSchedulerLog`

## Fallback behavior

When auth is not available or DB reads return empty/error:

- show deterministic stub activity and scheduler records;
- mark rows with `source: stub` in UI;
- keep filter behavior consistent in local mode.

## UI behavior

- filter controls:
  - `agentId` (`all` default)
  - optional `userId`
- two tables:
  - Activity logs
  - Scheduler logs
- source chip indicates refreshed/loading status.

## Acceptance criteria

- admins can view activity logs for all users and filtered `userId`;
- admins can view scheduler logs for all users and filtered `userId`;
- DB query path is wired; stubs appear only on fallback conditions;
- page is usable in localhost via `/admin/logs/[agent-id]` (use `all` for all
  agents).

