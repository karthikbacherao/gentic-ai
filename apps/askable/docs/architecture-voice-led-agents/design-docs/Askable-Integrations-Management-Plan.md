# Askable Integrations Management — Phased Plan

| Field | Value |
|--------|--------|
| **Purpose** | Brainstorm and phase plan for **multi-tenant**, **auditable**, **secure-by-design** integrations: **versioned field maps**, **unified category APIs**, **pull vs webhook diff propagation**, **configurable cadence**, aligned to Phase 1 Task H and later self-service |
| **Status** | Draft |
| **Audience** | Platform engineering, security/compliance, product, solutions |
| **Aligns to** | [`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md) Part **B7.3** (capability tiers); [`Askable-Integrations-Design-Specification.md`](./Askable-Integrations-Design-Specification.md) (Phase 1 **normative** implementation design); [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) master row **13** / **§H**; [`B7-Agent-Execution-Runtime-Architecture-Design.md`](./B7-Agent-Execution-Runtime-Architecture-Design.md); [`Agent-Skills-Design-Doc.md`](./Agent-Skills-Design-Doc.md) (tool-use skills) |

---

## 1. Introduction

This document captures **options and a recommended phased path** for **integrations management**: connecting external systems (CRM, email, calendar, telephony, and others in the Phase 1 build plan), governing tool execution, and moving from **operator-assisted** configuration toward **tenant self-service**.

It is **not** a normative implementation spec for every API and table; **engineering contracts** for Phase 1 code layout, persistence, runner, and outbound behavior are in [`Askable-Integrations-Design-Specification.md`](./Askable-Integrations-Design-Specification.md). Follow-on ADRs pin per-vendor OAuth apps and operational runbooks.

### 1.1 Non-negotiable requirements (all phases)

| Requirement | Intent |
|-------------|--------|
| **Multi-tenant** | Every connection, profile, job, credential reference, and audit record is scoped by **`tenantId`** (and **`userId`** where the acting principal matters). No cross-tenant reads or writes on integration paths. |
| **Auditable** | Every external call (or batch boundary) emits a durable audit event: who/what triggered it, **correlation** to workflow/agent context, **capability tier**, outcome, timing, and **redacted** or hashed request/response summaries — not raw secrets. |
| **Secure by design** | **Allowlisted** tools and fixed HTTP contracts (no arbitrary user URL in P1); secrets **not** logged; default **B7.3** levels **1–2**; **elevation** is explicit, time-bounded where applicable, and audited. |
| **Configurable** | **Field maps** (vendor → canonical model), **filters/scopes**, **sync or query cadence** (cron + timezone + dedupe), and **incremental cursors** where the vendor supports them. |
| **Field mapping & API shape drift** | Vendor payloads and versions change; **maps and transforms** are versioned, testable, and deployable without breaking the **canonical** contract agents and skills rely on (see **§2.1**). |
| **Unified category API** | Agents and skills call **one** stable contract per domain (e.g. **CRM contacts read**); **routing** selects HubSpot vs LeadSquared vs Salesforce per **tenant connection** (see **§2.1**, **§9**). |
| **Automated change propagation** | **Diffs** or **change notifications** flow when source data changes: **webhook** when the vendor supports signed push, else **pull on cadence** with cursors/watermarks; converges on a single internal **changelog / sync event** stream (see **§2.1**). |
| **Encryption at rest (credentials)** | Tenant integration secrets are **never** stored in **plaintext** in application tables. **Phase 1 (Askable integrations):** [**GCP Secret Manager**](./Askable-Integrations-Design-Specification.md) only — DB holds **opaque references** (see **§4.3.1**). Alternate patterns (e.g. **Supabase Vault**) documented for non-default hosts only. |
| **Least-privilege API key onboarding** | Phase 1 relies on **vendor-issued API keys** for many connectors; **OAuth-style scope enforcement** is not assumed for those paths. The **admin UI** (and any Phase 1 tenant-facing paste flow) must show **explicit, copy-and-paste** instructions for **exactly which permissions** to enable when creating each key (e.g. HubSpot, Salesforce), aligned to the **minimal** Phase 1 operations (see **§4.5.1**). |
| **Save-time validation & key lifecycle UX** | On **Save**, run an immediate **read-only** credential check against the vendor; **never** echo full keys back after save (masked suffix + replace only); support **key rotation** and **soft delete** so access can be severed without ambiguity (see **§4.5.2**). |

### 1.2 Architectural predecessors (from the build plan)

Master row **13** lists **2, 3, 4** as immediate dependencies: **Kubernetes / runtime placement**, **agent registry and skills**, **Workflow Manager**. Memory, knowledge ingestion, and operator dashboards are **not** required to start the integration **framework** or first connectors; they matter for specific data products (e.g. promoting CRM data into knowledge).

---

## 2. Decompose “self-service integrations” into layers

Shipping in **phases** is easier if these four layers stay conceptually separate. Later phases add product surface; **P1** can still implement the same **data model and security** with a thinner UI.

| Layer | Responsibility |
|-------|----------------|
| **1. Connection** | Which vendor, which tenant account, auth material via **opaque GCP Secret Manager ref** (**§4.3.1**), health, reconnect. |
| **2. Policy & capability** | B7.3 tier per tool/skill, tenant allowlists, rate limits, PII handling, approval for elevation. |
| **3. Configuration** | Field maps, object scopes, filters, direction (read vs append vs policy-bounded write), **cadence** definitions, versioned **integration profiles**. |
| **4. Execution** | Runners invoking vendors; retries and idempotency; correlation to WM / agent-runtime; emission of audit events. |

Phases **1–3** below are mostly **how much of layers 1–4 is productized** versus **operator-assisted**, not whether tenancy or audit exists.

### 2.1 Field maps, unified APIs, and diff streaming — by phase

| Theme | Phase 1 | Phase 2 | Phase 3 |
|-------|---------|---------|---------|
| **Field mapping & shape changes** | **Zod** (or equivalent) **input** schemas per op; **tenant profile** stores JSON **field map** + optional transform hooks; **profile / connector version** bumps when a vendor breaks shape; regression tests per op module. | **Self-service map editor** + preview; **cached vendor schema snapshots**; warnings when remote schema drifts from pinned version. | **Migration assistants** and policy for rolling map changes across many tenants; optional codegen from vendor OpenAPI where quality allows. |
| **Unified API per category** | **Canonical DTOs** (e.g. `GenticContact`) + **one registered tool id** per logical op (e.g. `crm.contacts.read`); **router** selects vendor **adapter** from `IntegrationConnection`; first connector proves the path. | **Multiple connections** per tenant (e.g. CRM + legacy spreadsheet) with **merge rules** (primary source, conflict resolution). | Rich **federation** policies, cross-system identity resolution, optional materialized **read models** for analytics. |
| **Automated diff / freshness** | **Pull on cadence** (scheduler / WM); durable **cursor** / `updatedSince` watermark; emit **internal sync events** or WM child jobs per batch (**upsert** / **tombstone** semantics per connector). | **Inbound webhooks** (verify signature, idempotency key, tenant route) feeding the **same** changelog pipeline as pull. | High-volume streams, vendor-native **subscriptions** where available; reconciliation jobs for webhook gaps. |

---

## 3. Build strategy options (phased)

### Option A — Library-first, thin product shell (recommended baseline)

Implement typed connectors and policy enforcement in **`packages/integrations`** (Design Specification **§2**, **§1.7**), persist connections/profiles/jobs in the shared DB with **`tenantId`**, and expose admin configuration first.

| Phase | Emphasis |
|-------|----------|
| **P1** | Registered tools only; **tenant credentials** via **GCP Secret Manager** — DB stores **opaque secret refs** only, never plaintext keys; env for platform bootstrap only; **cron / manual / scheduler tick** for pull jobs; Zod-validated profile config (relational model per Design Spec §3); full audit on every call. |
| **P2** | Tenant admin UI: connections, maps, cadence; OAuth; webhooks with signature verification. |
| **P3** | Marketplace-style connectors, partner SDK, sandbox tenants, stronger elevation workflows. |

**Pros:** Fits monorepo; strong tests without heavy new infra. **Cons:** Full tenant self-service UI waits until P2.

### Option B — Dedicated integrations service (split early)

A separate deployable owns OAuth callbacks, token refresh, webhook ingress, and optionally queue consumers; product and agent-runtime call it over a **signed internal API**.

**Pros:** Blast-radius isolation; natural home for high-volume webhooks. **Cons:** More ops and boundaries for **P1** if the goal is only “one demo per category.”

**Use when:** OAuth + webhook volume or compliance drives a hard network boundary.

### Option C — External iPaaS / low-code

Delegate execution to a third-party orchestrator; the product stores mappings and policies.

**Pros:** Fast “connect” UX for some scenarios. **Cons:** Weaker **uniform** audit and B7.3 story unless tightly wrapped.

**Recommendation:** Treat as **optional connector type**, not the **core** platform pattern.

### 3.1 Recommended combination

- **Anchor on Option A** for **P1–P2**: shared library + clear DB artifacts + audit from day one.
- **Introduce Option B** when OAuth callbacks, webhook fan-in, or compliance requirements justify a dedicated service.
- **Avoid Option C** as the primary execution path unless there is an explicit product decision.

---

## 4. Phase 1 — Governed, operator-assisted integration profiles

**Goal:** Deliver **multi-tenant**, **auditable**, **secure-by-design** integrations with **configurable maps and cadence**, without requiring full tenant-facing OAuth self-service.

### 4.1 Multi-tenancy

- **`tenantId`** on: connection, credential reference, integration profile version, scheduled job definition, execution job, audit rows.
- **`userId`** where the acting user matters (manual trigger, approval).

### 4.2 Audit

- Append-only **integration audit** (or extension of existing **activity** logs per B1.5) capturing at minimum:
  - `tenantId`, `connectionId`, `toolId` / `skillId`, `capabilityTier`
  - `correlationId`, optional `wmInstanceId` / `stepId`
  - outcome, duration, redacted metadata; **never** raw API keys or full PII payloads unless policy explicitly allows a secure vault path

### 4.3 Security (B7.3)

- **Default L1 (read-only)** and **L2 (read + append-only)** for P1 demos.
- **L3+** only with explicit profile flags, documentation, and audit; consider HITL alignment with Workflow Manager where writes are sensitive.
- **No** “open HTTP” tool in P1 — only **registered** operations with validated inputs.

### 4.3.1 Encryption at rest — tenant credentials (Phase 1 normative)

**Requirement:** Integration credentials (API keys, private tokens, and when introduced **OAuth** access/refresh tokens) must **never** be persisted in **plaintext** in standard application tables.

**Phase 1 platform lock (Askable integrations):** **GCP Secret Manager** exclusively for tenant secret material; database holds **opaque refs + version pointers** only — see **`Askable-Integrations-Design-Specification.md` §1.7** and **§4** (versioned rotation, soft-delete retention).

**Approved patterns (environment / ADR options — combine with org standard where needed):**

1. **Dedicated secrets manager** — **GCP Secret Manager** (Phase 1 default): secret material lives in the manager; the database stores only an **opaque reference** (resource name, version id, or stable alias) plus non-sensitive routing metadata (`tenantId`, `connectionId`, vendor type).
2. **Native database-level encryption / vault** — e.g. **Supabase Vault** (or equivalent **pgsodium**-style vault usage) — **not** the Phase 1 default for the Askable integration worker path; document if a **hosted** tenant requires alternate posture.

**Operational constraints:**

- Resolved secrets exist **in memory** only for the duration of a single job/request path where needed; do not write them to **audit** payloads, application logs, Redis caches, or workflow transition blobs.
- Rotation and access to the manager/vault follow least privilege (runtime SA / role per environment).

### 4.4 Configuration

Introduce versioned artifacts (names illustrative):

| Artifact | Role |
|----------|------|
| **IntegrationConnection** | Vendor type, external account id/display name, **GCP Secret Manager secret ref** (**not** plaintext material), status. |
| **IntegrationProfile** | Object scope, **field map** (vendor → canonical DTO), filters, **cadence** (`cron` + `timeZone` + **dedupe key**), optional **cursor** for incremental sync. |
| **IntegrationJob** (or WM-bound work unit) | Runs profile actions; stores last cursor, last error, observability fields. |

**Cadence:** Implemented via existing **scheduler / WM** patterns (build plan row **8** + row **4**) so sync is **observable** and **deduplicated**, not a silent cron in app memory only.

### 4.5 Self-service in Phase 1

- **Gentic admin** or **integrations specialist** configures connections and profiles.
- Tenants may receive **read-only** visibility or **pre-approved capability bundles** (toggle enablement without exposing secrets).

### 4.5.1 API key scoping instructions on admin connection UI (Phase 1 normative)

**Problem:** For **API key** integrations, the platform does **not** receive a first-class **OAuth consent** artifact with enforceable scopes. The tenant (or admin acting for them) chooses permissions inside the **vendor’s** console. Misconfiguration can grant **excessive** access without the platform being able to “downscope” the key after the fact.

**Requirement (Phase 1):** Whenever an operator uses the **admin** flow to **add or rotate** an integration that uses an **API key** (or vendor “private app” token with equivalent semantics), the UI **must** include a dedicated **“Scoping & permissions”** panel that:

1. Names the **vendor** and **integration type** (e.g. HubSpot CRM connection, Salesforce API key).
2. Lists **exact permission names / role names** (as the vendor documents them) required for the **Phase 1 operation set** in **§4.6** — no broader access than needed for reads, restricted CRM writes, send-only email, scheduling, or Askable telephony as applicable.
3. Provides **copy-and-paste** blocks: short **console navigation** (“Settings → Integrations → …”) plus **verbatim** labels for toggles/scopes where possible.
4. States **explicit exclusions** where helpful (“do **not** enable full admin / full data export unless required for this connector”).
5. Links to **vendor official docs** (version-stable URLs where possible) for auditability.

**Implementation note:** Instruction copy is **data-driven** via **`/cms/*`** bundles (**Design Specification §5.1**). Authors derive **permission names and scope lists from each vendor’s official API documentation**, mapped only to the **Phase 1 `opId` set** in **§4.6** / Design **§7** — not broader Phase 2+ capabilities. Update CMS when vendors rename scopes without changing app logic.

**Phase 2 alignment:** When tenant self-service allows API keys or vendor tokens, the **same** scoping instruction component is reused so tenants see identical least-privilege guidance before pasting or saving a secret reference.

### 4.5.2 Save-time validation, write-only key display, rotation & soft delete (Phase 1 normative)

These rules apply to the **admin** integration connection UI in Phase 1, and to **any** Phase 1 surface where an **operator or tenant** pastes an API key or equivalent secret before it is stored only as an **opaque ref** (**§4.3.1**).

#### Immediate validation on Save

- When the user pastes a key and clicks **Save**, the **integration layer** must **immediately** perform a **lightweight, read-only** request to the target system to prove the credential works (vendor-specific: e.g. identity / “who am I”, settings ping, or smallest supported read the vendor documents for this purpose — **not** a mutating call).
- If the check returns **`401 Unauthorized`** (or vendor-equivalent “invalid key / insufficient auth”), **reject the save**, do **not** persist a new secret reference, and show a clear prompt to **verify the key and permissions** (cross-link **§4.5.1** where relevant).
- Other **transient** errors (e.g. `503`, timeout) may use a distinct UX (retry vs reject) per product policy; document the behavior in the implementation spec.

#### Write-only key display after Save

- After a successful save, the **full API key must never** be returned to the browser or rendered again.
- The UI shows only non-sensitive confirmation, e.g. **“Key configured”** plus an optional **suffix fingerprint** derived server-side (e.g. last few characters like `****a8F`) for human disambiguation among connections.
- Provide a **Replace key** (or **Rotate key**) action that repeats **§4.5.1** guidance + **immediate validation** on the new value.

#### Soft delete & key rotation

- **Replace key:** Operators can **overwrite** the stored secret reference with a newly validated key (same connection row or versioned handoff per implementation ADR) so CRM-side rotation does not require deleting the whole integration.
- **Soft delete connection:** Operators can **soft-delete** an integration so Askable **immediately** stops using it: connection marked **inactive** / `deletedAt` set; **schedulers and runners** must treat soft-deleted connections as **non-runnable** (fail closed before secret resolution).
- Follow-on policy: **Phase 1** retains Secret Manager payloads for audit/compliance (**soft delete** stops **new outbound** usage first — [**Design Specification §1.7 / §4**](./Askable-Integrations-Design-Specification.md)); **`Destroy`** versions only via controlled ops runbook.

**Phase 2 alignment:** Tenant self-service reuses the same **validation**, **write-only display**, **replace**, and **soft delete** behaviors.

### 4.6 Categories (Phase 1 realism)

Aligned to **Open decisions** in the Phase 1 build plan (API keys in P1; OAuth later), the **Phase 1 integration catalog** is:

| Category | Vendors / systems in Phase 1 | Required Phase 1 operations | Mapping, scope, and cadence requirements |
|----------|------------------------------|-----------------------------|------------------------------------------|
| **CRM** | **HubSpot**, **Salesforce**, **LeadSquared**, **Zoho CRM** | - `crm.contacts.read` (read contacts + detail fields)  - `crm.contacts.update` (restricted writes only)  - support post-call transcription upsert flow | - Per-tenant **field mapping** is required; each op provides a default canonical map  - `crm.contacts.update` enforces a **tenant allowlist of writable fields**  - Default writable set in Phase 1 is **call-transcription-related fields** (e.g. summary/notes/transcript metadata) unless tenant policy expands it  - Reads may run on cadence (`pull`) with cursor/watermark tracking |
| **Email** | **Google**, **Zoho**, **SendGrid**, **Resend**, **SMTP** configuration | - `email.send` only in Phase 1 | - Send-only in P1; mailbox read/sync deferred  - **SendGrid** / **Resend**: API-key–style send paths (tenant-scoped keys) alongside SMTP  - Templates, sender policy, and tenant-level scope checks apply before send  - Cadence is not primary for send actions; events still emit audit trail |
| **Calendar / scheduling** | **Calendly**, **Cal.com**, **Google Calendar**, **Zoho Calendar**; and CRM-native calendar where available | **`calendar.meeting.create`**, **`calendar.meeting.cancel`** (Phase 1 — meeting lifecycle **only**; broader scheduling deferred — **Design Specification §7**) | Prefer provider-native scheduling APIs first · If CRM exposes calendar APIs for the tenant, route through the **same canonical DTO family** · Per-tenant scope constraints define which calendars/resources are schedulable |
| **Phone calls** | **Askable internal API** | **`phone.call.trigger`**, **`phone.transcription.accept`** — **internal** Askable/Gentic → integrations worker (**tenant-scoped bearer**); transcription ingress verified per **Design Specification §7** | Transcription events route into audit + **`IntegrationChangelogFact`** and can drive CRM update ops subject to field allowlists |

### 4.6.1 CRM restricted write policy (Phase 1)

For safety and adoption speed, **CRM writes are constrained in Phase 1**:

- `crm.contacts.read` is broadly allowed for configured objects/scopes.
- `crm.contacts.update` is allowed only for **explicitly allowed fields** from tenant profile.
- Default allowed fields target **call transcription outcomes** (for example: transcript text pointer, summary, disposition, call notes, follow-up metadata).
- Any non-default CRM write fields require explicit tenant policy update and remain audited per operation.

### 4.7 Mapping to skills

Tool-use skills (**Agent Skills Design Doc**) should declare **`toolCall`** (machine contract) separately from **`agentInstructions`**. Connectors register **stable tool ids** consumed by the runner and visible in the skills catalog.

### 4.8 Phase 1 normative — one module per integration operation

**Requirement:** Each **integration operation** (a single externally visible capability, e.g. listing CRM contacts for sync) is implemented in **its own module** (one primary **`.ts`** file is acceptable; a small **folder** `crm.contacts.read/` with `index.ts` is allowed if the op grows).

That module **owns** the following **in one discoverable place** (exports and/or co-located `*.schema.ts` / `*.types.ts` if needed, but the **operation id** and **entrypoint** stay obvious to reviewers):

| Concern | Owned in the op module |
|---------|-------------------------|
| **Operation identity** | Stable string, e.g. `crm.contacts.read`, aligned with **toolCall** / runner registry. |
| **Input schema** | Zod (or repo-standard) schema for **runner inputs** (tenant context ref, optional overrides, pagination cursors **not** secrets). |
| **Field mapping contract** | Type for **tenant profile field map** (vendor field → canonical field); **default map** for the op; validation that profile maps satisfy the contract. |
| **Cadence contract** | Declared **supported sync modes** for this op (`pull_only` in P1 for most reads; `webhook_capable` flag for P2); default **cron** / **dedupe** hints where pull applies. |
| **Access rules** | Declared **B7.3** tier ceiling, required scopes, and **which connection types** may satisfy this op. |
| **Action** | **Single exported async function** (e.g. `runCrmContactsRead(ctx)`) that performs the op: resolve tenant connection → call **vendor adapter** → apply **field map** → emit **audit** → return canonical result and optional **cursor** for the next pull. |

**Secrets, OAuth tokens, and per-tenant API keys** do **not** live in this file; they resolve via **`IntegrationConnection`** / secret refs passed in **`ctx`**.

**Cadence execution:** The scheduler / WM invokes the runner with an **envelope** (tenant, connection, op id, profile version); the op module implements **what happens when invoked**, not the platform cron loop itself.

See **§9** for how **vendor-specific HTTP** stays in **adapters** while this module remains the **single reviewable capability**.

---

## 5. Phase 2 — Tenant self-service connections

**Goal:** Tenant admins connect accounts, adjust permitted mappings and cadence, without engineering involvement per tenant.

- **OAuth 2.0** where vendors require it (PKCE where applicable); refresh token handling; connection **health** and **reconnect** UX.
- Where **API keys** or non-OAuth tokens remain in use, reuse the **§4.5.1** scoping instruction pattern in tenant-facing flows (copy-and-paste least-privilege guidance per vendor).
- Reuse **§4.5.2** for tenant flows: **save-time read-only validation**, **write-only** key display with **Replace key**, and **soft delete** of connections.
- **Inbound webhooks**: tenant routing, signature verification, replay/idempotency keys.
- **Field mapping UI** with preview (sample records) and validation against **cached vendor schema** snapshots.
- **Profile versioning**: pin tenant configs to **`connectorVersion`** / **`profileVersion`**; migration helpers when APIs change.
- **Cadence** fully driven through **first-class scheduler / WM** integration (cancel, dedupe, observability).
- **Webhook and pull unified:** both feed the **same** internal **changelog / sync event** model so downstream consumers (agents, knowledge handoff, notifications) do not branch on transport.

Optional: **split integrations microservice (Option B)** if OAuth + webhook scale warrants it.

---

## 6. Phase 3 — Platform and ecosystem

- **Connector SDK** for third parties; **sandbox** connections for testing.
- **Marketplace** (discovery, review, signing) if product strategy requires it.
- **Elevation workflows**: time-bound **L3/L4** with approvals and automatic expiry (full B7.3 operational story).
- **Advanced sync**: near-real-time or CDC-like streams **where vendors support them**; deeper canonical models shared with knowledge pipelines where appropriate.
- **Multi-source unified read path** at scale: federation policies, identity resolution, optional materialized views for heavy merge workloads.

---

## 7. Cross-cutting decisions (implement gradually)

| Topic | Phase 1 | Later |
|-------|---------|--------|
| **Canonical model** | Minimal DTOs per domain (e.g. Lead, Message, CalendarEvent) | Richer ontology; alignment with knowledge graph where useful |
| **Cadence** | Cron + manual + scheduler/WM tick; durable **cursor** storage | Webhooks + backfill reconciliation |
| **Field maps vs vendor drift** | Versioned profile + tests per **op module**; bump **connectorVersion** on breaking vendor changes | UI + schema snapshots; assisted migrations |
| **Unified category API** | Canonical DTO + **router** to one vendor per connection for P1 demos | Multi-connection merge rules and conflict policies |
| **Diff / changelog** | Batch diff after each **pull** tick (internal events or WM jobs) | Real-time webhook + reconciliation |
| **Idempotency** | Keys per `(tenantId, connectionId, operation, vendor-stable-id)` | Cross-system reconciliation jobs |
| **Secrets** | **No plaintext** in DB: **GCP Secret Manager** for material; app tables store **refs + metadata** only; verify dump/read posture; rotation runbook | Automated rotation; OAuth vault UX |
| **Self-service** | Profiles configured by platform admin | Tenant OAuth + mapping UI |
| **Connection save UX** | **§4.5.2**: immediate read-only **validate on Save**; write-only display + **Replace key**; **soft delete** + fail-closed runners | Deeper lifecycle automation (scheduled re-validation, anomaly alerts) |

---

## 8. Exit criteria (suggested)

### Phase 1

- [ ] Runner framework enforces **registered tools** + **B7.3** defaults (L1/L2).
- [ ] **Audit** on every external invocation with correlation to agent/workflow where available.
- [ ] **IntegrationConnection** + **IntegrationProfile** (maps + cadence + cursor) persisted with **`tenantId`**.
- [ ] At least **one end-to-end path per major category** (CRM, email, calendar, phone) mapped to **skills**, demonstrable without memory/knowledge prerequisites.
- [ ] **One module per integration operation** per **§4.8** (schema, map contract, cadence contract, access rules, single `run*` entrypoint).
- [ ] **Canonical DTO + router**: category-level tools call **vendor adapters** (HubSpot / LeadSquared / Salesforce or Phase 1 subset) without duplicating canonical types per vendor.
- [ ] **Pull-based diff path**: cadence-driven runs persist **cursor** and emit **upsert/tombstone** (or equivalent) semantics for downstream consumers.
- [ ] **Credential encryption at rest** per **§4.3.1**: tenant secrets only in **GCP Secret Manager**; DB holds **opaque refs**; documented verification that a **standard DB read or export** does not expose usable credentials.
- [ ] **Admin “Add / rotate API key” UI** includes **§4.5.1** scoping panels: **copy-and-paste** least-privilege instructions for each Phase 1 key-based vendor the operator can connect (at minimum **HubSpot** and **Salesforce** when those connectors ship); content maintainable via **`/cms/*`** (or repo-equivalent).
- [ ] **§4.5.2** admin connection UX: **immediate read-only validation** on Save (reject on `401` / invalid key; no secret persisted on failure); **write-only** display after save (masked suffix + **Replace key** only); **soft delete** and **key rotation** paths that **fail closed** for runners/schedulers.

### Phase 2

- [ ] Tenant-admin **OAuth connect** + reconnect for at least one vendor per category where OAuth applies.
- [ ] **Webhook** ingestion path with verification and idempotency.
- [ ] Self-service **field mapping** + **cadence** UI with validation and preview.
- [ ] **Webhooks and pull** converge on one **changelog / sync event** pipeline.

### Phase 3

- [ ] Partner/SDK path or marketplace **and/or** formal **elevation** workflows per security review.

---

## 9. Operation packaging — file-per-op **and** layered vendors

**Question:** Is `crm.contacts.read.ts` (everything in one file) enough, or should the structure be **layered** (`crm` → `hubspot` / `leadsquared` / `salesforce`) with **per-tenant scoping** outside the op file?

**Answer:** Use **both**, for different concerns — they solve different problems.

| Layer | Responsibility | Typical location (illustrative) |
|-------|----------------|----------------------------------|
| **A. Operation module** (`crm.contacts.read`) | Stable **tool id**, **input schema**, **field map type + defaults**, **cadence/access** metadata, **single `run*`** that orchestrates the read and audit. | `.../ops/crm.contacts.read.ts` (or `.../ops/crm/contacts/read/index.ts`) |
| **B. Category contracts** | **Canonical** TypeScript types / Zod schemas shared across vendors (`GenticContact`, pagination envelope). | `.../canonical/crm/contact.ts` |
| **C. Vendor adapters** | HTTP paths, vendor quirks, **raw** response types, **minimal** mapping to canonical (or to an intermediate shape consumed by the op’s profile map). | `.../adapters/hubspot/contacts.ts`, `.../adapters/salesforce/contacts.ts`, … |
| **D. Tenant runtime config** | **Which** connection, **opaque secret refs** (vault / Secret Manager) for **OAuth/API keys**, **scopes**, **overrides** to field map, **cursor** state — persisted, not hardcoded. | DB: `IntegrationConnection`, `IntegrationProfile`; injected via **`ctx`** |

**Why not put all HubSpot/LeadSquared/Salesforce HTTP in the op file?** Duplication and merge conflicts grow when APIs change; reviewers still need **one** place that states **what this op guarantees** to callers while **vendor-specific** fixes stay in **C**.

**Why not skip the op file and only use layered adapters?** You lose a single **reviewable unit** that ties **schema + map + cadence + tier** to **one** registered capability — what security and ops want for Phase 1.

**Per-tenant scoping:** Define **declarative rules** in the profile (allowed object types, property filters, max rows, read vs write) and enforce them in **`run*`** before any adapter call. Adapters remain **tenant-agnostic** except for receiving **auth** and **vendor account ids** from **`ctx`**.

```mermaid
flowchart LR
  subgraph op [Operation module]
    RUN[runCrmContactsRead]
  end
  subgraph route [Router]
    R[selectAdapter by connection.vendor]
  end
  subgraph adapters [Vendor adapters]
    H[HubSpot contacts API]
    L[LeadSquared contacts API]
    S[Salesforce contacts API]
  end
  subgraph persist [Tenant config]
    P[IntegrationConnection + Profile + cursor]
  end
  RUN --> R
  R --> H
  R --> L
  R --> S
  P --> RUN
```

---

## 10. References

- [`Askable-Integrations-Design-Specification.md`](./Askable-Integrations-Design-Specification.md) — **Phase 1 normative** implementation design (data model, runner, outbound client, forward compatibility)
- [`Askable-Platform-Phase-1-Build-Plan.md`](../Askable-Platform-Phase-1-Build-Plan.md) — **§H**, master row **13**, **Open decisions → Integrations**
- [`Askable-Gentic-AI-Platform-Architecture-Spec.md`](../Askable-Gentic-AI-Platform-Architecture-Spec.md) — **B7.3** capability tiers
- [`Agent-Skills-Design-Doc.md`](./Agent-Skills-Design-Doc.md) — tool-use skills, `toolCall` vs `agentInstructions`

---

## Document history

| Version | Date | Notes |
|---------|------|--------|
| 0.1 | 2026-05-20 | Initial phased plan from architecture brainstorm |
| 0.2 | 2026-05-20 | Field maps / unified API / diff streaming by phase; P1 one-module-per-op (**§4.8**) + adapter layering (**§9**); P2 unified changelog pipeline; cross-cutting rows; exit criteria; purpose row |
| 0.3 | 2026-05-20 | Phase 1 email catalog: **SendGrid**, **Resend** alongside Google, Zoho, SMTP |
| 0.4 | 2026-05-20 | Phase 1 normative: **encryption at rest** for tenant credentials (**GCP Secret Manager** / **Supabase Vault**); §1.1, §4.3.1, exit criteria |
| 0.5 | 2026-05-20 | Phase 1: **API key scoping instructions** on admin connection UI (**§4.5.1**); §1.1 least-privilege onboarding; Phase 2 reuse; exit criteria |
| 0.6 | 2026-05-20 | Phase 1 **§4.5.2**: validate-on-Save (read-only ping); write-only key UI + Replace; soft delete & rotation; §1.1, §7, §8, Phase 2 |
| 0.7 | 2026-05-20 | Cross-link to [`Askable-Integrations-Design-Specification.md`](./Askable-Integrations-Design-Specification.md) (normative implementation design) |
| 0.8 | 2026-05-20 | **§4.3.1** Phase 1 lock **GCP SM** (+ alt patterns deferred); §4.5.2 soft-delete secret retention aligns with Design Spec §1.7; **§4.6** calendar + telephony rows align with Design Spec §7 |
| 0.9 | 2026-05-20 | **§4.5.1** CMS scoping sourced from vendor API docs → P1 **opId** map; cross-ref Design **§5.1**, **§9.2** metrics, **`packages/integrations`**, **`authType`** columns |
