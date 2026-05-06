# Agent Registry — Design Doc

## Introduction

The **Agent Registry** is the authoritative store and API for **registering**, **versioning**, **discovering**, and **resolving** Askable agents. Runtime components ask the registry “who is this agent?” and “what immutable definition applies right now?” and, in Phase 3, **which agents suit this orchestration decision?** instead of scattering profiles and routing logic across apps.

**Delivery:** the full Agent Registry as specified here—including **dynamic orchestration** query surfaces, workflow linkage, knowledge scope, and **task completion analytics** integrated into listings—is a **Phase 3 deliverable**. Earlier phases may use narrower admin‑local agent records or stubs (for example Gentic Admin in Phase 1) that migrate into or delegate to this registry once Phase 3 lands.

Aligns with **B1** (definitions and governance): stable identity, versioned configuration, tenant isolation, and auditability. Complements the **Skills Registry** (Phase 3 dynamic orchestration) in [Agent Skills](./Agent-Skills-Design-Doc.md).

### Scope

In scope:

- canonical agent identity and metadata;
- **required registration shape**: human‑readable **name**, **description / purpose**, and **capabilities** expressed as **skills** (including **tool-use skills**—see [Agent Skills](./Agent-Skills-Design-Doc.md));
- **task → model maps** referencing [Model Registry](./Model-Registry-Design-Doc.md);
- associations to **knowledge sources** the agent may read/query;
- references to **workflows** the agent is allowed to **trigger** or participate in (workflow graphs remain in the workflow definition store; registry holds IDs and bindings);
- immutable **agent definition versions** (registration snapshots);
- lifecycle (`draft`, `active`, `suspended`, `archived`);
- **Queryable** registry APIs for orchestrators and workflow execution: lookup by **`skillKey`**, by **`taskKey`**, filtered lists, plus **resolution** of a single agent;
- aggregated **task completion rates / statistics** exposed per agent for operator surfaces and orchestration hints (often backed by execution telemetry rollup).
- Phase 3: orchestration‑aware discovery (budget, availability, statistical quality signals—exact ranking deferred to orchestration Phase 3 spec).

Out of scope:

- authoring and persisting workflow **graphs** themselves (workflow definition store);
- executing agent runs **end‑to‑end** (runtime owns execution; registry supplies config and pointers);
- end-user CMS copy (may reference `agentId` only).

---

## Core concepts

### Agent identity

Each agent has:

- **`agentId`** — stable string primary key (globally unique or unique per `tenantId`; product should pick one rule and enforce at DB level).
- **`tenantId`** — tenancy boundary for all queries and writes.
- **`slug`** — optional human URL-safe handle (unique per tenant).

### Agent definition version

Each material change to agent behavior or policy-relevant fields produces a new **immutable version** row. The agent record points at **`activeDefinitionVersionId`** (or equivalent) for runtime resolution.

### Registry vs admin UI

- **Registry** (Phase 3 target) = source of truth in DB + internal APIs; **queryable** for orchestration and workflow routing.
- **Gentic Admin** (see [B1 Task B — Gentic Admin Page](./B1-Task-B-Gentic-Admin-Page-Design.md)) = operator UI; in Phase 3, create/edit flows **call the registry** and respect the same version/audit rules. Early phases may mirror a subset until the registry ships.

### Phase 3 consumers

| Consumer | Use of registry |
|----------|-----------------|
| **Dynamic orchestrator** | Query agents by `taskKey`, `skillKey`, capabilities; rank using policy + optional completion stats. |
| **Workflow engine** | Resolve which agents may **start** or **join** a workflow definition; validate triggers against `AgentDefinitionVersion`. |
| **Voice / chat runtime** | Resolve single agent by id; load model map, knowledge scope, allowed workflows. |

---

## Required shape: how an agent must be defined

Every registered agent **must** satisfy the following at the time a version is activated:

