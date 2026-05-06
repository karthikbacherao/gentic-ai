# B1 Task B — Gentic Admin Page Design

## A) Introduction and scope

This design document defines Phase 1 implementation details for the Askable `Task B` operator surface: the Gentic Admin page for agent governance and operational visibility.

### Scope

In scope:

- admin UI for creating and managing agents;
- managing agent attributes and skill bindings;
- activity views for all users and a filtered `userId` scope;
- scheduled activity views for all users and a filtered `userId` scope;
- initial database contracts and Prisma-backed data access wiring;
- stubs/sample-data fallback for skills and activity feeds while upstream providers are finalized.

Out of scope:

- production-ready analytics pipelines for activity summarization;
- external integrations execution details (CRM, email, phone, calendar);
- non-admin end-user pages.

## B) Goals and non-goals

### Goals

- provide one Gentic Admin page where admins can perform agent CRUD and governance actions;
- expose searchable/filterable agent activity and scheduled activity timelines;
- keep tenancy boundaries strict via `tenantId` and actor scoping via `userId`;
- wire all views through repository/service DB calls, even where response payloads still use stubs.

### Non-goals

- no final production schema for skill taxonomy confidence scoring;
- no advanced charts or BI dashboards in Task B;
- no direct workflow builder UI in this task.

## C) User roles and access

| Role | Access |
|------|--------|
| `GENTIC_ADMIN` | Full page access: create/edit/archive agents, manage attributes/skills, view all activity and schedules |
| `TENANT_ADMIN` | Tenant-scoped view and actions where policy allows |
| `AUDITOR` | Read-only activity and schedule views |

All requests must include resolved `tenantId`; write operations must also include `actorUserId`.

## D) Core page capabilities

### D1. Agent management

- create agent with base metadata and governance defaults;
- update agent profile, lifecycle status, and ownership attributes;
- archive/reactivate agent;
- list agents with status, type, updated timestamp, and owner.

### D2. Agent attributes management

- manage key-value and typed attributes (for example: channel constraints, escalation rules, profile flags);
- support `compact`, `dense`, and `standard` spacing through shared UI components and theme tokens.

### D3. Skills management (stub + DB wiring)

- show skill catalog assigned to an agent;
- allow bind/unbind operations from admin page;
- use sample catalog data and a feature-flagged stub response while the final skills service is being completed;
- still persist assignment metadata through DB-backed tables/services.

### D4. Activity view

- show agent activity feed across all users or filtered by `userId`;
- include correlation IDs and basic event metadata (`eventType`, `agentId`, `userId`, `createdAt`);
- use DB query path first; fallback to sample activity data when event source has no records.

### D5. Scheduled activity view

- show scheduled runs for each agent across all users or filtered by `userId`;
- include status (`scheduled`, `running`, `completed`, `failed`, `cancelled`) and next run time;
- use DB query path first; fallback to sample schedule records when scheduler feed is incomplete.

## E) Page information architecture

Recommended route (app router):

- `apps/askable/src/app/(admin)/gentic-admin/page.tsx`

Page sections:

1. header + global filters (`tenantId`, optional `userId`, date range);
2. agents table and quick actions;
3. agent details drawer/panel with tabs:
   - profile
   - attributes
   - skills
   - activity
   - schedules
4. activity timeline panel;
5. scheduled activity panel.

## F) Component list for Task B

These are the individual components to implement for this task.

| Component | Suggested location | Responsibility |
|-----------|--------------------|----------------|
| `GenticAdminPageLayout` | `packages/ui/src/layouts/` | Shared admin page shell, spacing variants, section slots |
| `AdminPageHeader` | `packages/ui/src/components/admin/` | Title, tenant selector, `userId` filter, refresh actions |
| `AgentListTable` | `packages/ui/src/components/admin/` | Paginated/sortable list of agents with row actions |
| `AgentCreateEditDialog` | `packages/ui/src/components/admin/` | Create/update agent form and lifecycle actions |
| `AgentAttributesPanel` | `packages/ui/src/components/admin/` | View/edit typed attributes and validation messages |
| `AgentSkillsPanel` | `packages/ui/src/components/admin/` | Skill binding/unbinding UI using stub catalog + DB persistence |
| `AgentActivityFeed` | `packages/ui/src/components/admin/` | Activity timeline with all-users / per-user filter |
| `AgentScheduleFeed` | `packages/ui/src/components/admin/` | Scheduled activity timeline with all-users / per-user filter |
| `AdminDataState` | `packages/ui/src/components/admin/` | Reusable empty/loading/error state block |

## G) Data model and DB wiring

## G1. Phase 1 entities

Use or extend existing shared schema with tenant-safe contracts:

