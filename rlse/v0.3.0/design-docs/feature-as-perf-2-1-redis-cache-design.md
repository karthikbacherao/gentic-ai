# Design: AS-PERF-2-1 — Redis caching layer (Prisma + prisma-extension-redis)

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** ✅ **Complete (implemented)** — tracked for v0.3.0 release; behaviour is opt-in via deployment configuration.

---

## Summary

We integrated the community **`prisma-extension-redis`** package behind a workspace wrapper **`@repo/prisma-extension-redis`**, wired into **`@repo/database`** when `REDIS_URL` or `PRISMA_REDIS_URL` is set (TCP `redis://` / `rediss://`). Auto-cache applies only to a small allowlist of Prisma models (Askable + dashboard hot reads), with **7-day TTL and 30-second stale-while-revalidate (SWR)** for **`AskbAgent`** to match hot widget/voice/telephony paths. A second Prisma extension runs **after** successful writes and **SCAN+UNLINK** invalidates cache keys for the mutated model plus **cascaded** related models (e.g. `AskbWebsite` → also clears `AskbAgent` and `AskbDiscoveredUrl` patterns). Caching is disabled when `PRISMA_REDIS_CACHE=false` so Upstash REST-only envs do not accidentally enable TCP.

---

## Considerations

| Option | Pros | Cons |
|--------|------|------|
| **A. Next.js `unstable_cache` only** | No Redis infra; simple | Not shared across instances; no SWR at Redis layer |
| **B. Upstash REST (`@upstash/redis`) for cache values** | Same vendor as existing quota usage | `prisma-extension-redis` requires **iovalkey** (TCP); not HTTP |
| **C. `prisma-extension-redis` (chosen)** | Automatic keys for reads; TTL+SWR; invalidation hooks | Requires **Redis JSON** commands + TCP URL; two TCP connections (cache + invalidation) acceptable |
| **D. Manual `get/set` in `getAgentConfigBySiteId` only** | Minimal surface | Duplicated logic; misses other `findMany`/`findFirst` call sites |

**Constraints:** Prisma client runs on Node (not Edge); Redis must support **`JSON.SET` / `JSON.GET`** (Redis Stack / Dragonfly / Upstash Redis with JSON). **Raw SQL** (`$executeRaw`) does not flow through model `$allOperations` the same way — bypasses automatic invalidation; document and avoid for cached models or add manual purge.

---

## Design choice and rationale

| Topic | Decision | Rationale |
|-------|------------|-----------|
| **Where cache lives** | `@repo/prisma-extension-redis` + `packages/database/prisma/prisma.ts` | Single import path for all apps (`@repo/database`) |
| **Enable switch** | `REDIS_URL` / `PRISMA_REDIS_URL` + optional `PRISMA_REDIS_CACHE=false` | Opt-in; avoids breaking dev without TCP Redis |
| **Hot agent config** | `AskbAgent` TTL **604800s (7d)**, SWR **86400s (1d)** | Aligns with connection/widget/voice hot paths; SWR hides refresh latency |
| **Invalidation** | Post-mutation `unlinkPatterns` on `prisma:<Model>:*` | Matches hashed auto-keys from prisma-extension-redis |
| **Cascading** | Map: website → agents + discovered URLs; knowledge source → agents | Agents derive from tenant/site/KS context |
| **Dashboard** | `WAAgent`, `WAKnowledgeSource` shorter TTLs | Editor updates should propagate faster than 7d |

---

## Query / call sites and cache recommendations

**Legend:** **SWR** = stale window after TTL (serve stale while revalidating in background, per prisma-extension-redis). **Strategy** = auto-cache via extension for listed Prisma models only.

| # | Call path / entry | Prisma / data | Cache strategy | TTL | SWR | Revalidation notes |
|---|-------------------|---------------|----------------|-----|-----|-------------------|
| 1 | `getAgentConfigBySiteId` (`agentConfig.ts`) | `AskbAgent` `findUnique` / `findMany` | Auto | 7d | 30s | `AskbAgent` write; cascade from `AskbWebsite` / `AskbKnowledgeSource` |
| 2 | `POST /api/askable/widget-session` | Same via #1 | Auto | 7d | 30s | Origin validation uses cached row |
| 3 | `POST /api/voice/proxy` | `getAgentConfigBySiteId` | Auto | 7d | 30s | Same as #1 |
| 4 | `GET/POST` Exotel routes (`get-vapi-url`, `handoff-config`) | `getAgentConfigBySiteId` | Auto | 7d | 30s | Same |
| 5 | WS `exotel-handler` (phone connect) | `getAgentConfigBySiteId` | Auto | 7d | 30s | Same |
| 6 | `POST /api/widget/analytics` | `getAgentConfigBySiteId` + writes analytics | Reads: auto; analytics writes uncached models | 7d / N/A | 30s / — | Analytics model not auto-cached |
| 7 | `POST /api/conversations/summarize` | `getAgentConfigBySiteId` | Auto | 7d | 30s | Same |
| 8 | `summary-email-options.ts` | `getAgentConfigBySiteId` | Auto | 7d | 30s | Same |
| 9 | `DatabaseService` list/read (`askb-*` tables) | `findMany` / `findFirst` on mapped models | Auto for allowlisted models | Per-model (see `redisConfig.ts`) | Per-model | Any `create/update/...` on same model triggers SCAN invalidation |
| 10 | Dashboard WA APIs (via `DatabaseService` / Prisma) | `WAAgent`, `WAKnowledgeSource` | Auto | 1h / 30m | 30s / 30s | Writes invalidate `WAAgent` / `WAKnowledgeSource` patterns |
| 11 | `AskbSettings` / roles (`hasPermission`) | `AskbUserRole`, `AskbSettings` | Auto | 15m / 5m | 30s / 30s | Invalidates on role/settings mutation |

**Constants** (seconds) are defined in `packages/prisma-extension-redis/src/redisConfig.ts` (`TTL_*`, `SWR_*`).

---

## Cascading invalidation map

| Source mutation model | Invalidated key patterns |
|------------------------|---------------------------|
| `AskbWebsite` | `prisma:askbWebsite:*`, `prisma:askbAgent:*`, `prisma:askbDiscoveredUrl:*` |
| `AskbKnowledgeSource` | `prisma:askbKnowledgeSource:*`, `prisma:askbAgent:*` |
| `AskbAgent` | `prisma:askbAgent:*` |
| `AskbSettings` | `prisma:askbSettings:*` |
| `AskbUserRole` | `prisma:askbUserRole:*` |
| `AskbDiscoveredUrl` | `prisma:askbDiscoveredUrl:*` |
| `WAAgent` | `prisma:waAgent:*` |
| `WAKnowledgeSource` | `prisma:waKnowledgeSource:*` |

---

## Environment variables

| Variable | Purpose |
|----------|---------|
| `REDIS_URL` or `PRISMA_REDIS_URL` | TCP Redis URL for Prisma cache + invalidation |
| `PRISMA_REDIS_CACHE` | Set to `false` to disable Prisma Redis caching |

---

## References

- `packages/prisma-extension-redis/` — wrapper, TTLs, cascade map, invalidation extension  
- `packages/database/prisma/prisma.ts` — applies extensions when enabled  
- `apps/askable/src/lib/redis.ts` — existing **Upstash REST** usage (quota); unchanged  
