# `@repo/prisma-extension-redis`

Repo-local wrapper around [`prisma-extension-redis`](https://github.com/yxx4c/prisma-extension-redis) (Redis / Dragonfly JSON cache for Prisma) plus **opinionated auto-cache allowlists**, **post-write invalidation**, and **targeted uncache** for hot paths where a full `SCAN` is too heavy or flaky.

The shared Prisma client in `@repo/database` applies this stack when Redis caching is enabled (see [Environment](#environment)).

---

## What this package does

| Layer | Role |
|--------|------|
| **`createRedisExtension`** | Auto-caches configured read operations (`findUnique`, `findMany`, …) with per-model TTL and stale-while-revalidate (SWR). |
| **`createCascadeInvalidationExtension`** | After successful writes, **`SCAN` + `UNLINK`** cache keys for the mutated model and related models (cascade map). |
| **`uncacheOptionsForModel`** | Builds precise `uncache` payloads for models that **opt out** of cascade `SCAN` (see [`REDIS_SKIP_INVALIDATION`](#redis_skip_invalidation--uncacheoptionsformodel)). |

Extension order in `extendPrismaWithRedisCache` matters: **inner** = cache extension (reads/writes keys), **outer** = invalidation (runs after mutations complete).

---

## Environment

| Variable | Effect |
|----------|--------|
| `REDIS_URL` or `PRISMA_REDIS_URL` | TCP URL (`redis://` / `rediss://`). If unset or empty, `@repo/database` does not wrap the client with this stack. |
| `PRISMA_REDIS_CACHE=false` | Disables Prisma Redis caching while env vars may still exist for other tools (e.g. Upstash REST). |

`isRedisCacheEnabled()` and `getRedisUrlForPrisma()` implement this contract.

---

## Auto-cache allowlist (`models.ts`)

- **`REDIS_CACHED_MODELS`** — PascalCase delegate names that **may** be auto-cached. Only these get TTL/SWR entries in `buildAutoCacheConfig()`.
- **`ALL_PRISMA_MODEL_NAMES`** — Full list of models in the shared schema. **Keep in sync** with `packages/database/prisma/schema.prisma` when tables are added or renamed.
- **`EXCLUDED_FROM_AUTO_CACHE`** — Derived as “all schema models minus `REDIS_CACHED_MODELS`”. Passed to prisma-extension-redis as `excludedModels` so everything else is explicitly excluded.

Per-model TTL/SWR live in `redisConfig.ts` (e.g. `AskbAgent` uses a long TTL for hot widget/voice paths). JSON cache type and key shape (`prefix`, `delimiter`, `CacheCase.CAMEL_CASE`) are configured in `buildCacheConfig()`.

---

## Cascade invalidation (`cascadeInvalidation.ts`)

After a mutation, `invalidationPatternsForMutation(model)` returns Redis **`MATCH`** patterns such as `prisma:askbAgent:*` for each target in the cascade.

### `MUTATION_INVALIDATION_CASCADE`

Logical dependency map: e.g. updating **`AskbWebsite`** invalidates cache patterns for **`AskbWebsite`**, **`AskbAgent`**, and **`AskbDiscoveredUrl`**, because those reads may embed website-derived data.

Mutations on models **not** in this map produce **no** cascade patterns (empty array).

### `cacheKeyPatternForModel`

Auto-cache keys use a **camelCased** segment for the model name (e.g. `AskbAgent` → `askbAgent`, `WAKnowledgeSource` → `waKnowledgeSource`). `cacheKeyPatternForModel` mirrors the same rules as lodash-style camelCase used by prisma-extension-redis so `SCAN` patterns align with stored keys.

Model names coming from Prisma’s extension may vary in casing (`askbAgent` vs `AskbAgent`); cascade lookup is **case-insensitive**.

### `invalidateCachePatterns`

Uses prisma-extension-redis’s `unlinkPatterns` (**`SCAN` + batched `UNLINK`**). **Fails open**: errors are logged; the originating DB mutation still succeeds.

---

## `REDIS_SKIP_INVALIDATION` and `uncacheOptionsForModel`

Some models are cached with **many distinct keys** per row (different `select` / `include` → different auto-cache hashes). A single broad `prisma:askbAgent:*` invalidation:

- Can be **expensive** (large keyspaces).
- Can be **racy** with high write/read concurrency depending on `SCAN` behavior.

For those models we **skip** the cascade extension’s `SCAN` entirely and require **call-site `uncache`** using keys that match what prisma-extension-redis would have used.

### `REDIS_SKIP_INVALIDATION`

Const list of delegate model names (PascalCase). If a model is listed here:

1. **`createCascadeInvalidationExtension`** returns immediately after writes on that model — **no** automatic `invalidateCachePatterns`.
2. **`uncacheOptionsForModel`** is **allowed** to build `uncache` options only for models in this list; otherwise it **throws** (prevents accidental manual uncache for models that still rely on cascade `SCAN`).

### Using `uncacheOptionsForModel`

Pass the **same extended Prisma client** you use for queries (the one from `extendPrismaWithRedisCache`), plus:

- `model` — e.g. `'AskbAgent'`
- `id` — string primary key for `findUnique({ where: { id } })`
- optional `findUniqueArgsVariants` — extra `findUnique` **argument objects** for each distinct auto-cached shape you use in the app (e.g. the same `select` as your GET handler). Each variant produces a **separate** auto-cache key because prisma-extension-redis hashes the **full** `args`.

If the client was built **without** the Redis extension (no `getAutoKey` / `getKey`), the helper returns **`{}`** so spreads on mutations are harmless in dev.

**Example (conceptual):**

```ts
await prisma.askbAgent.update({
  where: { id },
  data: { /* … */ },
  ...uncacheOptionsForModel(prisma, {
    model: 'AskbAgent',
    id,
    findUniqueArgsVariants: [{ where: { id }, select: ASKB_AGENT_GET_SELECT }],
  }),
});
```

---

## How cache keys work (upstream `prisma-extension-redis`)

These are **deterministic string builders**, not “search Redis for every key containing field X.”

### `getKey`

Builds **one exact key** from `params` (and optional `model` / `operation`) by concatenating `camelCase(key):camelCase(value)` segments with the configured delimiter. Same inputs → same key.

### `getAutoKey`

Delegates to `getKey` with a param whose value is **`object-code`’s hash of the full query `args`** (with `cache` stripped). Any change to `where`, `select`, `include`, etc. changes the hash → **a different key**. That is why `findUniqueArgsVariants` must list every cached query shape you care to invalidate.

### `getKeyPattern` / globs

`getKeyPattern` can emit strings containing `*` / `?` (and `{ glob: '*' }` injects a wildcard segment). With `uncache: { hasPattern: true }`, prisma-extension-redis uses **`SCAN`** against those patterns. This package’s **`uncacheOptionsForModel`** uses **`hasPattern: false`** and only exact keys.

---

## Public API

Re-exports are defined in `src/index.ts`. Notable entries:

- **`extendPrismaWithRedisCache`**, **`createRedisClient`**, **`isRedisCacheEnabled`**, **`getRedisUrlForPrisma`**
- **`createRedisExtension`**, **`buildCacheConfig`**, **`buildAutoCacheConfig`**, TTL/SWR constants
- **`createCascadeInvalidationExtension`** (usually composed via `extendPrismaWithRedisCache`, not used alone in apps)
- **`cacheKeyPatternForModel`**, **`invalidateCachePatterns`**, **`invalidationPatternsForMutation`**, **`MUTATION_INVALIDATION_CASCADE`**, **`shouldRunInvalidation`**
- **`REDIS_CACHED_MODELS`**, **`ALL_PRISMA_MODEL_NAMES`**, **`EXCLUDED_FROM_AUTO_CACHE`**, **`REDIS_SKIP_INVALIDATION`**, **`isModelInRedisSkipInvalidationList`**
- **`uncacheOptionsForModel`** and its types

---

## Checklists for maintainers

### Add a model to auto-cache

1. Add the PascalCase name to **`REDIS_CACHED_MODELS`** and **`ALL_PRISMA_MODEL_NAMES`** (if new in schema).
2. Add a `{ model, ttl, stale }` entry in **`buildAutoCacheConfig()`** in `redisConfig.ts`.
3. Extend **`MUTATION_INVALIDATION_CASCADE`** if other caches should invalidate when this model changes.

### Opt a model out of cascade `SCAN` (manual uncache only)

1. Add the model to **`REDIS_SKIP_INVALIDATION`**.
2. On **every** write path (`update`, `upsert`, `create`, `delete`, …) that must refresh reads, spread **`uncacheOptionsForModel(prisma, { model, id, findUniqueArgsVariants? })`**.
3. List **all** auto-cached `findUnique` (and similar) argument shapes that should be cleared via **`findUniqueArgsVariants`**.

### Tests

- Package unit tests: `npm test` in `packages/prisma-extension-redis`.
- Askable regression: agent Redis cache test exercises skip-list + `uncacheOptionsForModel` (requires DB + Redis).

---

## Current limitations (invalidation)

These are constraints of the current design and upstream behavior; they are not bugs in isolation, but they affect how you should use the stack.

| Area | Limitation |
|------|-------------|
| **Cascade `SCAN`** | Invalidation uses **`SCAN` + `MATCH`** over broad prefixes (`prisma:<modelCamel>:*`). That is **O(keyspace)** relative to matching keys and can add latency under large namespaces or hot traffic. |
| **Upstream `unlinkPatterns`** | The prisma-extension-redis helper streams `SCAN` and issues **`UNLINK` in batches**. Under extreme concurrency, races between “delete” and “re-cache after read” are still possible; **TTL + SWR** mask some staleness but do not guarantee linearizability. |
| **Fail-open errors** | `invalidateCachePatterns` **swallows errors** and logs. A failed invalidation means readers may see **stale JSON** until TTL expiry or a later successful invalidation. |
| **Manual cascade map** | `MUTATION_INVALIDATION_CASCADE` is **hand-maintained**. If product logic adds a new read dependency (e.g. a new join path), the map can **drift** until someone updates it. |
| **Models outside the map** | Mutations on models **not** listed in `MUTATION_INVALIDATION_CASCADE` get **no** automatic cascade patterns (empty `invalidationPatternsForMutation`). Only explicit `uncache` (or TTL) applies if you add it. |
| **`REDIS_SKIP_INVALIDATION` foot-gun** | Skipping cascade **requires** `uncacheOptionsForModel` on **every** write path that should refresh cached reads. **Missing one route** leaves stale cache for that row/shape. |
| **`findUniqueArgsVariants` drift** | Auto-cache keys hash **full** `args`. Any new `findUnique` shape (different `select` / `include` / `where`) needs a matching variant (or a stale key can remain). There is **no compile-time check** today. |
| **`uncacheOptionsForModel` shape** | The helper is oriented around **string `id`** and `findUnique`-style args. Composite or non-`id` unique lookups need **custom** `uncache` at the call site. |
| **Non-Prisma writers** | Writes that bypass Prisma (raw SQL, another service, admin scripts without the extended client) **do not** run this extension; cache can stay stale until TTL or a manual flush. |
| **Dev / no Redis helpers** | If the Prisma client is created **without** the Redis extension, `uncacheOptionsForModel` returns **`{}`**. Local misconfiguration against a **shared** Redis could theoretically leave stale keys (rare, but worth knowing). |
| **Cluster / sharding** | This stack assumes a **single Redis** (or Dragonfly) endpoint suitable for **`SCAN`**. Multi-shard Redis Cluster semantics for pattern deletes are **not** validated here. |

---

## Feature backlog (planned work)

| Item | Description | Status |
|------|-------------|--------|
| **Harden batched `SCAN` + `UNLINK`** | Replace or wrap upstream `unlinkPatterns` so each batch is **fully awaited**, errors are visible in metrics, and behavior under load is audited (optional strict mode). | Not started |
| **Observability** | Counters / histograms for invalidation duration, `SCAN` iterations, failures, and optional Prisma cache hit/miss hooks for production debugging. | Not started |
| **Drift checks for `findUniqueArgsVariants`** | Dev-only or test-time helper that compares **cached read sites** to the variants passed into `uncacheOptionsForModel` (or lint rule listing required shapes). | Not started |
| **Schema- or codegen-driven cascade** | Generate or validate `MUTATION_INVALIDATION_CASCADE` from Prisma relations / documented edges to reduce manual drift. | Not started |
| **Composite / alternate unique keys** | Extend `uncacheOptionsForModel` (or a sibling helper) for non-`id` `findUnique` shapes with a typed, safe API. | Not started |
| **Tenant-scoped key strategy** | If multi-tenancy must never cross-invalidate, document and optionally enforce **tenant segment** in key prefix or narrower patterns. | Not started |
| **CI regression matrix** | Run Redis-backed regression tests in CI (containerized Redis) so invalidation paths do not rot. | Partial (env-dependent today) |
| **Cluster compatibility doc + tests** | Document supported Redis topologies; add smoke tests if we adopt Redis Cluster. | Not started |

Statuses are **repo intent**, not a committed roadmap—update this table as work lands.

---

## References

- Upstream: [prisma-extension-redis](https://github.com/yxx4c/prisma-extension-redis) — `getKey`, `getAutoKey`, `getKeyPattern`, `uncache`, JSON cache, `unlinkPatterns`.
- Consumer: `packages/database/prisma/prisma.ts` applies `extendPrismaWithRedisCache` when enabled.