| Requirement | Description |
|-------------|-------------|
| Identity | `tenantId`, `agentId`, non-empty **name** (and optional `slug` for routing) |
| Purpose | Non-empty **description** (or `purpose`) explaining what the agent does for operators and orchestration metadata |
| Type | `agentType` from allowed enum (e.g. `application`, `system`, `voice`, `supervisor`) |
| Status | Lifecycle state valid for the operation (only `active` agents are resolved for production traffic unless allowlisted) |
| Version | Exactly one **active** definition version pointer for steady state |
| Capabilities / skills | Schema-valid list of **`skillKey`** entries (covers **functional**, **reasoning**, **tool-use** skills via the same Skill Registry model); bindings include `enabled` and optional pin to enhancement versions |
| **Model maps for tasks** | Explicit **`taskKey` → model** mappings and/or inheritance from global defaults via [Model Registry](./Model-Registry-Design-Doc.md) |
| **Knowledge access** | One or more **knowledge source** references (corpus IDs, datasource IDs, tenant-scoped scopes) defining what the agent may retrieve |
| **Workflows** | References to workflow definitions this agent **may trigger** (`workflowDefinitionId` + trigger mode optional) |
| Optional attributes | Key-value JSON for channels, escalation, locale, etc. |
| Provenance | `createdBy` / `updatedBy` (or actor ref) and timestamps on mutable rows |

Validation failures **block** activation of a new version.

**Indexing for query:** ensure `specJson` (or side tables) can answer: “all agents with `skillKey` X”, “all agents that declare `taskKey` Y in model map or supported task list”, without full table scans at scale (see side tables or generated columns in implementation).

---

## Database representation (logical schema)

| Table | Key fields | Purpose |
|-------|------------|---------|
| `Agent` | `id` / `agentId`, `tenantId`, `slug`, `name`, `agentType`, `status`, `activeDefinitionVersionId`, `createdBy`, `updatedBy`, timestamps | Canonical row and lifecycle |
| `AgentDefinitionVersion` | `id`, `agentId`, `version` (semver or int), `specJson`, `contentHash`, `createdBy`, `createdAt` | Immutable definition snapshot (**includes description, skills, models, knowledge, workflows**) |
| `AgentSkillBinding` | `id`, `tenantId`, `agentId`, `skillKey`, `enabled`, `pinnedEnhancementVersionId?`, `policyOverrideJson?` | Skill/capability index for **query-by-skill** (may mirror fields from frozen `specJson`) |
| `AgentTaskBinding` | `id`, `tenantId`, `agentId`, `taskKey`, `definitionVersionId?` | Optional index: agents supporting a **task** for orchestration lookups |
| `AgentKnowledgeBinding` | `id`, `tenantId`, `agentId`, `knowledgeSourceId`, `accessMode`, `priority?` | What knowledge corpora/sources the agent can use |
| `AgentWorkflowBinding` | `id`, `tenantId`, `agentId`, `workflowDefinitionId`, `triggerRole` (`initiator`/`participant`), `enabled` | Workflows this agent may trigger or join |
| `AgentAttribute` | `id`, `tenantId`, `agentId`, `key`, `valueJson`, `type` | Extra structured metadata |
| `AgentModelPreference` | `id`, `tenantId`, `agentId`, `taskKey`, `modelDefinitionId?`, `configVersionId?` | **`task → model`** map aligned with Model Registry |
| `AgentTaskStats` | `id`, `tenantId`, `agentId`, `taskKey`, `windowStart`, `windowEnd`, `attempts`, `completions`, `failures`, `avgLatencyMs?`, `rollupVersion` | **Task completion statistics** for dashboard and orchestrator hints (populated by async jobs from workflow/run telemetry). |
| `AgentRegistryAuditLog` | `id`, `tenantId`, `actorUserId`, `action`, `targetType`, `targetId`, `beforeJson`, `afterJson`, `createdAt` | Audit trail |

Notes:

- Prefer `specJson` embedding a full **AgentSpec** for one-shot replay; normalize hot columns on `Agent` for listing.
- `contentHash` hashes canonical `specJson` for deduplication and drift detection.

---

## API surface (illustrative)

| Operation | Responsibility |
|-----------|----------------|
| `POST /registry/agents` | Create `Agent` + initial `AgentDefinitionVersion` (often `draft`) |
| `PATCH /registry/agents/:agentId` | Update metadata (`name`, `slug`), status transitions |
| `POST /registry/agents/:agentId/versions` | Publish new immutable definition version |
| `POST /registry/agents/:agentId/activate` | Set `activeDefinitionVersionId` |
| `GET /registry/agents` | List/filter by `tenantId`, status, type |
| `GET /registry/agents` + `skillKey=` | **Query agents by skill** (Phase 3 orchestration) |
| `GET /registry/agents` + `taskKey=` | **Query agents by task** (model map / supported-task index) |
| `GET /registry/agents/:agentId/statistics` | **Task completion rates** and related rollup for operator UI and planners |
| `GET /registry/agents/:agentId` | Get agent + active version summary |
| `GET /registry/agents/:agentId/resolved` | Full resolved spec (skills, merged model defaults, knowledge, workflows) |

