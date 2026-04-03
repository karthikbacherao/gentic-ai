# [Feature complete] AS-PERF-2-1 — Redis caching layer (v0.3.0)

**Audience:** DEV / internal (may be adapted for stakeholders without technical detail).

## Summary

The platform can now use a **Redis-backed cache** for selected database reads (Askable agent and related configuration, plus dashboard knowledge agents) to reduce latency and database load on high-traffic paths. Cache behavior is **optional** and activates only when a **TCP Redis URL** is configured for the shared database client.

## Deliverables

- Workspace package wrapping **prisma-extension-redis** with TTLs, stale-while-revalidate, and **cascade invalidation** after writes.
- **Shared Prisma client** updated to apply caching when enabled.
- **Design documentation** with options comparison, query-point recommendations, and operational notes.
- **Unit tests** for invalidation mapping; test log stored under the release test-results path.

## Where to look

- Design: `rlse/v0.3.0/design-docs/feature-as-perf-2-1-redis-cache-design.md`
- Implementation: `packages/prisma-extension-redis/`, `packages/database/prisma/prisma.ts`
- Test output: `apps/askable/test-results/v0.3.0/as-perf-2-1/unit.log`

## Release / version

Part of **v0.3.0** (see `rlse/v0.3.0/rlse-doc.md`).

## Follow-ups

- Configure **TCP Redis** (`REDIS_URL` or `PRISMA_REDIS_URL`) in each deployment that should use caching; ensure Redis supports **JSON** commands used by the extension.
- Set `PRISMA_REDIS_CACHE=false` if you need to disable Prisma-side caching without removing Redis for other features.
