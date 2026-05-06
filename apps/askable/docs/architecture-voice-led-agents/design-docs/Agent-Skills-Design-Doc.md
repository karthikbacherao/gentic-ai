# Agent Skills Design Doc

## Introduction

This document defines how Agent Skills are authored, represented, processed, versioned, and audited in Askable by Gentic. A skill is a reusable capability unit that an agent can invoke to perform a bounded task (for example data lookup, summarization, CRM update, or validation).

The purpose of this design is to make skills:

- easy to govern in **code** (schemas, guardrails, tool wiring) while allowing **Markdown-style enhancements** in the admin UI stored in DB;
- deterministic and safe to execute at runtime;
- traceable for governance and compliance;
- reusable across multiple agent definitions and tenants.

### Scope

In scope:

- skill definition shape: base definitions in **TypeScript**, optional **instruction overlays** edited as Markdown in admin and stored in DB;
- skill metadata and execution contracts;
- ingestion/processing and merge semantics (code + DB);
- storage model: hybrid **codebase + DB** with a Skills Registry projection for Phase 3;
- skill versioning and audit controls.

Out of scope:

- low-level implementation of every connector/tool;
- full workflow engine internals;
- model-provider-specific prompt optimization.

## Storage strategy: database vs managed files in code

Skills are **not** “only DB rows” or “only repo files” in this platform. The recommended split matches how you change behavior with different risk and velocity:

| Concern | Where it should live | Rationale |
|--------|----------------------|-----------|
| **Skill identity** (`skillKey`), **input/output schemas**, **non-overridable guardrails** | **Code** (TypeScript, versioned with the service) | Same review bar as production logic; typecheck and tests keep contracts and handlers aligned. |
| **Tool execution mapping** (which tool(s), timeouts, allowlists) | **Code** | Implementation must stay in sync with the contract; DB-only tool skills tend to drift or become “spec without enforcement.” |
| **Tenant or agent nuance** (tone, regional rules, extra instructions) | **DB** (Markdown enhancement, versioned + audited) | Changes without a full deploy; still bounded by what the base skill allows. |
| **Discovery for orchestration** (list, filter, rank by cost/latency, history) | **DB / registry projection** (Phase 3 Skills Registry) | Queryable catalog and indexes; can be rebuilt from code registration + DB overlays. |

**Pure DB-only skills** make sense mainly when skills are **prompt-only**, validation and approval workflows are strong, and execution is generic. Once skills wrap **typed tools** and **policy**, code is the safer source of truth for the executable contract.

**Pure code-only skills** make sense for small, static catalogs; as soon as you need **per-tenant instruction layers** or **dynamic orchestration** without redeploying, you reintroduce DB (or config) anyway.

**Summary for stakeholders:** *code owns the executable contract; DB owns variability and operator-authored instructions; the Skills Registry is the query surface that merges both for Phase 3 orchestration.*

This document follows that hybrid: **`.ts` base definitions** + **`skill.md`-style DB enhancements** + **Skills Registry** section for dynamic orchestration.

### Coding conventions (skills code)

- use backticks for string literals in skills-related TypeScript modules for consistency (`const x = \`value\``);
- keep string-heavy prompt/instruction content in top-level constants;
- keep line width around 80 characters where practical for readability and review.

## Skills vs Workflows

Skills and workflows are related but distinct:

- skills tell the agent **how** to do something; usually a step in a workflow.
- workflows tell the agent **what** to do.

Skills are capability building blocks; workflows are orchestrated multi-step processes that may use one or more skills.

| Dimension | Skill | Workflow |
|----------|-------|----------|
| Primary purpose | Encapsulates a single reusable capability | Orchestrates end-to-end business process |
| Instruction focus | Describes **how** to perform a capability | Describes **what** sequence/outcome to execute |
| Typical granularity | Fine-grained (`validate_email`, `fetch_customer`) | Coarse-grained (`onboard_lead`, `follow_up_campaign`) |
| Scope applicability | Usually broadly applicable across an industry/domain | Typically customized for an organization/company |
| Managed by | Gentic Admins | Customer/business admins |
| Definition style | Commonly prose-oriented capability guidance + contract | Commonly step-by-step process definition |
| Step count | Usually single-step with bounded internal logic | Multi-step with branching/retries/state transitions |
| Reusability | High; shared by many agents and workflows | Medium; often scenario-specific |
| State management | Minimal local state and inputs/outputs | Durable instance state and execution history |
| Trigger model | Invoked by agent decision or workflow step | Triggered manually, by event, schedule, or API |
| Execution model | Typically synchronous execution | Frequently includes async steps and human-in-the-loop checkpoints |
| Runtime contract | Input schema + output schema + policy guardrails | Definition graph + transitions + compensation policies |
| Change velocity | Faster iteration expected | More controlled; broader impact per change |
| Audit focus | What skill version ran and with which input/output refs | End-to-end path, step traces, retries, SLA signals |

