# Gentic Platform API

| Version | Status | Last updated |
|---------|--------|--------------|
| 0.2.0 | Current | August 2026 |

Apps such as **Gentic Starter** do not ship a `DATABASE_URL`. They call the Gentic platform on Askable using a **tenant access token** (`gpt_*`) issued when a workspace is provisioned with a set of enabled services.

Base path (Askable deployment):

```text
https://<askable-host>/api/platform
```

## Authentication and scoping

All platform service routes require:

```http
Authorization: Bearer <platform-access-token>
```

Every scoped call also carries **tenant id** and **Postgres schema** as necessary:

```http
X-Tenant-Id: askable-abc123
X-PG-Schema: public
```

Rules:

- Headers are optional when they match the token’s embedded scope (defaults are derived from the token).
- If provided, `X-Tenant-Id` and `X-PG-Schema` **must match** the access token — mismatches return `400 scope_mismatch`.
- Askable workspace tenants (`askable-*`) always use schema **`public`** (row-level `tenantId` / `userId` in shared tables).
- Product tenants (e.g. `gentic-starter`) use a dedicated schema mapped from the tenant id (`gentic-starter` → `gentic_starter`).
- All success responses include top-level `tenantId` and `schemaName`.

Platform access tokens:

- Prefix: `gpt_v1.` (HMAC-signed; payload includes tenant, schema, services, expiry)
- Signed with `PLATFORM_TOKEN_SECRET` or `PLATFORM_PROVISION_SECRET` so tokens work across Cloud Run instances and survive redeploys (unlike earlier opaque in-memory `gpt_<hex>` tokens)
- Scoped to one `tenantId`, `schemaName`, and `userId` with an explicit list of enabled services
- Expire after 30 days (default)
- Required as `Authorization: Bearer …` on platform routes (unless using an Askable admin session)
- Optional override headers: `X-Tenant-Id`, `X-PG-Schema` (must match the token)

Admin Supabase bearer tokens are also accepted on platform routes for operator tooling; they receive all services for the active tenant with schema derived from that tenant id.

### Provision a tenant (get access token)

**POST** `/api/platform/tenants`

Auth:

- Operator Supabase session (`Authorization: Bearer <supabase-access-token>`), or
- Machine provision secret (`Authorization: Bearer <PLATFORM_PROVISION_SECRET>`)

Request (Askable workspace — default):

```json
{
  "label": "Acme workspace",
  "services": ["login", "db", "memory", "agent", "workflow", "knowledge"],
  "ownerUserId": "required-when-using-provision-secret",
  "siteRootUrl": "https://acme.example"
}
```

Request (product tenant with dedicated schema):

```json
{
  "label": "Gentic Starter",
  "tenantId": "gentic-starter",
  "pgSchema": "gentic_starter",
  "services": ["login", "db"],
  "ownerUserId": "usr_..."
}
```

Response `201`:

```json
{
  "success": true,
  "tenant": {
    "tenantId": "askable-abc123",
    "schemaName": "public",
    "ownerUserId": "usr_...",
    "label": "Acme workspace",
    "services": ["login", "db", "memory", "agent", "workflow", "knowledge"],
    "createdAt": "2026-08-19T..."
  },
  "accessToken": "gpt_...",
  "expiresAt": "2026-09-18T..."
}
```

**GET** `/api/platform/tenants` — lists available service ids and scope header names.

---

## Services

| Service | Path prefix | Purpose |
|---------|-------------|---------|
| login | `/login` | Validate token; return tenant scope |
| db | `/db` | Tenant-scoped DatabaseService operations (`public` schema) |
| memory | `/memory` | Agent memory graph (proxies agent-mem) |
| agent | `/agent` | Askable agent CRUD (`public` schema) |
| workflow | `/workflow` | Workflow Manager definitions + instances |
| knowledge | `/knowledge` | Collections + crawl (proxies knowledge-source) |

Errors use `{ success: false, error, code }`. Success uses `{ success: true, tenantId, schemaName, ... }`.

---

## login

### GET `/api/platform/login/session`

Validate the bearer and return scope.

Response `200`:

```json
{
  "success": true,
  "tenantId": "askable-abc123",
  "schemaName": "public",
  "userId": "usr_...",
  "email": "owner@example.com",
  "role": "admin",
  "services": ["login", "db", "memory"]
}
```

---

## db

No direct Postgres URL is exposed. Operations on **`public`** go through `@repo/database` `DatabaseService` with row-level tenant isolation. Dedicated product schemas (e.g. `gentic_starter`, `startup_finance_dashboard`) use the starter-shaped adapter for `users` / `sessions` / `items` (logical names `starter-users`, `starter-sessions`, `starter-items`, with short aliases accepted).