- `Agent` (`id`, `tenantId`, `name`, `status`, `version`, `createdBy`, `updatedBy`, timestamps);
- `AgentAttribute` (`id`, `tenantId`, `agentId`, `key`, `valueJson`, `type`, timestamps);
- `AgentSkillBinding` (`id`, `tenantId`, `agentId`, `skillKey`, `source`, `enabled`, timestamps);
- `AgentActivityLog` (`id`, `tenantId`, `agentId`, `userId`, `sessionId`, `eventType`, `payloadJson`, `createdAt`);
- `AgentScheduledActivity` (`id`, `tenantId`, `agentId`, `userId`, `scheduleType`, `cronExpr`, `runAt`, `status`, `payloadJson`, timestamps).

Notes:

- every table must enforce tenant isolation at query and write time;
- `userId` is optional on "all users" records, required when tied to a specific user.

## G2. Repository contracts

Implement DB calls in service/repository modules (names indicative):

- `listAgents(tenantId, filters)`
- `createAgent(tenantId, actorUserId, input)`
- `updateAgent(tenantId, actorUserId, agentId, patch)`
- `listAgentAttributes(tenantId, agentId)`
- `upsertAgentAttributes(tenantId, actorUserId, agentId, attrs[])`
- `listAgentSkillBindings(tenantId, agentId)`
- `upsertAgentSkillBindings(tenantId, actorUserId, agentId, bindings[])`
- `listAgentActivity(tenantId, agentId, userId?, pagination?)`
- `listAgentScheduledActivity(tenantId, agentId, userId?, pagination?)`

## G3. Stub and fallback strategy

- add feature flag `ASKABLE_ADMIN_USE_STUB_ACTIVITY=true|false`;
- when DB query returns empty or upstream dependency unavailable:
  - return deterministic sample skill catalog;
  - return sample activity and schedule rows (tagged `source: "stub"`).
- keep write paths active where schema exists; if schema is incomplete, write to a temporary table with migration notes.

## H) API and server action surface

Expose admin-safe endpoints/server actions:

- `POST /api/admin/agents`
- `PATCH /api/admin/agents/:agentId`
- `GET /api/admin/agents`
- `GET /api/admin/agents/:agentId/activity?userId=...`
- `GET /api/admin/agents/:agentId/schedules?userId=...`
- `GET /api/admin/agents/:agentId/skills`
- `PUT /api/admin/agents/:agentId/skills`

All handlers must:

- enforce role checks before execution;
- validate `tenantId` and request payload;
- emit audit events for mutating operations.

## I) UX and state handling

- optimistic updates for agent metadata where safe;
- explicit loading skeletons for table/panels;
- empty states with action prompts (create agent, clear filter);
- filter chips to show active `userId` scope;
- error banners with retry path and trace id.

## J) Observability and audit

- emit admin action logs for create/update/archive/bind/unbind actions;
- include correlation IDs in UI-visible error details and activity payloads;
- track query latency and fallback usage rate (`stub` usage metric).

## K) Task breakdown (implementation checklist)

1. Create Gentic Admin route and basic page layout shell.
2. Build shared UI components in `packages/ui` with spacing variants.
3. Implement agent CRUD APIs/server actions and wire Prisma DB calls.
4. Implement attributes panel with DB-backed upsert.
5. Implement skills panel with stub catalog + binding persistence.
6. Implement activity feed queries (all users + `userId` filter) with fallback stubs.
7. Implement scheduled activity feed queries (all users + `userId` filter) with fallback stubs.
8. Add tenant and role authorization middleware/hooks for admin endpoints.
9. Add audit logging and correlation IDs for mutating and read-critical paths.
10. Add seed/sample data and feature flag configuration for stub responses.
11. Add tests (unit for repositories, integration for APIs, UI smoke for admin page flows).
12. Document operational runbook for enabling/disabling stubs in non-prod and prod.

## L) Acceptance criteria for Task B

- admins can create, update, and archive agents from Gentic Admin page;
- admins can manage attributes and skill bindings for an agent;
- admins can view activity for all users or filtered by `userId`;
- admins can view scheduled activity for all users or filtered by `userId`;
- DB calls are wired for all major reads/writes, with stubs only as controlled fallback;
- audit entries are produced for all mutating operations.

## M) Risks and mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Activity pipeline not ready | Empty/unstable timelines | Controlled stub fallback with source tagging |
| Skills taxonomy changes during implementation | Rework in UI and DB shape | Adapter layer between UI model and persisted bindings |
| Multi-tenant leakage bug | High severity security issue | Mandatory tenant predicates, integration tests per endpoint |
| Over-coupling page logic to app layer | Lower reusability | Keep reusable layout/components in `packages/ui` and service logic in shared libs |