### Examples

Skill examples:

- `crm.lookup_contact`
- `calendar.create_event`
- `phone.validate_number`
- `knowledge.fetch_top_chunks`
- `handling an agitated customer`

Workflow examples:

- `lead_qualification_workflow`
- `appointment_booking_workflow`
- `weekly_customer_health_review`
- `processing refunds for an order`

## How Skills Are Defined (`.ts` in code)

Base skills are defined in TypeScript files in code and registered at startup. This gives strong typing, static checks, and explicit runtime contracts.

Each base skill definition should include:

1. canonical metadata (`skillKey`, `displayName`, `type`, `version`, `owner`);
2. purpose and behavior contract;
3. input and output schemas;
4. allowed tools/integrations;
5. policy and safety constraints;
6. optional orchestrator hints (cost/latency/priority metadata).

### Example 1: system skill definition (`activityQuery.skill.ts`)

```ts
export const activityQuerySkill = {
  skillKey: "system.activity_query",
  displayName: "Activity Query",
  version: "1.0.0",
  type: "system",
  owner: "platform",
  inputSchemaRef: "schema://skills/system.activity_query/input/v1",
  inputSchema: {
    type: "object",
    required: ["tenantId", "agentId"],
    properties: {
      tenantId: { type: "string" },
      agentId: { type: "string" },
      userId: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
      cursor: { type: "string" }
    }
  },
  outputSchemaRef: "schema://skills/system.activity_query/output/v1",
  outputSchema: {
    type: "object",
    required: ["items", "nextCursor"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          required: ["activityId", "eventType", "timestamp"],
          properties: {
            activityId: { type: "string" },
            eventType: { type: "string" },
            timestamp: { type: "string", format: "date-time" },
            userId: { type: "string" },
            summary: { type: "string" }
          }
        }
      },
      nextCursor: { type: "string" }
    }
  },
  allowedTools: ["db.read.activity_log", "db.read.scheduled_activity"],
  guardrails: { pii: "masked", maxRows: 200 },
  instructions:
    "Retrieve agent activity and scheduled activity in a tenant-safe way. Requires tenantId. Supports optional userId filter."
} as const;
```

### Example 2: role skill definition (`salesLeadEnrichment.skill.ts`)

```ts
export const salesLeadEnrichmentSkill = {
  skillKey: "role.sales.lead_enrichment",
  displayName: "Sales Lead Enrichment",
  version: "1.2.0",
  type: "role",
  owner: "sales_ops",
  inputSchemaRef: "schema://skills/role.sales.lead_enrichment/input/v1",
  inputSchema: {
    type: "object",
    required: ["tenantId", "leadId"],
    properties: {
      tenantId: { type: "string" },
      leadId: { type: "string" },
      companyDomain: { type: "string" },
      includeTechnographics: { type: "boolean", default: false }
    }
  },
  outputSchemaRef: "schema://skills/role.sales.lead_enrichment/output/v1",
  outputSchema: {
    type: "object",
    required: ["leadId", "confidenceScore", "suggestedUpdates"],
    properties: {
      leadId: { type: "string" },
      confidenceScore: { type: "number", minimum: 0, maximum: 1 },
      suggestedUpdates: {
        type: "object",
        properties: {
          industry: { type: "string" },
          employeeBand: { type: "string" },
          annualRevenueBand: { type: "string" }
        }
      },
      evidence: {
        type: "array",
        items: {
          type: "object",
          properties: {
            source: { type: "string" },
            url: { type: "string" },
            confidence: { type: "number", minimum: 0, maximum: 1 }
          }
        }
      }
    }
  },
  allowedTools: ["crm.lookup_contact", "web.domain_profile"],
  guardrails: { externalCalls: "allowlisted", requireReason: true },
  instructions:
    "Enrich lead records with firmographic context and confidence score. Requires tenantId and leadId."
} as const;
```

### Admin UI markdown enhancement (`skill.md`)

Admin UI displays skill definitions in Markdown format for readability. Admins can add enhancement instructions in `skill.md` style Markdown overlays. These markdown enhancements are stored in DB, versioned, and audited.

Example enhancement markdown:

