# Model Registry — Design Doc

## Introduction

The **Model Registry** is the authoritative service and data surface for registering language and multimodal models, their immutable versioned configs, and **task-aware resolution**. Runtime code resolves “which model and config applies for this tenant and task?” in one place, instead of scattering provider IDs across apps.

This document specifies behavior for Phase 1 with a deliberate default: **for all logical tasks, the default vendor family is Google Gemini** until multi-vendor rollout is prioritized.

### Scope

In scope:

- registering models with **versioned configs**;
- mapping **task type → model (+ config)** with tenant overrides where needed;
- **querying** available models and active mappings;
- **retrieving** the resolved model for a task at inference time.

Out of scope (for later design):

- quota billing and rate-limit accounting (may consume registry metadata only);
- full Vertex AI / API key provisioning (references existing secrets/config);
- fine-tuned model lifecycle and training pipelines.

---

## Goals (functional requirements)

| # | Capability | Summary |
|---|------------|---------|
| **a** | Register model with configs and versions | Store provider identity, logical `modelKey`, semantic `version`, and immutable `ModelConfigVersion` payloads (temperature caps, max tokens, safety settings refs, etc.). |
| **b** | Map model/config for a task | Associate a **task key** (e.g. `chat`, `embedding`, `summarization`) with a specific `modelKey` + active config version, scoped by `tenantId` with optional global defaults. |
| **c** | Query available models | List or filter registered models, versions, and active task mappings for admin UI and diagnostics. |
| **d** | Retrieve model for a task | Given `tenantId`, `taskKey`, and optional hints (capability flags), return the **resolved** provider model id, config snapshot, and provenance (which mapping and version). |

---

## Default policy: Gemini for all tasks (Phase 1)

Until the platform supports multiple vendors as first-class defaults:

- every **task key** has a **global default** entry pointing at an approved **Gemini** model and config version (e.g. Vertex `gemini-*` API identifiers);
- tenants may override mappings only where product policy allows; if no override exists, resolution falls back to global Gemini defaults;
- new tasks added to the enum should ship with a Gemini default row in seed/migration to avoid “unresolved task” at runtime.

Non-Gemini models may still be **registered** for future use or experiments, but **must not** be selected by default without an explicit mapping change.

---

## Concepts

### Model definition

A **logical model** (`modelKey`) is stable across API renames where possible (e.g. `askable.chat.default`). It maps to a **provider model id** string used at call time (e.g. Vertex model resource name or API model id).

### Config version

**Configuration is versioned immutably**: temperature bounds, output limits, modality flags, embedding dimensions, routing labels. Runtime always resolves to a pinned `ModelConfigVersion` id or semver-style label stored in DB.

### Task key

A **task** is an internal capability slot used by routers, workflows, skills, or the voice pipeline—expressed as string enum constants (see below). This is distinct from **user-facing “tasks”** in product copy.

Suggested initial task keys (extensible):

- `chat` — primary conversational completion
- `embedding` — text (or multimodal) embeddings
- `summarization` — long-context compression
- `classification` — structured labels / routing
- `tool_use` — tool-calling friendly completion
- `vision` — image+text inputs (when used)

---

## Database representation (logical schema)

Multi-tenant: all tables that encode policy or overrides include `tenantId`. Global defaults use a reserved tenant id such as `genticGlobalConfig` consistent with repo conventions.

| Table | Key fields | Purpose |
|-------|-------------|---------|
| `ModelProvider` | `id`, `name` (`gemini`), `metadataJson` | Provider catalog |
| `ModelDefinition` | `id`, `modelKey`, `providerId`, `displayName`, `providerModelId`, `capabilitiesJson`, `status` | Logical model anchored to provider id |
| `ModelConfigVersion` | `id`, `modelDefinitionId`, `version`, `configJson`, `contentHash`, `createdBy`, `createdAt` | Immutable config snapshot |
| `TaskModelMapping` | `id`, `tenantId`, `taskKey`, `modelDefinitionId`, `configVersionId`, `priority`, `enabled`, `effectiveFrom`, `effectiveTo?` | Task → model + config resolution |
| `ModelRegistryAuditLog` | `id`, `tenantId`, `actorUserId`, `action`, `entityType`, `entityId`, `beforeJson`, `afterJson`, `createdAt` | Change audit |

