# Askable Integrations — Design Specification (Phase 1 + forward compatibility)

| Field | Value |
|--------|--------|
| **Purpose** | **Normative** implementation design for the **integrations platform** in **Phase 1**, with explicit **extension points** for **Phase 2** (tenant self-service, OAuth, webhooks) and **Phase 3** (marketplace, federation, elevation). |
| **Status** | **Approved** |
| **Audience** | Platform engineers (backend + Askable UI), security/compliance, DevOps |
| **Aligns to** | Architecture **B7.3** ([`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md)); [`Askable-Integrations-Management-Plan.md`](./Askable-Integrations-Management-Plan.md) (requirements, phased plan, Phase 1 catalog); [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) row **13** / **§H**; [`B7-Agent-Execution-Runtime-Architecture-Design.md`](./B7-Agent-Execution-Runtime-Architecture-Design.md); [`Agent-Skills-Design-Doc.md`](./Agent-Skills-Design-Doc.md); [`Askable-Workflow-Manager-Design-Specification.md`](./Askable-Workflow-Manager-Design-Specification.md) |

#### INT1. Integrations design doc

This document is the **approved canonical engineering contract** for **how** Askable implements **external system connectivity**, **tool execution**, **tenant-scoped configuration**, and **operator surfaces** in Phase 1. Product requirements, vendor lists, and UX policy that are **not** code-bound remain elaborated in the [**Integrations Management Plan**](./Askable-Integrations-Management-Plan.md); this spec **must not** contradict that plan.

**Normative rule:** If this spec and the Management Plan disagree, **update both** in the same change (or record an ADR). Changes after approval require a **version bump** in **Document history** and reviewer sign-off.

---

### 1. Introduction and scope

#### 1.1 Purpose

Deliver a **multi-tenant**, **auditable**, **secure-by-default** integration layer that:

- Exposes **stable tool / operation ids** (e.g. `crm.contacts.read`) aligned with **SkillsRegistry** `toolCall` contracts.
- Routes each call to the correct **vendor adapter** using **`IntegrationConnection`** + **canonical DTOs**.
- Persists **non-secret** configuration (field maps, cadence, cursors, allowlists) in the **shared database** with **`tenantId`** (and **`userId`** where applicable per repository conventions).
- Stores **credentials** only as **opaque references** to a **tenant secret backend** — **GCP Secret Manager** (default on GKE) or **Supabase Vault** (alternative for Supabase-hosted stacks — **§1.7**, **§4**) — **never** plaintext in app tables.
- Integrates with **Workflow Manager** and **schedulers** for **pull-based sync** and (in Phase 2+) **webhook ingress** into the same **changelog** semantics.

#### 1.2 Relationship to adjacent specifications

| Concern | Owned in |
|---------|----------|
| **Phased product requirements**, Phase 1 vendor catalog, admin UX policy (scoping copy, save validation, write-only keys) | [`Askable-Integrations-Management-Plan.md`](./Askable-Integrations-Management-Plan.md) |
| **Tool-use skills**, `toolCall` vs `agentInstructions` | [`Agent-Skills-Design-Doc.md`](./Agent-Skills-Design-Doc.md) |
| **Runtime topology**, control vs data plane, pod classes | **B7**; [`B7-Agent-Execution-Runtime-Architecture-Design.md`](./B7-Agent-Execution-Runtime-Architecture-Design.md) |
| **Workflow durability**, instance correlation, scheduler ticks | [`Askable-Workflow-Manager-Design-Specification.md`](./Askable-Workflow-Manager-Design-Specification.md); build plan row **4** / **8** |
| **Registry / compiler** agent dispatch patterns | [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) **§D.1.2** |
| **Prisma / multi-tenancy** field conventions | [`packages/database/prisma/schema.prisma`](../../../../../packages/database/prisma/schema.prisma) (shared schema; add tables with comments + migrations per repo process) |
| **CMS-driven** operator and website content | **`/cms/*`** (or app-specific CMS tree per repository rules) |

#### 1.3 Terminology

| Term | Meaning |
|------|--------|
| **Operation** | One registered capability: stable `opId`, Zod input, field-map contract, optional cadence metadata, single `run*` entrypoint (Management Plan **§4.8**). |
| **Adapter** | Vendor-specific HTTP/SDK module; no business policy beyond minimal request shaping. |
| **Router** | After **`connectionId`** resolves to a **`IntegrationConnection`**, selects adapter + default field maps from **`connection.vendor`** (Phase 3+: federation / merge stays out of Phase 1). |
| **AdapterBinding** | Struct produced by **L5**: `tenantId`, `connectionId`, `vendor`, **`secretRefHandle`**, **`effectiveFieldMap`**, optional **`writeAllowlist`**, **`profileContentHash`**, **`connectorVersion`** — consumed by **`run(ctx)`**. |
| **Effective field map** | `merge(perVendorDefaults, tenantOverrides)` validated by **`fieldMapSchema`** for the **`opId`** (**§2.3**, **§3.3**). |
| **Integration runner** | Process boundary that resolves `tenantId` → connection → secret ref → invokes **shared outbound client** → operation `run*`. |
| **Changelog / sync event** | Internal durable event representing **upsert**, **tombstone**, or **batch boundary** for downstream consumers (agents, optional knowledge handoff). Same stream for **pull** (P1) and **webhook** (P2+). |
| **Soft delete** | Connection marked inactive / `deletedAt`; runners **fail closed** — Management Plan **§4.5.2**. |

#### 1.4 In scope (Phase 1 — normative)

- **Persistence models** (names illustrative until Prisma lands): `IntegrationConnection`; **normalized profile** **`IntegrationProfile`** (header per **`connectionId`**) + **`IntegrationProfileOpConfig`** child rows (**§3.1**); **`IntegrationChangelogFact`** (**§3.5**); **`IntegrationAuditEvent`**; optional **`IntegrationSyncState`** / cursor store per **`connectionId` + `opId`**.
- **Secret reference** storage + runtime resolution via **`IntegrationCredentialsProvider`** (**GCP Secret Manager** default; **Supabase Vault** alternative — **§1.7**, **§4**).
- **Shared outbound HTTP layer**: timeouts, **bounded retries** for idempotent GETs and safe operations, **`429` / `Retry-After`** handling, **per-tenant baseline limits** (concurrency and/or requests-per-minute — see **§8**).
- **Operation modules** + **vendor adapters** + **router** per Management Plan **§9**.
- **Admin UI** in Askable (or designated admin app): add/rotate key with **§4.5.1** + **§4.5.2**; profile edit for maps + cadence (operator-assisted).
- **Skills**: YAML (or DB) `toolCall` entries pointing at registered `opId` values.
- **Pull sync**: scheduler or WM-driven jobs with **cursor** persistence and **changelog** emission.
- **Telephony**: Askable-native **outbound trigger** + **inbound transcription webhook** (verify tenant, audit).

#### 1.5 Deferred (explicitly Phase 2+)

- Tenant **OAuth** connect UI and token refresh service (**Phase 2**).
- **Inbound vendor webhooks** as first-class HTTP routes (**Phase 2**), unified into changelog (**Management Plan §5**).
- **Dedicated integrations microservice** (**Management Plan §3 Option B**) — optional when scale/compliance dictates (**Phase 2/3**).
- **Marketplace**, third-party connector SDK, sandbox tenants (**Phase 3**).
- Full **multi-source merge** / federation (**Phase 3**).

#### 1.6 Forward-compatibility principles (non-negotiable)

1. **`opId` and canonical DTOs** remain stable; vendor drift is absorbed by **`connectorVersion` / profile versioning** and adapters — not by renaming public tool ids casually.
2. **`IntegrationConnection`** persists **`authType`** and OAuth-oriented columns (**`oauthIssuer`**, token/ref placeholders) as **first-class Prisma fields**; Phase 1 populates **`authType = api_key`** (or vendor token variant); OAuth connect flows fill them in Phase 2 without schema churn.
3. **Changelog envelope** includes `source: pull \| webhook \| manual` even if P1 only emits `pull` \| `manual`.
4. **Runner** resolves credentials through an **`IntegrationCredentialsProvider`** interface; Phase 1 ships **GCP Secret Manager**; **Supabase Vault** implements the same contract (**§1.7**, build plan **H12**).

#### 1.7 Phase 1 engineering decisions (normative — locked)

| Decision | Resolution |
|----------|------------|
| **Secret store (multi-tenant keys)** | **Two Phase 1 backends** — env **`INTEGRATION_SECRET_BACKEND`**: **`gcp_secret_manager`** (default, GKE) \| **`supabase_vault`** (Supabase-hosted). DB stores **opaque refs only** (**§4**). **`IntegrationConnection.secretBackend`** (or equivalent) records which backend owns each row (**H12**). |
| **GCP Secret Manager (default)** | Tenant material in **`projects/…/secrets/…`**; DB **`secretResourceName`** + **`secretVersion`** pointer. Worker **workload identity** / ADC (**§14**). Implemented: **`GcpSecretManagerCredentialsProvider`** (build plan **H2**). |
| **Supabase Vault (alternative)** | Tenant material in [**Supabase Vault**](https://supabase.com/docs/guides/database/vault) (pgsodium) on shared Postgres; DB stores **Vault secret id** (and optional logical name) — **not** plaintext. Resolver uses **service role** / server-side Vault API from integration workers or trusted Admin API path. Implemented: **`SupabaseVaultCredentialsProvider`** (build plan **H12**). |
| **Profile persistence** | **Normalized relational model**: e.g. **`IntegrationProfile`** (header row per **`connectionId`**: cadence, dedupe template, **`profileContentHash`**, pinned **`connectorVersion`**) plus **`IntegrationProfileOpConfig`** child rows keyed by **`(profileId, opId)`** for **field maps**, **filters**, **`writeAllowlist`**. Avoid a single unstructured JSON blob as the sole source of truth. |
| **Trust field maps on run** | **`profileContentHash`** (or **`profileVersion`** as deterministic hash string) recomputed **on every profile save**. Runner passes **`binding.profileContentHash`**; **no full map re-fetch** needed if hash matches persisted value; on mismatch **reject** (stale coordinator or race). Optionally **reload** profile once and retry compare — ADR fine-tuning only. |
| **Key rotation** | **Versioned handoff** after validate-on-save ping: **GCP SM** — new **`AddSecretVersion`** then DB pointer update (**§4.2**); **Supabase Vault** — new secret version / replacement id then DB pointer update (**§4.3**). Short DB transaction **after** backend write succeeds. Prior versions **retained** per backend retention policy until ops runbook **Destroy** (dual-control). |
| **Soft delete + secret retention** | On connection **soft delete**: **disable new outbound usage** (`fail closed` **before** secret fetch — Management Plan §4.5.2); **do not** purge secret material immediately — **retain** for audit/compliance (**GCP SM** versions disabled per runbook; **Vault** secrets retained until governed delete). |
| **Audit sink** | **Dedicated** **`IntegrationAuditEvent`** append-only store (Phase 1). Operational cross-links to B1.5 activity views are allowed; **do not** replace durable integration audit rows (**§9**). |
| **Changelog substrate (Phase 1)** | **Postgres** append-only **`IntegrationChangelogFact`** table — **§3.5** documents alternatives (WM / Redis) and why PG is chosen for Phase 1. |
| **Outbound defaults** | **§8** defines **recommended defaults**; all **numeric tunables** are **environment-configurable** (no hard-coded-only limits). |
| **Mutating retries (CRM / email)** | Each mutating **`op`** exports **`mutatingRetryPolicy`** (eligible HTTP codes, max attempts, backoff, **`idempotencyKey`** derivation when supported). **`IntegrationOutboundClient`** applies it so safe mutating ops are retried (**§8**). |
| **Multi-connection CRM** | Callers **must** pass **`connectionId`** explicitly in **`inputSchema`** (skills / WM payload / scheduler envelope). Runner **never** guesses among multiple CRM connections (**§11**). |
| **`connectorVersion` format** | **String:** **`{adapterPackagePrefix}@{semver}`**, e.g. `hubspot-crm@1.2.0`, `salesforce-rest@2.0.1`. Bump **semver** when default maps / adapter breaking behavior changes. **Pinned on profile header** alongside **`profileContentHash`**. |
| **Telephony (Phase 1)** | **Internal service-to-service** call: **Askable / Gentic** → **integrations worker** executor using a **tenant-scoped integration bearer** (“**tenant token**”) minted server-side (**short TTL**, **audience-bound** — document in IAM ADR). No browser exposure. **`phone.call.trigger`** resolves via internal route; **`phone.transcription.accept`** verifies same trust model (**§7**). |
| **Calendar (Phase 1)** | Minimal surface for **meeting lifecycle** only: **`calendar.meeting.create`**, **`calendar.meeting.cancel`** (see **§7**). |
| **Runtime placement** | Integration **`run*`** executes on **Kubernetes worker pods** (**B7**) via **agent-runtime** / WM step dispatch — see **§14**. |
| **Monorepo package** | **`packages/integrations`** — canonical types, runner, outbound client, **`ops/`**, **`adapters/`** (**§2**). |
| **`authType` on connection** | **`IntegrationConnection.authType`** column (**`api_key`** \| **`oauth`** \| **`smtp`** \| …); Phase 1 connections use **`api_key`** (or vendor-equivalent); reserve **`oauthIssuer`**, **`oauthClientRef`**, **`webhookSubscriptionId`** (nullable) for Phase 2 — **not** placeholder-only JSON (**§3.1**). |
| **Phase 1 metrics** | **Required counters** for all integration actions + **API/outbound** layer; **granular error counters** by classification / HTTP / vendor code; **minimal latency** instrumentation (**§9.2**). |

---

### 2. High-level architecture

```mermaid
flowchart TB
  subgraph surfaces [Surfaces]
    Admin[Askable Admin UI]
    Agent[Agent runtime / WM step]
  end
  subgraph control [Integration control plane]
    Runner[Integration runner registry]
    Outbound[Shared outbound HTTP client]
    Audit[Audit emitter]
    Limits[Tenant limiter + retry policy]
  end
  subgraph data [Configuration & secrets]
    DB[(Supabase / Prisma tables)]
    SM[GCP Secret Manager]
    Vault[Supabase Vault]
  end
  subgraph vendors [Vendor plane]
    Adapters[Adapters HubSpot SFDC ...]
  end
  Admin --> Runner
  Agent --> Runner
  Runner --> DB
  Runner --> SM
  Runner --> Vault
  Runner --> Limits
  Limits --> Outbound
  Outbound --> Adapters
  Runner --> Audit
```

- **Operations** declare **intent**; **runner + outbound client** enforce **tenant limits**, **retries**, and **redaction** consistently.
- **Adapters** are **pure-ish** HTTP: accept resolved auth header/session from provider, return typed raw payloads.

**Repository placement (Phase 1 — normative):**

| Area | Location |
|------|----------|
| Canonical types + outbound client + runner | **`packages/integrations/`** (package root) |
| Credentials providers | `packages/integrations/src/credentials/` — **GCP SM** (**H2**), **Supabase Vault** (**H12**); env **`INTEGRATION_SECRET_BACKEND`** |
| Operation modules | `packages/integrations/src/ops/<opId>/` (illustrative) |
| Vendor adapters | `packages/integrations/src/adapters/<vendor>/` |
| Admin routes / UI | `apps/askable/src/...` (minimal) + **`packages/ui`** components |
| CMS copy (scoping instructions) | `apps/askable/cms/` (or repo-standard CMS root) |

#### 2.1 Platform layers — responsibilities and boundaries

The integration stack is intentionally **layered** so **policy**, **configuration**, and **vendor I/O** stay separable for review and reuse. Layers **L5–L7** embody Management Plan **§9** (operation module + adapters + tenant persistence).

| Layer | Owns | Consumes | Must not |
|-------|------|----------|----------|
| **L1 — Surfaces** | Askable **Admin** connections UI, CMS-driven scoping panels; future tenant self-service | Authenticated **`tenantId`** / operator context | Resolve or render **full** API keys post-save; call vendor APIs from the browser |
| **L2 — Connection & credential** | `IntegrationConnection`, **opaque `secretRef`**, **`secretBackend`**, optional key **fingerprint**, **`authType`** placeholders, soft delete (**§4**) | **`IntegrationCredentialsProvider`** → **GCP SM** or **Supabase Vault** | Store plaintext tenant secrets in application tables |
| **L3 — Policy & capability** | **B7.3** tier per **`opId`**, outbound **concurrency / RPM** caps, tenant tool allowlists | Connection + profile rows | Encode vendor endpoint trees or full JSON Schemas for every vendor |
| **L4 — Configuration (profile)** | **Field maps**, **filters/object scope**, **cadence** (`cron` + `timeZone` + dedupe templates), CRM **`writeAllowlist`** | Op-level **`fieldMapSchema`** validation on save | Mutate external systems without **`run*`** |
| **L5 — Integration runner** | Connection → **`AdapterBinding`** → invoke **`run(ctx)`**; correlation + tier checks | Credentials provider + outbound client | Inline vendor HTTP in arbitrary code paths |
| **L6 — Shared outbound HTTP** | Timeouts, **bounded retries**, **`429` / `Retry-After`**, classification of errors | Adapter-built `Request` objects | Apply **field map** logic |
| **L7 — Vendor adapters** | Base URLs, headers, paging, vendor quirks; thin **raw → adapter-DTO** shaping if needed | Ephemeral secret bytes for one request batch | Duplicate **L3–L4** business rules |
| **L8 — Observability & changelog** | **Audit** events, metrics, **changelog** rows, **sync cursors** | Runner outcomes only | Persist credentials |

```mermaid
flowchart LR
  L1[L1 Surfaces]
  L2[L2 Connection]
  L4[L4 Profile]
  L3[L3 Policy]
  L5[L5 Runner]
  L6[L6 Outbound]
  L7[L7 Adapter]
  L1 --> L2
  L2 --> L5
  L4 --> L5
  L3 --> L5
  L5 --> L6 --> L7
```

#### 2.2 Control plane vs data plane (integrations)

| Plane | Carries | Examples |
|-------|---------|----------|
| **Control** | Triggers, **status**, **`correlationId`**, **`wmInstanceId`**, compact **tool args** | WM / scheduler payloads listing **`opId`**, **`connectionId`**, **`profileContentHash`**, pinned **`connectorVersion`** |
| **Data** | Vendor response bodies, projected **canonical DTOs**, **changelog** facts | Paginated CRM results; outbound email MIME |

Keep **WM transition payloads** reference-heavy where global **B7.1** control-size guidance applies.

#### 2.3 Unified category API, router, and effective field map

- **`opId`** is the stable **category-level** capability (e.g. `crm.contacts.read`) seen by Skills and workflows.
- **Router** selects **L7** using **`IntegrationConnection.vendor`** **after** the caller has supplied a concrete **`connectionId`** (**§1.7**). When **multiple** active connections exist for the same vendor, the runner **must not** infer which to use.
- **`effectiveFieldMap = merge(defaultFieldMap[vendor], tenantProfile.fieldMapOverrides)`** and **must validate** against the operation's **`fieldMapSchema`** before execution.
- **`AdapterBinding` (illustrative):** `{ tenantId, connectionId, vendor, secretRefHandle, effectiveFieldMap, writeAllowlist?, profileContentHash, connectorVersion }` passed into **`run(ctx)`** — **`profileContentHash`** pins the validated configuration snapshot (**§3.3**).

#### 2.4 Execution paths

| Path | Entry | Durable artifacts |
|------|-------|-------------------|
| **Interactive** | Agent **`toolCall`** or WM dispatch → **integrations runner on worker pods** (**§14**) | Audit; **IntegrationChangelogFact** when op emits changelog |
| **Scheduled pull** | WM / **`wm:scheduler-tick`** matches profile **cron** | **Cursor** updates; **`IntegrationChangelogFact`** segments (**§3.5**) |
| **Webhook (Phase 2+)** | Signed ingress route (**worker / edge** — ADR) | Same **changelog** envelope with `source: webhook` |

---

### 3. Data model (Phase 1 — conceptual)

#### 3.1 Conceptual entities

Until Prisma names are finalized, implementations **must** preserve:

| Entity | Required fields / behavior |
|--------|----------------------------|
| **IntegrationConnection** | `tenantId`; `vendor` enum/string; display label; **`authType`** enum/string (**`api_key`** default in P1; **`oauth`** \| **`smtp`** reserved); **`secretBackend`** **`gcp_secret_manager`** \| **`supabase_vault`** (default per deployment env when row created — **H12**); **opaque `secretRef`**: for GCP SM — **`secretResourceName`** + **`secretVersion`**; for Vault — **secret id** (+ optional name) — **never** plaintext; nullable **`oauthIssuer`**, **`oauthClientRef`** for Phase 2 OAuth; optional **`webhookSubscriptionId`**; `status` **active \| soft_deleted**; optional `deletedAt`; timestamps. |
| **IntegrationProfile** | **Header row** per **`connectionId`**: `tenantId`; `connectionId` FK; **cadence** (**`cron`** + **`timeZone`** + **`dedupeKey` template**); **`profileContentHash`** (deterministic fingerprint of normalized config — **§3.3**); pinned **`connectorVersion`** (`{adapter}@{semver}` — **§1.7**). |
| **IntegrationProfileOpConfig** | Child rows **`(profileId, opId)`**: merged **field maps**, **filters / object scope**, CRM **`writeAllowlist`**, op-specific knobs. Served to runners as **`effectiveFieldMap`** per op after validation. |
| **IntegrationChangelogFact** | Append-only changelog rows (**§3.5**): dedupe-safe upsert/tombstone stream for downstream consumers. |
| **Sync cursor state** (`IntegrationSyncState`) | `tenantId`; **`connectionId`**; **`opId`**; **`cursor`** / **`updatedSince`**; `lastSuccessAt`; `lastError` (truncated). |
| **IntegrationAuditEvent** | Append-only: `tenantId`, **`connectionId`**, **`opId`**, tier, correlation ids, outcome, latency, redacted summary; **never** secret material (**§9**). |

All queries **must** filter by **`tenantId`** (and enforce via API layer, not only UI).

#### 3.2 Relationships and cardinality

| Relation | Cardinality | Notes |
|----------|-------------|-------|
| Tenant → Connections | **1:N** | Callers supply **`connectionId`** on every **`run*`** envelope when ambiguity is possible (**§1.7**). A tenant may attach **multiple** CRM connections concurrently. |
| Connection → Profiles | **1:1 active header** *(recommended Phase 1 default)* → **N `IntegrationProfileOpConfig`** | Alternate history/version rows optional later; normalized child rows replace “one mega JSON blob” as source of truth. |
| **`(profileId, opId)`** → **`IntegrationProfileOpConfig`** | **0:1** per op surfaced on profile | Absence → op uses **defaults only** until tenant configures. |
| (`connectionId`,`opId`) → Cursor | **1:1** | Opaque **`cursor`** strings are adapter-defined. |
| Connection → Audit / changelog | **1:N** | Retention governed by compliance. |

**Invariant:** **Soft-deleted** connections cannot run; runners **reject** before secret resolution (**Management Plan §4.5.2**).

#### 3.3 Field mapping — technical design

**Role:** Translate **vendor-specific** shapes to **canonical** keys (and the reverse for **writes**) so **`opId`** and **skills** stay stable while vendors evolve.

| Element | Responsibility |
|---------|----------------|
| **Canonical keys** | Declared once per canonical type (e.g. `GenticContact`) alongside Zod **`genticContactSchema`**; operations **whitelist** which keys each **`opId`** may emit or accept. |
| **Vendor paths (LHS)** | Strings interpreted by **`applyMap`** (dot paths or adapter-specific flattening documented per **L7** module). **`fieldMapSchema`** constrains LHS pattern where possible (regex / max length). |
| **RHS (values)** | **Must be** enumerated canonical slots for that op — prevents arbitrary property injection into DTOs. |
| **`merge(default, override)`** | **`override` wins key collisions** on merge; full merged object is what **`fieldMapSchema` validates**. |
| **`applyMapIn(rawRecord, effectiveMap)`** | Build canonical partial object by reading LHS paths from **raw** vendor JSON. |
| **`applyMapOut(canonicalPatch, effectiveMap)`** *(writes)* | Invert mapping for PATCH/POST bodies **after** **`writeAllowlist`** intersection (**Management Plan §4.6.1**). |

**Validation pipeline (normative minimum — aligns with §1.7):**

1. On **profile save**, server merges **per-op** **`IntegrationProfileOpConfig`** rows with vendor defaults → validates each merged map/filters/write allowlists against registered **`fieldMapSchema` / companion Zod**.
2. On successful validation, atomically recomputes **`IntegrationProfile.profileContentHash`** covering **header + all op rows** (`connectorVersion`, cadence, each op config). Persist hash **before** emitting success to Admin UI.
3. On **run** (`interactive` **or** `scheduled`): runner loads **minimal header + hash** (+ target op row **only**); compares incoming **`binding.profileContentHash`** (tool arg / WM payload) to persisted value:
   - **Match** → trust configuration **without reloading full sibling op rows** (performance / race isolation).
   - **Mismatch** → **`fail_closed`** (**stale coordinator** or concurrent edit); **optional one reload + single retry** permitted by ADR if desired — **default Phase 1: fail**.
4. **Soft-deleted** connections short-circuit **before** hash compare / secret fetch (**Management Plan §4.5.2**).

**Drift:**

- Bump **`connectorVersion`** when adapter package defaults or normalization changes incompatibly (string **`{adapter}@{semver}`**).
- Any tenant edit to cadence/maps/allowlists bumps **`profileContentHash`** deterministically — include hash in **WM / scheduler** payloads (**§10**).

**Phase 2+:** Cached **vendor schema snapshots** validate maps against live metadata (Management Plan **§2.1**).

#### 3.4 Illustrative profile JSON (non-normative — **logical projection** of normalized rows)

The **authoritative model** is relational (**§3.1**). The composite JSON below mirrors what Admin serializers / debugger tools may expose.

```json
{
  "profileContentHash": "sha256:…",
  "connectorVersion": "hubspot-crm@1.0.0",
  "opConfigs": {
    "crm.contacts.read": {
      "fieldMap": { "properties.email": "email", "properties.lastmodifieddate": "updatedAt" },
      "filters": { "listMembership": "optional-segment-id" }
    },
    "crm.contacts.update": {
      "fieldMap": { "properties.notes": "notes" },
      "writeAllowlist": ["notes", "summary"]
    }
  },
  "cadence": {
    "cron": "0 */6 * * *",
    "timeZone": "Asia/Kolkata",
    "dedupeKeyTemplate": "crm:contacts:pull:{tenantId}:{connectionId}"
  }
}
```

#### 3.5 Changelog, cursors, and idempotency

- **Cursor store:** **`IntegrationSyncState`** keeps vendor-defined **`cursor`** / **`updatedSince`** plus **`lastSuccessAt`**, **`lastError`** (truncated). Adapters serialize/deserialize opaque tokens.
- **Chosen Phase 1 changelog substrate:** **Postgres** append-only table **`IntegrationChangelogFact`** (name illustrative) queried by **`tenantId`**, **`connectionId`**, **`opId`**, time, **`externalId`**. Each row minimally includes: **`tenantId`**, **`connectionId`**, **`opId`**, **`source`** (`pull` \| `manual` \| future **`webhook`**), **`externalId`**, **`changeType`** (`upsert` \| `tombstone`), **`profileContentHash`**, optional canonical **payload fingerprint**, **`changelogBatchId`**, ingest timestamp.
  - **Rationale:** co-located with **`IntegrationSyncState`** and profile tables → **same transaction boundaries** when persisting cursor + changelog segments; simplest **replay / forensic** queries for Phase 1; avoids introducing a separate streaming backbone before scale requires it.
  - **Alternatives (documented — Phase 2+):**
    | Option | Upside | Tradeoff vs PG fact table |
    |--------|--------|---------------------------|
    | **WM durable step / journal** emission | Executes exactly inside workflow semantics | Harder cross-tenant analytic SQL; coupling to WM storage |
    | **Redis Streams / Kafka** | High-ingest fanout | Operational burden; ordering + compaction policies; Phase 1 overkill |
    | **Unified “telemetry only” logs** | Cheap | Weak **strong idempotency** & tenant-scoped replay guarantees without extra work |

- **Dedupe key:** `(tenantId, connectionId, externalId, changeType[, changelogBatchId])` **unique index** recommended — survives **at-least-once** schedulers / WM retries (**§10**).

**Note:** Operational metrics / traces (**§9**) complement but **do not replace** changelog facts for **CRM handoff correctness**.

---

### 4. Credential lifecycle and secret backends

Normative alignment: Management Plan **§4.3.1**, **§4.5.2**; build plan **§H** **H2** (GCP SM), **H12** (Supabase Vault).

#### 4.0 Tenant secret backends (multi-tenant key management)

| Backend | Env value | When to use | DB pointer shape |
|---------|-----------|-------------|------------------|
| **GCP Secret Manager** | `gcp_secret_manager` (**default**) | GKE worker pods with workload identity; secrets colocated in GCP | **`secretResourceName`** + **`secretVersion`** |
| **Supabase Vault** | `supabase_vault` | Deployments whose authoritative Postgres is **Supabase**; keys stay in **Vault** boundary | **Vault secret id** (uuid) + optional logical name |

**Selection rules:**

- Set **`INTEGRATION_SECRET_BACKEND`** once per **environment** (worker deployment + Admin save path that writes secrets).
- Each **`IntegrationConnection`** row **`secretBackend`** must match the backend that created its ref (**H12**); resolver **rejects** cross-backend mismatch (fail closed).
- **`createIntegrationStack`** / **`createIntegrationRunnerStack`** wire the active **`IntegrationCredentialsProvider`** implementation from env (**`packages/integrations`**).

**Common invariants (both backends):**

- Plaintext API keys exist **only** in TLS request bodies at save time and in **ephemeral RAM** during **`getAuthHeaders`** / outbound batch (**§6.1**).
- Validate-on-save **read-only** vendor ping **before** persisting any backend write; **401/403** → no ref persisted (**Management Plan §4.5.2**).
- Runners **fail closed** on **soft-deleted** connections **before** secret resolution.

#### 4.1 Shared lifecycle steps

| Step | Behavior (backend-agnostic) |
|------|-----------------------------|
| **Save key** | Plaintext over **TLS** only; **read-only** validation ping; reject on auth failure; **no** DB ref on failure. |
| **Persist** | Write to active backend → then DB transaction for opaque ref + **`secretBackend`** + fingerprint suffix for masked UI. |
| **Read path** | Load connection → verify **`secretBackend`** matches env provider → resolve secret → RAM only for request batch; **never** log raw bytes. |
| **Rotate** | Stage new material in backend → validate → atomic DB pointer update → drain traffic before destructive delete of old version (**§1.7**). |
| **Soft delete** | Mark **`soft_deleted`**; runners reject before fetch; retain secret material for compliance window per runbook. |

#### 4.2 GCP Secret Manager path (default)

| Step | Behavior |
|------|----------|
| **Persist** | **`AddSecretVersion`** on **`projects/…/secrets/…`**; store **`secretResourceName`** + version pointer after success. |
| **Read path** | **`AccessSecretVersion`** via workload identity / ADC (**§14**). |
| **Rotate** | New SM version → DB pointer update → optional **`DisableSecretVersion`** on old version after soak. |
| **Soft delete retention** | Do not **Destroy** SM versions immediately; ops runbook governs delayed purge. |

Implementation: **`GcpSecretManagerCredentialsProvider`**, env **`INTEGRATION_GCP_PROJECT_ID`** (build plan **H2**).

#### 4.3 Supabase Vault path (alternative)

| Step | Behavior |
|------|----------|
| **Persist** | Create or update secret via **Vault** API / SQL functions (`vault.create_secret`, etc. per Supabase docs); store returned **secret id** on **`IntegrationConnection`** (reusing **`secretResourceName`** column as opaque id string **or** dedicated column per **H12** migration — ADR). |
| **Read path** | Server-side **decrypt** through Vault with **service role** credentials available only to integration workers and trusted Admin API — **not** to browsers or tenant JWTs. |
| **Rotate** | Write new Vault secret (or version policy per Supabase) → update DB pointer after validation ping → retire old secret id per runbook after drain. |
| **Soft delete retention** | Connection inactive in app DB; Vault secret **retained** until compliance-approved delete (same ethos as GCP SM). |

Implementation: **`SupabaseVaultCredentialsProvider`**, env **`INTEGRATION_SECRET_BACKEND=supabase_vault`** (build plan **H12**). Requires Supabase project with **Vault** enabled and RLS/IAM posture documented in security ADR.

---

### 5. Admin UI (Phase 1)

Normative alignment: Management Plan **§4.5.1**, **§4.5.2**.

- **Scoping instructions:** rendered from **CMS-backed** structured content keyed by `(vendor, connectionKind)`.
- **Save flows:** validation ping; error mapping; masked display; Replace key; soft delete confirmation.
- **Profiles:** editor surfaces **per-op** maps/filters/allowlists backed by **`IntegrationProfile` + `IntegrationProfileOpConfig`** — may present as structured form **or** JSON that round-trips through the same validation + **`profileContentHash`** recompute (**§3.3**).

#### 5.1 CMS scoping bundles (Phase 1 normative)

Expose vendor copy from **`/cms/*`** (e.g. `apps/askable/cms/`) using stable keys such as **`integration.scoping.{vendor}.{connectionKind}`** (e.g. `integration.scoping.hubspot.crm`, `integration.scoping.salesforce.api`).

**Source of truth for permissions:** each bundle is derived from the **vendor’s official API / integration documentation** (scopes, roles, OAuth scopes, or private-app permission names — whichever the vendor documents). Product authors **must not** invent permission labels; they **map** documented names to the **Phase 1 `opId` set** only (**§7**, Management Plan **§4.6**) — e.g. HubSpot scopes needed for **`crm.contacts.read`** + **`crm.contacts.update`** (allowlisted writes) + send-only email + **`calendar.meeting.*`** + telephony ops as shipped.

Each bundle includes:

| Field | Content |
|-------|---------|
| **`title`** | Vendor + connection kind |
| **`steps`** | Console navigation + **verbatim** permission labels from vendor docs |
| **`requiredForOps`** | List of Phase 1 **`opId`** values this scoping satisfies (audit trail when vendor renames scopes) |
| **`antiPatterns`** | Excess permissions to avoid (admin, bulk export, etc.) |
| **`docLinks`** | Version-stable URLs to vendor official docs |

Phase 2 reuses the same loader for tenant self-service (**Management Plan §4.5.1**).

---

### 6. Integration operations — code contract

Normative alignment: Management Plan **§4.8**, **§9**.

Each operation **exports**:

1. **`opId`** constant.
2. **`inputSchema`** (Zod).
3. **`fieldMapSchema`** / merge helpers + vendor defaults.
4. **`cadenceContract`** metadata (`pull_only` \| future `webhook_capable`).
5. **`access`**: allowed connection vendors + max **B7.3** tier.
6. **`run(ctx)`** — receives **injected** `adapters`, `audit`, resolved **secretRef** handle; **does not** import raw env API keys for tenants.
7. **`mutatingRetryPolicy`** — **required export** for any mutating **`op`** (`PATCH`/`POST`/send) declaring **safe automated retries** (**§8.2**). Read-only ops omit or export **no-retry** sentinel.

Vendor HTTP **only** inside **adapters** or **adapter methods** passed on `ctx`.

#### 6.1 `IntegrationRunContext` (illustrative shape)

The runner assembles a **single context object** passed to **`run(ctx)`** so operations stay **testable** (inject mocks) and **free of global singletons**.

| Field | Type / role |
|-------|-------------|
| **`opId`** | Mirrors export constant. |
| **`tenantId`**, **`connectionId`** | Authorization + row scope. |
| **`binding`** | **`AdapterBinding`** from **§2.3** (`vendor`, `effectiveFieldMap`, **`writeAllowlist`**, **`profileContentHash`**, **`connectorVersion`**). |
| **`input`** | Parsed **`inputSchema`** output (cursors, filters **not** secrets). |
| **`credentials`** | Handle or closure: **`getAuthHeaders(): Promise<Record<string,string>>`** resolving secret **in RAM** only inside **L6**. |
| **`http`** | **`IntegrationOutboundClient`** (or narrow interface: `fetch`). |
| **`audit`** | Structured emitter (**§9**). |
| **`adapters`** | Named functions **per vendor** wired by router (e.g. `listContacts`, `patchContact`). |

**Rule:** No field on **`ctx`** may contain a **long-lived** plaintext API key string; only **`getAuthHeaders`** may materialize it per request batch.

#### 6.2 Operation module layout, growth, and cross-cutting code (normative guidance)

Recommendations below align implementation with **§2** layering and avoid duplicating **L6 / L8** inside every **`run*`**.

| Concern | Recommendation |
|---------|----------------|
| **Layout** | Keep **one operation module** (single **`.ts`** file or small folder **`ops/<opId>/index.ts`**) as the **source of truth** for that capability: **`opId`**, schemas, **`cadenceContract`**, **`access`**, **`run(ctx)`**. |
| **Growth** | When an op file exceeds roughly **200–300 lines**, split **`contract` vs `handler`**: e.g. **`<opId>.contract.ts`** (exports only **`opId`**, Zod schemas, field-map types, **`cadenceContract`**, **`access`**) and **`<opId>.ts`** (thin **`run`**) — *Option B* from platform design review — **or** extract pure **`mapRawToCanonical` / map utilities** into **`<opId>.mapping.ts`** (no HTTP, no secrets). |
| **Vendors** | Keep **router** + **vendor adapters** (**L7**) **separate**; **do not** embed full vendor HTTP or URL construction in the op module. The op orchestrates **`ctx.adapters.*`** only. |
| **Cross-cutting** | Implement **retries**, **per-tenant limits**, **`429` / `Retry-After`**, and (where applicable) **uniform audit invocation hooks** in **`IntegrationOutboundClient`** and/or a **thin runner wrapper** around **`run*`** (*Option F*) — **not** by copying retry/limit loops into each operation. Operations throw or return typed errors; **L6** classifies retryability (**§8.1**). |

#### 6.3 Illustrative naming — `crm.contacts.read` (implementation sketch)

The following pattern is the **recommended Phase 1 default**: **one reviewable module** that owns **identity + schemas + contracts + `run*`**, with **vendor HTTP** pushed out via **injected adapters** and the **router** (**Management Plan §4.8**, **§9**). Exact filenames are illustrative (`crm.contacts.read.ts` or `ops/crm/contacts/read/index.ts`).

| Plan item | Illustrative identifiers (this draft) |
|-----------|----------------------------------------|
| **One `opId` + one `run*`** | `CRM_CONTACTS_READ_OP_ID`, **`runCrmContactsRead`** |
| **Input Zod** | **`crmContactsReadInputSchema`** |
| **Field map + defaults** | **`defaultFieldMapByVendor`**, **`mergeFieldMap`**, **`crmContactsReadFieldMapSchema`** |
| **Cadence contract** | **`crmContactsReadCadenceContract`** (hints only; **real cron** lives on **`IntegrationProfile`** / scheduler — **§3.4**, **§10**) |
| **Access / tier** | **`crmContactsReadAccess`** |
| **No vendor HTTP in op module** | **`adapters.listContactsRaw`** (or equivalent) **injected** on **`ctx`**; HubSpot / Salesforce HTTP lives **only** in **adapter modules** |
| **No plaintext secrets** | **`secretRef`** (or **`secretRefHandle`**) **only** on **`ctx.connection`** / **`binding`** — resolved via **`credentials`** / **L6**, never logged or returned to UI |

**Design recommendation** (normative expansion: **§6.2**):

| Piece | Suggestion |
|-------|------------|
| **Layout** | Keep **one op module** (file or small folder) as the **source of truth** for that capability. |
| **Growth** | If the file exceeds **~200–300 lines**, split **contract** (*Option B*) or extract pure **`mapRawToCanonical`** to **`*.mapping.ts`**. |
| **Vendors** | Keep **adapters + router** separate; **do not** merge full HTTP into the op file. |
| **Cross-cutting** | Implement **retries**, **per-tenant limits**, **audit shape** in **shared outbound client** or **runner wrapper** (*Option F*), **not** inside every **`run*`**. |

---

### 7. Catalog (Phase 1 operations)

Detailed vendor matrix: **Management Plan §4.6**, **§4.6.1**.

Minimum **op ids** to plan for (implement in priority order per sprint):

| Domain | Representative `opId` values |
|--------|--------------------------------|
| CRM | `crm.contacts.read`, `crm.contacts.update` (allowlisted fields) |
| Email | `email.send` |
| Calendar (Phase 1 — **meeting lifecycle only**) | **`calendar.meeting.create`**, **`calendar.meeting.cancel`** — shared canonical DTO family across providers; **no** free-form calendar browsing in P1 |
| Phone | `phone.call.trigger`, `phone.transcription.accept` |

**Telephony trust model (Phase 1 — §1.7):** Askable / Gentic **agent-runtime** or voice bridge issues an **internal** HTTPS call to the **integrations worker** using a **short-lived tenant-scoped bearer** (“**tenant token**”, audience-bound). **`phone.call.trigger`** is **not** a browser-exposed vendor secret path. **`phone.transcription.accept`** **validates** the same **service identity + tenant token** (or mTLS **+** token, per IAM ADR) before accepting webhook bodies and emitting downstream **`IntegrationChangelogFact`** / CRM bridge events.

---

### 8. Outbound resilience & tenant limits (Phase 1 foundation)

**Rationale:** Prevents abusive or accidental **thundering herd** across tenants and aligns with vendor **rate limits**. Full **circuit breaking** and per-vendor quotas may deepen in Phase 2/3.

**Numeric defaults (recommended — all overridable via environment / platform config — §1.7):**

| Tunable | Default (start here) | Env / config key (illustrative) |
|---------|----------------------|----------------------------------|
| **Connect timeout** | **5s** | `INTEGRATION_HTTP_CONNECT_TIMEOUT_MS` |
| **Read timeout** | **25s** (adapter may lower) | `INTEGRATION_HTTP_READ_TIMEOUT_MS` |
| **Max attempts — idempotent reads** | **4** total (1 + 3 retries) | `INTEGRATION_READ_MAX_ATTEMPTS` |
| **Base backoff — reads** | **250ms** exp ×2 cap **8s** + jitter | `INTEGRATION_READ_BACKOFF_MS`, `INTEGRATION_READ_BACKOFF_MAX_MS` |
| **Max concurrent outbound / tenant** | **8** integration lane | `INTEGRATION_TENANT_MAX_CONCURRENCY` |
| **Tenant RPM ceiling (soft)** | **120** (optional enforcement P1) | `INTEGRATION_TENANT_MAX_RPM` |
| **429 honor `Retry-After` cap** | Min(header, **60s**) | `INTEGRATION_RETRY_AFTER_MAX_MS` |

| Concern | Phase 1 normative baseline |
|---------|----------------------------|
| **Timeouts** | Resolve from table above; **adapters may tighten** per vendor SLO. |
| **Retries — reads** | **`GET`/list pages:** bounded retries per **`IntegrationReadRetryPolicy`** (defaults from table) + **`Retry-After`** on **429**. |
| **Retries — mutating (`PATCH`/`POST`/send)** | **Never implicit.** Each mutating **`op`** **exports `mutatingRetryPolicy`** (**§6**, **§8.2**). **`IntegrationOutboundClient`** **must** apply it so **eligible** CRM/email mutating calls **actually retry** when policy says so. |
| **Per-tenant limits** | Concurrency + optional RPM from table; **exceeded** → **`TenantIntegrationLimitError`** (fail fast, WM may retry whole step). |
| **429 / 503** | Classify via **§8.1**; optional **degraded** connection health (**Phase 2**). |

Implementation **must** centralize this in **`IntegrationOutboundClient`** (name illustrative), not duplicate per adapter or inside each **`run*`** (**§6.2** cross-cutting row).

#### 8.1 Error classification & propagation

| Class | Typical signals | Retry? | Surfacing |
|-------|-----------------|--------|-----------|
| **Auth / credential** | **401**, **403**, invalid grant | No (surface to admin; invalidate connection health OK in P2) | Map to **`IntegrationAuthError`** |
| **Rate limit** | **429**, Retry-After | Yes (**L6** honors header + cap) | Count metric; backoff |
| **Transient transport** | **503**, timeouts, resets | Bounded for **safe** ops only | Retryable flag for scheduler |
| **Payload / validation** | **400**, malformed map, vendor rejects field | No | Bubble to **`run`** as failure audit |
| **Tenant limit exceeded** | Local semaphore / RPM gate | Deferred / fail fast | Distinct **`TenantIntegrationLimitError`** for WM retry policies |

Structured errors propagate to **`IntegrationAuditEvent`** **`outcome`** + **redacted** `vendorErrorCode` field when stable.

#### 8.2 Per-operation mutating retry policy (`mutatingRetryPolicy`)

**Normative:** For every mutating **`op`**, export:

| Field | Role |
|-------|------|
| **`allowRetry`** | Master switch — default **`false`** unless op author proves safety. |
| **`maxAttempts`** | Total tries (e.g. **3**). |
| **`retryableHttpStatuses`** | e.g. `{408, 409, 425, 429, 500, 502, 503, 504}` **intersected** with vendor semantics. |
| **`idempotencyKeyBuilder`** | Optional hook: derive **stable** vendor idempotency header/body key from **`ctx.input`** + **`externalId`**. **Required** when **`allowRetry` is true** for non-idempotent HTTP verbs. |
| **`backoff`** | Exponential + jitter params (may inherit global mutating defaults via env). |

**`email.send`** example: **`allowRetry: true`** only when provider supports **idempotency key** + dedupe window; else **`false`** (avoid duplicate customer emails).

**`crm.contacts.update`:** enable retries **only** for **allowlisted partial PATCH** + idempotency token if vendor supports; **409 conflict** may be retryable **after** refetch sub-flow (op-internal, not blind L6 retry) — document per adapter ADR.

---

### 9. Audit & observability

- Emit dedicated, **append-only** **`IntegrationAuditEvent`** rows for **every** integration **`run*`** boundary (success/failure) and **meaningful partial batch milestones** during long pulls (**§1.7**). **B1.5 activity** streams may **reference** these events but **must not** be the sole durable audit trail for compliance queries.
- Correlate **`X-Correlation-Id`** / WM `instanceId` when invoked from workflows.
- **Metrics:** normative Phase 1 set in **§9.2** (counters required; latency minimal; errors granular).

#### 9.1 Minimum audit payload (Phase 1)

| Field | Required | Notes |
|-------|----------|--------|
| `tenantId`, `connectionId`, `opId` | Yes | Scope every row |
| `capabilityTier` / B7 level | Yes | As evaluated at **L3** |
| `outcome` (`success` \| `failure`) | Yes | Maps to **`IntegrationAuthError`** etc. (**§8.1**) |
| `latencyMs` | Yes | Runner wall clock |
| `correlationId` | If present | From caller headers |
| `wmInstanceId` / `wmStepId` | If WM-invoked | B1.5 trace |
| `httpStatus`, `vendorErrorCode` | If applicable | Redacted stable codes only |
| `recordCount`, `changelogBatchId` | For pulls | Helps replay debugging |

Secrets, raw tokens, **full** CRM bodies, **PII payloads** belong in **encrypted data-plane** stores only—not in audit rows (**Management Plan §4.3.1** ethos).

#### 9.2 Phase 1 metrics (normative)

**Principle:** **Counts are mandatory** for observability and spike detection; **latency is minimal** in Phase 1; **errors are granular** so dashboards can alert on specific codes.

| Layer | Required (Phase 1) | Deferred / minimal |
|-------|-------------------|---------------------|
| **Integration actions** | Counter per **`run*`** completion: labels **`tenantId`**, **`connectionId`**, **`opId`**, **`outcome`** (`success` \| `failure`), **`capabilityTier`** | Per-step internal sub-metrics beyond batch milestones |
| **Outbound / API (L6)** | Counter per vendor HTTP attempt: **`vendor`**, **`opId`**, **`httpMethod`**, **`httpStatus`** (or **`transport_error`**), **`retryAttempt`** index | Per-URL path cardinality (avoid label explosion) |
| **Errors (granular)** | Separate counters (or labeled counter) for: **`IntegrationAuthError`**, **`TenantIntegrationLimitError`**, **`429`**, **`503`**, plus **`vendorErrorCode`** (stable redacted code from adapter) and **`errorClass`** from **§8.1** — enables spike detection on e.g. sudden **`401`** or a specific CRM error code | Full exception stack traces in metrics backends |
| **Retries & limits** | `integration_outbound_retry_total`, `integration_tenant_limit_rejected_total` | — |
| **Latency** | **One** histogram (or summary) per **`run*`** wall clock — **`integration_run_duration_ms`** with **`opId`** + **`outcome`** | Per-hop adapter latency histograms, percentile SLO dashboards (Phase 2) |

Emit from **`IntegrationOutboundClient`** (API layer) and runner wrapper (action layer). **Do not** log secret material in metric labels.

---

### 10. Scheduling & Workflow Manager

- **Pull jobs** enqueue via existing **scheduler tick** (`wm:scheduler-tick` pattern) or WM **system** definition — follow [`Askable-Workflow-Manager-Design-Specification.md`](./Askable-Workflow-Manager-Design-Specification.md).
- Job payload carries **`tenantId`**, **`connectionId`**, **`opId`**, **`profileContentHash`**, **`connectorVersion`**, **`Idempotency-Key`** derived from dedupe template + time window where applicable — executed on **worker pods** (**§14**).

#### 10.1 Illustrative pull job envelope (non-normative)

```json
{
  "kind": "integration.pull",
  "tenantId": "tenant_…",
  "connectionId": "uuid",
  "opId": "crm.contacts.read",
  "profileContentHash": "sha256:…",
  "connectorVersion": "hubspot-crm@1.0.0",
  "cursorHint": null,
  "idempotencyKey": "crm:contacts:pull:tenant_…:uuid:2026-05-20T06:00:00Z",
  "source": "pull"
}
```

---

### 11. Skills & runtime wiring

- For each **`opId`** exposed to agents: define **SkillsRegistry** YAML **`toolCall`** (`name`, JSON Schema args, **`opId`** or stable tool name mapping table in runner).
- **Explicit `connectionId` (§1.7):** Skills / WM steps for **CRM**, **email**, and **calendar** **must** declare **`connectionId`** in **`inputSchema`** / tool args when **more than one** eligible active connection exists for the tenant + vendor family. **Runner fails closed** if **`connectionId`** is **missing** and **disambiguation is impossible**. (*Single-connection tenants* may use Admin “default connection” shortcut that **materializes** the id in the skill binding — still explicit at runner boundary.)

#### 11.1 Runtime hydration sequence (interactive)

1. **Authenticate** caller → **`tenantId`** (and **`userId`** if required).
2. **Resolve `opId`** from skill / WM step envelope.
3. **Load connections** filtered by **`tenantId`**, **`status=active`**, vendor allowed by **`op.access`**.
4. **Resolve `connectionId`** from tool args / payload — **error if ambiguous** (**§1.7**).
5. **Load profile header + op row** for **`(connectionId, opId)`**; **merge field maps**; **validate** schemas; compare **`profileContentHash`** from payload (if present) to DB (**§3.3**).
6. **Build `AdapterBinding`** (**§2.3**); enforce **L3** tier + limits token from limiter.
7. **Invoke** `run(ctx)` on **worker pod** (**§14**); **`ctx.http`** executes adapter calls through **L6** with **`mutatingRetryPolicy`** when applicable (**§8.2**).
8. **Emit audit** (**§9**) with outcome; return canonical DTO to agent/WM.

**Scheduled pulls** skip skill resolution; **step 1** is **`tenantId` + `profileContentHash` + `connectionId`** from WM payload (**§10**).

---

### 12. Phase 2 and 3 extension points (design — not Phase 1 deliverables)

| Extension | Mechanism |
|-----------|-----------|
| **OAuth** | `authType=oauth`; token rows or refs; refresh worker; consent screen URL; unchanged `opId` surface. |
| **Webhooks** | HTTP ingress route → verify signature → map to **`changelog`** same as pull processor. |
| **Dedicated service** | Move **Ingress + OAuth refresh** behind internal API; runner becomes client. Keep **same** `opId` and protobuf/JSON envelopes. |
| **Marketplace / SDK** | Third parties register adapters behind **`connectorVersion`** compatibility matrix; ops unchanged when possible. |

---

### 13. Open decisions (ADR candidates)

Remaining **non-locked** engineering choices (see **§1.7** for Phase 1 decisions already fixed):

| Topic | Options |
|-------|---------|
| **Teleport read models** | Whether CRM sync lands in Postgres mirror vs virtual read-through only in P1 |
| **Webhook secret rotation** | Per-tenant HMAC secrets in **GCP SM** / **Supabase Vault** vs shared signing keys |
| **Mixed backends in one org** | Single env **`INTEGRATION_SECRET_BACKEND`** vs per-tenant override — default **one backend per environment**; per-connection **`secretBackend`** supports migration windows only with explicit ADR |
| **Profile hash algorithm** | **SHA-256** canonical JSON vs **BLAKE3** — pick one for cross-service stability |
| **Tenant token minting** | SPIFFE / internal OAuth2 client credentials vs shared HMAC service (**telephony §7**) |

---

### 14. Runtime placement — worker pods (Phase 1)

**Normative (§1.7):** All integration **`run*`** execution that performs **vendor I/O**, **secret resolution**, **changelog/cursor writes**, and **retry loops** runs on **Kubernetes worker pools** behind **agent-runtime** / **WM** dispatch — **not** inside **Next.js** request threads (Admin UI remains **control plane only**).

| Concern | Guidance |
|---------|----------|
| **Why** | Long-running CRM pulls, **retry storms**, and **secret backend** access need **stable network identity**, **higher timeouts**, and **horizontal scale** independent of web RPS. |
| **Dispatch** | WM **system** definitions or scheduler tick enqueues jobs with **`tenantId`**, **`connectionId`**, **`opId`**, **`profileContentHash`** (**§10**). |
| **Identity** | **GCP SM path:** workload identity to Secret Manager. **Vault path:** server credentials to Supabase Vault API (no browser exposure). **Telephony** internal calls require **tenant token** validation at ingress (**§7**). |
| **Co-location** | Prefer **same cluster** as **agent-runtime** workers to minimize cross-AZ latency; cross-cluster allowed with **mTLS** ADR. |

---

### Appendix A — Phase requirements summary & deliverables

The following summarizes **design / engineering** obligations by phase. Product-level exit checklists remain in [**Management Plan §8**](./Askable-Integrations-Management-Plan.md).

#### Phase 1 — Design requirements & deliverables

| Area | Requirement | Deliverable |
|------|-------------|-------------|
| **Tenancy** | Every integration artifact scoped by **`tenantId`** | Prisma models + API guards |
| **Secrets** | No plaintext credentials in DB; **GCP SM** (default) or **Supabase Vault** (alternative) via **`IntegrationCredentialsProvider`**; env **`INTEGRATION_SECRET_BACKEND`** | **H2** + **H12** providers; infra bindings per backend |
| **Admin UX** | Scoping copy, validate-on-save, write-only display, rotate, soft delete | Askable admin pages + **`/cms/*`** content |
| **Operations** | One module per **`opId`** + adapters | **`packages/integrations`** |
| **Metrics** | Action + API counters; granular errors; minimal run latency | **§9.2** in runner + outbound client |
| **Routing** | Canonical tool → vendor router | Router + connection lookup |
| **Limits & retries** | Shared outbound client with tenant caps + bounded retries | **`IntegrationOutboundClient`** + tests |
| **Audit** | Durable audit per outbound / batch boundary | **`IntegrationAuditEvent`** dedicated table (**§9**) |
| **Sync** | Pull + cursor + changelog (`IntegrationChangelogFact`) | Scheduler/WM jobs + Postgres facts (**§3.5**) |
| **Runtime workers** | Vendor I/O on **Kubernetes worker pods**, not Next.js SSR | **§14** + **agent-runtime** / WM dispatch |
| **Skills** | `toolCall` maps to **`opId`** | Registry YAML updates |
| **Catalog** | CRM, Email, Calendar, Phone per Management Plan §4.6 | Adapters prioritized in implementation plan |

#### Phase 2 — Design requirements & deliverables

| Area | Requirement | Deliverable |
|------|-------------|-------------|
| **Tenant self-service** | Tenants manage connections/maps/cadence | Tenant admin UI reuse of P1 panels |
| **OAuth** | Connect, refresh, revoke | OAuth app config + token storage refs |
| **Webhooks** | Signed ingress → changelog | Ingress routes + idempotency store |
| **Schema drift UX** | Map editor + vendor snapshot warnings | Cached schema + preview API |
| **Observability** | Connection health, degraded badges | Metrics + uptime checks |

#### Phase 3 — Design requirements & deliverables

| Area | Requirement | Deliverable |
|------|-------------|-------------|
| **Elevation** | Time-bound **B7.3** L3/L4 with approvals | Workflow-bound approval + audit |
| **Federation** | Multi-source canonical merge policies | Merge engine / materialized views |
| **Marketplace/SDK** | Third-party adapters | Signing, versioning, sandbox |

---

### Appendix B — Reference documents

| Document | Role |
|----------|------|
| [`Askable-Integrations-Management-Plan.md`](./Askable-Integrations-Management-Plan.md) | Requirements, phased plan, Phase 1 catalog, UI policy |
| [`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md) | **B7.3** tiers |
| [`B7-Agent-Execution-Runtime-Architecture-Design.md`](./B7-Agent-Execution-Runtime-Architecture-Design.md) | Runtime / control-data plane |
| [`Agent-Skills-Design-Doc.md`](./Agent-Skills-Design-Doc.md) | Tool skills |
| [`Askable-Workflow-Manager-Design-Specification.md`](./Askable-Workflow-Manager-Design-Specification.md) | Scheduling, durability |
| [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) | **§H** task table |
| [`agent-runtime README`](../../../../agent-runtime/README.md) | WM dispatch / worker patterns |

---

### Document history

| Version | Date | Notes |
|---------|------|--------|
| 0.1 | 2026-05-20 | Initial Phase 1 design spec + phased appendix + outbound limits/retry baseline |
| 0.2 | 2026-05-20 | Expanded **§2.1–2.4** platform layers / control-data / router / paths; **§3.2–3.5** field maps, profile JSON, changelog; **§5.1**, **§6.1**, **§8.1**, **§9.1**, **§10.1**, **§11** hydration; terminology |
| 0.3 | 2026-05-20 | **§6.2** — op module layout, ~200–300 line split (**contract** / **`*.mapping.ts`**), adapters separate, cross-cutting retries/limits in **L6**/runner wrapper (**Option B / F**); **§8** cross-ref |
| 0.4 | 2026-05-20 | **§6.3** — illustrative **`crm.contacts.read`** naming table + sketch narrative + **Piece \| Suggestion** recommendation table (cross-ref **§6.2**) |
| 0.5 | 2026-05-20 | **§1.7** Phase 1 locks (GCP SM, normalized profile + hash trust, rotation, soft-delete retention, dedicated audit, PG changelog w/ options, env-tunable outbound defaults, per-op **`mutatingRetryPolicy`**, explicit **`connectionId`**, **`connectorVersion`** string, telephony tenant token, minimal calendar ops, worker pods **§14**); diagram + **§3–11** propagation + appendix alignment |
| 0.6 | 2026-05-20 | **§1.7** locks **`packages/integrations`**, **`authType`/OAuth columns** on connection; **§5.1** CMS scoping from vendor API docs aligned to P1 **`opId`**s; **§9.2** metrics (required counts, API counters, granular errors, minimal latency) |
| 0.7 | 2026-05-20 | **§1.7** / **§4**: **Supabase Vault** as alternative multi-tenant key backend alongside **GCP SM** (default); **`INTEGRATION_SECRET_BACKEND`**, **`secretBackend`** on connection (**H12**); diagram + L2 + Appendix A alignment; build plan **§H** **H12** |
| 0.8 | 2026-05-20 | **Status → Approved** — normative Phase 1 contract locked for implementation (**§H**); post-approval edits require version bump + review |