```md
## Tenant-specific guidance
- Prefer APAC data sources first.
- Do not enrich leads tagged as `do_not_profile`.
```

## Types of Skills

## 1) System skills

System skills are platform-level capabilities maintained by the Gentic platform team and used broadly across tenants.

Characteristics:

- high trust and stricter controls;
- often integrate with core platform stores/services;
- stable contracts and slower breaking-change rate;
- required for governance, monitoring, safety, or infra operations.

Examples:

- activity log query;
- schedule inspection;
- policy check;
- memory retrieval utilities.

## 2) Role skills

Role skills are domain capabilities tied to business functions or agent roles (sales, support, operations, recruiting, finance).

Characteristics:

- tenant or function specific;
- may evolve rapidly with business process changes;
- can be enabled/disabled per agent and per tenant policy;
- often rely on external integrations.

Examples:

- lead enrichment for sales;
- case triage for support;
- invoice reminder drafting for finance ops.

## 3) Tool-use skills

Tool use is also represented as a skill. A tool-use skill wraps one or more tool calls behind a governed capability contract.

### Tool contract vs agent-facing instructions (recommended split)

Tool skills should define **two orthogonal layers** so runtimes and prompts stay correct:

| Layer | Purpose | Consumed by |
|-------|---------|-------------|
| **`toolCall`** (or `toolDefinition`) | Machine contract: tool name, argument/result JSON Schema, registration (timeout, retries), execution guardrails, allowlists | Tool router, validators, observability, Skills Registry indexes |
| **`agentInstructions`** | Natural-language steering for the **model**: when to use the tool, prerequisites, how to map user intent to arguments, how to handle errors, what to say next | Prompt assembly (concatenated under a stable heading such as `### Skill: …`); may be extended by DB Markdown enhancements |

**Why not a single `instructions` field?** Mixing prose and executable contract in one blob makes it easy for the model to “invent” parameters and hard for the executor to enforce schemas. Keep **schemas and tool wiring in structured `toolCall`**, and keep **behavioral guidance in `agentInstructions`**.

**Merge order at runtime**

1. Resolve base `.ts` skill.
2. Append DB `skill.md` enhancements to **`agentInstructions`** only (or to a dedicated subsection), unless the enhancement parser supports explicit `toolCall` patches under strict review.
3. Register tools with the host (e.g. Gemini function declarations) from **`toolCall`** only.
4. Build the agent system prompt: persona + policy + **concatenated `agentInstructions`** for bound skills.

Optional: split `agentInstructions` into structured blocks (`whenToUse`, `argumentHints`, `failureHandling`) and render them to markdown in one place for consistent prompt layout.

Examples:

- `tool.crm.update_contact`
- `tool.email.send_templated_reply`
- `tool.calendar.create_event`

Example tool-use skill definition (`crmUpdateContact.skill.ts`):

```ts
export const crmUpdateContactSkill = {
  skillKey: "tool.crm.update_contact",
  displayName: "CRM Update Contact",
  version: "1.0.0",
  type: "tool",
  owner: "platform_integrations",

  toolCall: {
    toolName: "crm.update_contact",
    allowedTools: ["crm.update_contact"],
    descriptionForModel:
      "Updates an existing CRM contact record; only allowlisted fields may change.",
    argsSchema: {
      type: "object",
      required: ["tenantId", "contactId", "updates"],
      properties: {
        tenantId: { type: "string" },
        contactId: { type: "string" },
        updates: {
          type: "object",
          properties: {
            email: { type: "string", format: "email" },
            phone: { type: "string" },
            lifecycleStage: { type: "string" }
          },
          additionalProperties: false
        },
        reason: { type: "string" }
      }
    },
    resultSchema: {
      type: "object",
      required: ["success", "contactId"],
      properties: {
        success: { type: "boolean" },
        contactId: { type: "string" },
        updatedFields: { type: "array", items: { type: "string" } },
        auditRef: { type: "string" }
      }
    },
    guardrails: {
      requireReason: true,
      allowlistedFields: ["email", "phone", "lifecycleStage"]
    },
    registration: {
      timeoutMs: 8000,
      retryPolicy: { maxAttempts: 2, backoffMs: 250 }
    }
  },

  agentInstructions: `