Indexes (recommended):

- unique (`tenantId`, `taskKey`, `priority`) or partial unique where `enabled = true` and `effectiveTo IS NULL`;
- `(modelDefinitionId)` on config versions.

---

## Resolution: retrieve model for a task

Resolution order (`resolveModelForTask`):

1. Select enabled `TaskModelMapping` rows for (`tenantId`, `taskKey`) ordered by **priority** (lower number wins) and **effective** window.
2. If none: select global default rows (`tenantId = genticGlobalConfig`).
3. Load `ModelDefinition` + pinned `ModelConfigVersion`.
4. Return **resolution object** including `providerName`, `providerModelId`, merged `config`, `modelKey`, config version label, mapping id—for logging and reproducibility.

If still unresolved: fail closed with a clear error (no silent fallback to arbitrary env vars).

---

## API surface (illustrative)

Names are indicative; concrete routes live in Askable `/api` or server actions during implementation.

| Operation | Responsibility |
|-----------|----------------|
| `POST /registry/models` | Register `ModelDefinition` + initial `ModelConfigVersion` |
| `POST /registry/models/:id/configs` | Append new immutable config version |
| `PUT /registry/task-mappings` | Create/update tenant or global task mapping |
| `GET /registry/models` | Query models (filters: provider, status, capability) |
| `GET /registry/task-mappings` | Query mappings for tenant or global |
| `GET /registry/resolve?taskKey=…&tenantId=…` | Retrieve resolved model for task (internal or admin debug) |

Internal SDK (preferred for app code):

- `modelRegistry.registerModel(...)`
- `modelRegistry.registerConfigVersion(...)`
- `modelRegistry.setTaskMapping(...)`
- `modelRegistry.listModels(...)`
- `modelRegistry.resolveForTask({ tenantId, taskKey, hints? })`

---

## Example: Gemini default rows (illustrative)

Global defaults (`tenantId = genticGlobalConfig`) might look like:

| taskKey | modelKey (logical) | providerModelId (example) | notes |
|---------|-------------------|---------------------------|--------|
| `chat` | `gemini.chat.flash` | `gemini-2.0-flash` | low latency default |
| `embedding` | `gemini.embed.default` | `text-embedding-004` or successor | align with Vertex embedding API |
| `summarization` | `gemini.chat.pro` | `gemini-1.5-pro` or successor | longer context when needed |
| `tool_use` | `gemini.chat.flash` | same as chat or `pro` per eval | single default for Phase 1 |
| `vision` | `gemini.vision.default` | multimodal flash/pro per policy | |

Exact **provider model id** strings must match the deployment target (Vertex vs Google AI Studio) and are updated via new `ModelConfigVersion` or mapping rows, not ad hoc env overrides.

---

## Versioning and auditing

- **ModelDefinition** changes (e.g. provider id swap) are rare and audited.
- **ModelConfigVersion** is append-only; corrections ship as new versions.
- **TaskModelMapping** updates create audit entries; prefer `effectiveFrom` / `effectiveTo` for safe cutovers.
- Runtime logs should record `resolvedMappingId`, `configVersionId`, and `modelKey` on each LLM call for incident replay.

---

## Security and compliance

- No API keys in registry tables; reference secret names or workload identity only.
- Tenant isolation: customers never see other tenants’ mappings unless super-admin.
- Regional / data residency flags may be added later on `ModelDefinition` or mapping rows.

---

## Implementation checklist

1. Add Prisma models (or equivalent) for tables above with `genticGlobalConfig` seed for Gemini defaults per task.
2. Implement `resolveForTask` and use it from central AI config / voice / workflow callers.
3. Expose minimal admin API for Gentic operators to register models and edit global defaults.
4. Add integration tests: resolution order, global fallback, disabled mapping, effective date window.
5. Document task key enum in `packages/lib` or Askable shared constants to avoid drift.

---

## Open decisions

- Whether tenant overrides for model mapping are exposed in product UI in Phase 1 or operator-only.
- Canonical list of task keys and which Askable subsystems consume each key.
- Embeddings model id alignment with existing `apps/askable/src/lib/config/ai.ts` (single source of truth after registry ships).