Internal SDK (preferred):

- `agentRegistry.registerAgent(spec)`
- `agentRegistry.publishVersion(agentId, spec)`
- `agentRegistry.activateVersion(agentId, versionId)`
- `agentRegistry.resolve(agentId, { tenantId })`
- `agentRegistry.listBySkill({ tenantId, skillKey, ... })`
- `agentRegistry.listByTask({ tenantId, taskKey, ... })`
- `agentRegistry.getTaskStatistics(agentId, { tenantId, taskKey?, window? })`

---

## Resolution

`resolve(agentId, { tenantId })` should:

1. Load `Agent` where `tenantId` matches (fail if mismatch or missing).
2. Load **active** `AgentDefinitionVersion`.
3. Overlay **enabled** bindings: skills/capabilities, knowledge sources, workflows, attributes (prefer a **single projection** either from normalized tables or authoritative `specJson` to avoid drift).
4. Merge **AgentModelPreference** (per-agent **task → model** map); where missing entries exist, inherit from [Model Registry](./Model-Registry-Design-Doc.md) defaults.
5. Return a **ResolvedAgent** DTO for runtime and workflows (includes `definitionVersion`, `contentHash`, knowledge scope, callable workflow ids).

**Statistics** are **read side**: not part of the immutable definition version; ingest from workflow/step completion events into `AgentTaskStats` or equivalent analytics store keyed by `(tenantId, agentId, taskKey, time_window)`.

---

## Example: required agent definition (`AgentSpec`)

The following is a **canonical example** of what must be representable in `specJson` (and what Gentic Admin ultimately edits). Field names are illustrative; implement as strict Zod/JSON Schema in code.

```json
{
  "$schema": "https://askable.gentic.dev/schemas/agent-spec/v1.json",
  "agentId": "voice-support-acme-001",
  "tenantId": "tenant_acme_prod",
  "name": "ACME Voice Support",
  "description": "Answers inbound voice and SMS for ACME Tier-1 support; escalates refunds and captures CRM context.",
  "slug": "acme-voice-support",
  "agentType": "voice",
  "status": "active",
  "version": "2.1.0",

  "supportedTasks": ["chat", "tool_use", "summarization", "classification"],

  "capabilities": {
    "channels": ["voice", "sms"],
    "locales": ["en-IN", "en-US"],
    "handoff": {
      "enabled": true,
      "queueId": "support-tier-1"
    }
  },

  "persona": {
    "systemPromptRef": "prompt://tenants/acme/voice-support/v3",
    "tone": "professional_empathetic"
  },

  "skills": [
    {
      "skillKey": "support.communication.agitated_customer_handling",
      "enabled": true,
      "kind": "instructional"
    },
    {
      "skillKey": "tool.crm.lookup_contact",
      "enabled": true,
      "kind": "tool"
    },
    {
      "skillKey": "generic.knowledge.rag_retrieval",
      "enabled": true,
      "kind": "informational"
    }
  ],

  "knowledgeAccess": [
    {
      "knowledgeSourceId": "corp_kb_acme_support_v2",
      "accessMode": "retrieve",
      "description": "ACME internal support articles and macros"
    },
    {
      "knowledgeSourceId": "corp_kb_acme_products",
      "accessMode": "retrieve"
    }
  ],

  "workflows": [
    {
      "workflowDefinitionId": "wf_refund_intake_v3",
      "triggerRole": "initiator",
      "description": "Start refund workflow when policy allows"
    },
    {
      "workflowDefinitionId": "wf_escalate_tier2_v1",
      "triggerRole": "initiator"
    }
  ],

  "attributes": {
    "maxCallDurationMinutes": 25,
    "piiHandling": "mask_by_default",
    "brandVoiceUrl": "https://cms.example/brands/acme/voice.md"
  },

  "taskModelMap": [
    {
      "taskKey": "chat",
      "modelKey": "gemini.chat.flash",
      "notes": "low latency voice"
    },
    {
      "taskKey": "embedding",
      "modelKey": "gemini.embed.default"
    },
    {
      "taskKey": "summarization",
      "modelKey": "gemini.chat.pro"
    }
  ],
  "modelPolicy": {
    "inheritDefaultsForUnmappedTasks": true
  },

  "guardrails": {
    "requireHumanForRefund": true,
    "disallowedTopics": ["legal_advice"]
  }
}
```