## When to use
- User explicitly wants to change saved contact details you are allowed to edit.
- Never call without a clear user or system-authorized reason recorded in \`reason\`.

## How to call
- Map the user's request to **only** fields in the allowlist (email, phone, lifecycleStage).
- If the user asks to change other fields, refuse the tool call and explain the limit.

## After the tool returns
- Confirm what changed in natural language; quote \`auditRef\` internally for logs only—do not read long IDs aloud unless needed.
`
} as const;
```

## Database Representation of a Skill

The platform uses code-defined base skills as the source for runtime capabilities. Admin markdown enhancements are stored in DB and merged at resolution time.

### Database representation (logical schema)

| Table | Key fields | Purpose |
|-------|------------|---------|
| `SkillDefinition` | `id`, `tenantId`, `skillKey`, `type`, `displayName`, `status`, `baseCodeVersion`, `activeEnhancementVersionId` | Canonical lookup and lifecycle state |
| `SkillEnhancementVersion` | `id`, `skillDefinitionId`, `version`, `markdownBody`, `contentHash`, `parsedSpecJson`, `createdBy`, `createdAt` | Immutable admin markdown enhancement versions |
| `SkillBinding` | `id`, `tenantId`, `agentId`, `skillDefinitionId`, `enhancementVersionId`, `enabled`, `policyOverrideJson` | Agent-to-skill assignment |
| `SkillAuditLog` | `id`, `tenantId`, `actorUserId`, `action`, `targetId`, `beforeJson`, `afterJson`, `createdAt` | Governance/audit trail |
| `SkillExecutionLog` | `id`, `tenantId`, `agentId`, `skillKey`, `baseCodeVersion`, `enhancementVersion`, `sessionId`, `status`, `inputRef`, `outputRef`, `latencyMs`, `createdAt` | Runtime observability and forensics |

Notes:

- all records must enforce tenant scoping via `tenantId`;
- `SkillEnhancementVersion` is immutable once created;
- `contentHash` allows deterministic traceability from stored Markdown source to runtime artifact.
- `markdownBody` stores the exact admin-authored Markdown enhancement used for display, review, and merge.

## Skill Processing Workflow (`.ts` base + DB markdown enhancement)

The processing pipeline combines code-defined base skills and admin-authored markdown enhancements into effective runtime skills.

1. **Authoring**
   - engineers define base skills in `.ts` files.
   - Gentic Admins optionally add markdown enhancement instructions in admin UI.
2. **Parsing**
   - parser extracts structured enhancement directives from `markdownBody`.
3. **Validation**
   - required fields check (`skillKey`, `type`, `version`, schemas, guardrails) for base skill.
   - enhancement markdown validation for allowed override sections.
   - schema compatibility check for inputs/outputs.
   - policy/tool allowlist check.
4. **Normalization**
   - canonicalize parsed enhancement and compute `contentHash` from `markdownBody`.
5. **Persistence**
   - upsert `SkillDefinition`;
   - insert immutable `SkillEnhancementVersion` with `markdownBody` and `parsedSpecJson`;
   - optionally set `activeEnhancementVersionId` after approval.
6. **Registration**
   - register code-defined base skills in runtime registry/cache.
7. **Binding readiness**
   - skill becomes available for agent binding in admin UI.
8. **Execution-time resolution**
   - runtime resolves base `.ts` skill by (`skillKey`) and applies active DB markdown enhancement for (`tenantId`, `skillKey`) before execution.

### Failure handling

- parse/validation failures block enhancement activation and return actionable error;
- persistence failure retries are idempotent by `contentHash` + version;
- runtime resolution fallback can serve last known active version if cache sync lags.

## Versioning and Auditing

Skill governance requires both semantic versioning and immutable audit records.

### Versioning model

Use semantic versions:

- **MAJOR**: incompatible input/output or behavior contract changes;
- **MINOR**: backward-compatible capability additions;
- **PATCH**: non-breaking clarifications/fixes.

Rules:

- every activated enhancement creates a new immutable `SkillEnhancementVersion`;
- agents can be pinned to a specific version or follow latest active by policy;
- rollback sets previous `activeEnhancementVersionId` (no destructive delete).

### Audit requirements

Audit must capture:

- who changed what and when (`actorUserId`, timestamp);
- before/after snapshots for mutable entities (`SkillDefinition`, `SkillBinding`);
- approval events (submitted, approved, rejected, activated, rolled back);
- runtime usage logs by skill version for incident replay.

### Example audit events

- `SKILL_CREATED`
- `SKILL_VERSION_PUBLISHED`
- `SKILL_ACTIVATED`
- `SKILL_BINDING_UPDATED`
- `SKILL_ROLLED_BACK`
- `SKILL_EXECUTED`

## Skills Registry (Phase 3 — dynamic orchestration)

The **Skills Registry** is the runtime and query surface that aggregates everything needed for an orchestrator to **discover, rank, validate, and dispatch** skills. Phase 1 and Phase 2 use largely **static bindings** (which skills an agent has, fixed plans). **Phase 3** introduces **dynamic orchestration**: at run time the orchestrator can choose skills based on goal, constraints, telemetry, and policy without a predetermined step list always winning.

### Goals in Phase 3

- expose a **Queryable catalog** of effective skills (`base` + merged **DB enhancements**) per tenant and agent context;
- support **intent-to-skill retrieval** (task description plus optional schemas) returning a ranked candidate set;
- provide **routing signals** (`costWeight`, `latencyWeight`, reliability, risk class, tool affinity) so the orchestrator can avoid overkill calls;
- preserve **determinism and audit**: every dispatch records which registry snapshot and resolved version was used;
- integrate with **adaptive replay** policies (defer to Phase 3 workflow/orchestration spec for full semantics).

### What the registry contains (logical)

Each indexed entry corresponds to one **effective skill** after resolution boundaries are known (`tenantId`, optional `agentId`, environment):

| Field category | Purpose for orchestrator |
|----------------|---------------------------|
| Identity | `skillKey`, `type` (`system`, `role`, `tool`), `displayName`, `categoryTags` |
| Contracts | merged `instructions`, `inputSchema` / `outputSchema`, guardrails |
| Tool surface | allowed tools, `toolRegistration`, mutation vs read-only flags |
| Routing | `costWeight`, `latencyWeight`, optional reliability / priority hints |
| Policy | tenancy, agent binding eligibility, deprecation, kill-switch flags |
| Provenance | `baseCodeVersion`, active `enhancementVersion`, registry snapshot id |

Phase 3 orchestrators consume this **indexed view**, not raw `.ts` fragments alone—the registry is built from code registration plus DB-enhanced overlays.

### Query patterns (Phase 3)

Illustrative API shapes (final names TBD):

- **List/bindings**: resolve all skills attachable for `(tenantId, agentId)` including inactive for admin replanning scenarios.
- **Match task**: `(taskDescription, inputShapeSummary, policyBudget) -> ranked SkillCandidate[]`.
- **Feasibility check**: `(skillKey, proposedInputRef) -> { valid, sanitizedInputPlan, blockerReason }`.
- **explainSelection**: audit-friendly payload for why a skill was shortlisted or discarded.

Ranking may combine embedding similarity over skill metadata, typed tags, schema compatibility scoring, historical success/latency from `SkillExecutionLog`, and orchestrator budgets.

### Phase 1 vs Phase 3 usage

| Phase | Registry role |
|-------|----------------|
| Phase 1 | Optional internal index populated at startup from `.ts` skills; primarily supports admin UI visibility and explicit agent bindings. Lookup is predictable; orchestration stays bounded/static. |
| Phase 3 | First-class orchestration dependency: dynamic selection, re-planning, and budget-aware pruning use registry queries and freshness guarantees. |

### Consistency and caching

Phase 3 should define:

- **snapshotVersion** or etag for orchestrator caches to avoid stale skill sets mid-plan;
- invalidation rules when `SkillEnhancementVersion` publishes or base deploy rolls out;
- **fail-closed** behavior when registry is unavailable versus **last-good snapshot** policy (risk tradeoff documented in orchestration Phase 3 doc).

### Open items (defer to Phase 3 orchestration spec)

- exact ranking model and embedding store for semantic skill match;
- interaction with adaptive workflow engine and interrupt semantics;
- global vs tenant vs agent-level registry partitions and federation.

## Open Implementation Decisions

- whether to use a constrained Markdown subset in the admin editor for safety and consistency;
- whether base `.ts` skills should be mirrored in DB for query/discovery or read directly from runtime registry;
- whether `parsedSpecJson` should be stored fully in DB or split into typed columns + JSON extension;
- version pinning policy defaults (strict pin vs floating latest active) per tenant tier;
- retention period for `SkillExecutionLog` and archival strategy.

## Recommended Next Steps

1. Define JSON schema contracts for two pilot skills (one system, one role skill).
2. Implement base skill `.ts` registration loader and registry.
3. Implement markdown enhancement parser/validator and publish/activate APIs.
4. Create Prisma models/migrations for `SkillDefinition`, `SkillEnhancementVersion`, `SkillBinding`, and `SkillAuditLog`.
5. Wire admin page skills panel to read base skills and manage markdown enhancements.
6. Add audit and rollback admin actions for skill lifecycle operations.