### GET `/api/platform/db/ops`

Returns allowed logical table names (e.g. `askb-agents`, `askb-settings`) and scope header documentation.

### POST `/api/platform/db/ops`

Headers: `Authorization`, `X-Tenant-Id`, `X-PG-Schema` (must be `public` for DatabaseService today).

Request:

```json
{
  "operation": "list",
  "table": "askb-agents",
  "take": 20
}
```

Supported operations: `create`, `read`, `update`, `delete`, `list`, `upsert`.

Response `200`:

```json
{
  "success": true,
  "tenantId": "askable-abc123",
  "schemaName": "public",
  "data": [ ... ],
  "metadata": { }
}
```

---

## memory

Proxies **agent-mem** with platform auth and scope headers forwarded upstream. Requires `memory` on the token.

### POST `/api/platform/memory/query`

Body: agent-mem query payload.

### POST `/api/platform/memory/session-context`

Body: agent-mem session-context payload.

---

## agent

Tenant-scoped Askable agents in shared Postgres (`public.askbAgent`). Requires `schemaName: "public"`.

### GET `/api/platform/agent?limit=50`

### POST `/api/platform/agent`

```json
{ "name": "Support bot", "type": "support", "configuration": {} }
```

### GET/PATCH/DELETE `/api/platform/agent/{agentId}`

---

## workflow

Proxies **workflow-manager** when `WORKFLOW_MANAGER_BASE_URL` is configured. Scope headers are forwarded upstream.

### GET `/api/platform/workflow/definitions`

List tenant workflow definitions.

### POST `/api/platform/workflow/definitions`

Register/compile workflow (body forwarded to WM).

### GET `/api/platform/workflow/instances`

List instances for tenant.

### POST `/api/platform/workflow/instances`

Start an instance:

```json
{
  "definitionKey": "my-flow",
  "definitionVersion": "1",
  "task": "manual-run",
  "inputPayloadJson": {}
}
```

---

## knowledge

### GET `/api/platform/knowledge/collections`

Collections + source bindings for the tenant (`public` schema).

### POST `/api/platform/knowledge/crawl`

Start crawl via knowledge-source:

```json
{
  "siteRootUrl": "https://acme.example",
  "crawlMode": "BASIC",
  "maxPages": 50
}
```

---

## Environment (Askable host)

| Variable | Purpose |
|----------|---------|
| `PLATFORM_PROVISION_SECRET` | Machine bearer for POST `/platform/tenants`; also used to HMAC-sign `gpt_v1` access tokens unless `PLATFORM_TOKEN_SECRET` is set |
| `PLATFORM_TOKEN_SECRET` | Optional dedicated secret for signing/verifying platform access tokens |
| `PLATFORM_DATABASE_URL` | Postgres URL for **all** `/api/platform/db/*` ops (product schemas + public platform tables). Falls back to `DATABASE_URL` if unset |
| `PLATFORM_DIRECT_URL` | Direct/session URL for platform DDL bootstrap; preferred over pooler for `POST /db/bootstrap`. Falls back to `PLATFORM_DATABASE_URL` / `DIRECT_URL` |
| `AGENT_MEM_BASE_URL` | agent-mem service |
| `AGENT_MEM_API_TOKEN` | Upstream memory auth |
| `WORKFLOW_MANAGER_BASE_URL` | Workflow Manager |
| `WORKFLOW_MANAGER_API_TOKEN` | WM auth |
| `KNOWLEDGE_SOURCE_BASE_URL` | Knowledge ingest/query service |

Extracted apps (e.g. gentic-starter) only need:

| Variable | Purpose |
|----------|---------|
| `GENTIC_PLATFORM_BASE_URL` | Askable origin, e.g. `https://askable.gentic.in` |
| `GENTIC_PLATFORM_ACCESS_TOKEN` | `gpt_*` from tenant provision |

Client calls should send scope headers on every request:

```http
Authorization: Bearer gpt_...
X-Tenant-Id: gentic-starter
X-PG-Schema: gentic_starter
```

---

## Gentic Starter integration

1. Provision tenant on platform (once per product/workspace) with `tenantId` + `pgSchema` when using a dedicated schema.
2. Store `accessToken` in Cloud Agent secrets — not `DATABASE_URL`.
3. Call platform services from the app via HTTP client wrappers in `src/lib/platform/` (starter-side client to be added when wiring F6).

See also: [F5 Database and tenant login](../design-docs/F5-Database-and-Tenant-Login.md) for starter-local memory mode during tests.