Same example in TypeScript (registration payload shape):

```ts
import type { AgentSpecV1 } from "@/lib/registry/agent-spec";

export const exampleAgentSpec: AgentSpecV1 = {
  agentId: "voice-support-acme-001",
  tenantId: "tenant_acme_prod",
  name: "ACME Voice Support",
  description:
    "Answers inbound voice and SMS for ACME Tier-1 support; escalates refunds and captures CRM context.",
  slug: "acme-voice-support",
  agentType: "voice",
  status: "active",
  version: "2.1.0",

  supportedTasks: ["chat", "tool_use", "summarization", "classification"],

  capabilities: {
    channels: ["voice", "sms"],
    locales: ["en-IN", "en-US"],
    handoff: { enabled: true, queueId: "support-tier-1" },
  },

  persona: {
    systemPromptRef: "prompt://tenants/acme/voice-support/v3",
    tone: "professional_empathetic",
  },

  skills: [
    {
      skillKey: "support.communication.agitated_customer_handling",
      enabled: true,
      kind: "instructional",
    },
    { skillKey: "tool.crm.lookup_contact", enabled: true, kind: "tool" },
    {
      skillKey: "generic.knowledge.rag_retrieval",
      enabled: true,
      kind: "informational",
    },
  ],

  knowledgeAccess: [
    {
      knowledgeSourceId: "corp_kb_acme_support_v2",
      accessMode: "retrieve",
      description: "ACME internal support articles and macros",
    },
    { knowledgeSourceId: "corp_kb_acme_products", accessMode: "retrieve" },
  ],

  workflows: [
    {
      workflowDefinitionId: "wf_refund_intake_v3",
      triggerRole: "initiator",
      description: "Start refund workflow when policy allows",
    },
    { workflowDefinitionId: "wf_escalate_tier2_v1", triggerRole: "initiator" },
  ],

  attributes: {
    maxCallDurationMinutes: 25,
    piiHandling: "mask_by_default",
    brandVoiceUrl: "https://cms.example/brands/acme/voice.md",
  },

  taskModelMap: [
    { taskKey: "chat", modelKey: "gemini.chat.flash", notes: "low latency voice" },
    { taskKey: "embedding", modelKey: "gemini.embed.default" },
    { taskKey: "summarization", modelKey: "gemini.chat.pro" },
  ],
  modelPolicy: { inheritDefaultsForUnmappedTasks: true },

  guardrails: {
    requireHumanForRefund: true,
    disallowedTopics: ["legal_advice"],
  },
};
```

---

## Versioning and auditing

- **semver (or monotonic int)** on `AgentDefinitionVersion`; breaking changes bump MAJOR when contract for skills or public API changes.
- Activation of a version is a separate auditable action from “save draft”.
- Rollback = point `activeDefinitionVersionId` to a prior version; never delete historical versions.

Example audit actions: `AGENT_CREATED`, `AGENT_VERSION_PUBLISHED`, `AGENT_ACTIVATED`, `AGENT_SUSPENDED`, `AGENT_SKILL_BOUND`, `AGENT_MODEL_OVERRIDE_SET`.

---

## Implementation checklist

1. Define `AgentSpec` JSON Schema v1 and Zod types in `packages/lib` (or Askable `src/lib/registry`) including **name**, **description**, **skills** (with tool vs non-tool), **taskModelMap**, **knowledgeAccess**, **workflows**, **supportedTasks**.
2. Add Prisma tables and migrations (including side tables or indexes for **query-by-skill** and **query-by-task**); seed one demo agent for dev.
3. Implement `resolve()` and **listBySkill / listByTask** for Phase 3 orchestration integration.
4. Implement **statistics rollups** from workflow/run telemetry into `AgentTaskStats` (or analytics pipeline); expose on registry read API.
5. Wire Gentic Admin (Phase 3) to registry publish/activate; migrate any Phase 1 ad-hoc agent rows.
6. Log `agentId`, `definitionVersionId`, `contentHash`, and resolved `workflowDefinitionId` / `knowledgeSourceId` usages where applicable.

---

## Related documents

- [B1 Agent Definitions and Governance](./B1-Agent-Definitions-and-Governance-Design.md)
- [B1 Task B — Gentic Admin Page](./B1-Task-B-Gentic-Admin-Page-Design.md)
- [Agent Skills](./Agent-Skills-Design-Doc.md)
- [Model Registry](./Model-Registry-Design-Doc.md)
