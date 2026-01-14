> **TODO**: Extract the generic workflow manager and execution engine into a separate, dedicated service (e.g. `workflow-service`) so multiple apps can share it without coupling to Askable’s app code.

### Workflow Architecture Overview

This document describes the **workflow manager** and the **base architecture** used for workflows in the Askable app, with a focus on the **Redis-based execution engine**.

It complements `LEAD_NOTIFICATION_WORKFLOW.md`, which documents a specific workflow (`lead-notification-workflow`).

#### High-Level ASCII Diagram

```text
┌───────────────────────────┐           ┌────────────────────────────┐
│  External Trigger (API)   │           │   Askable App (Next.js)    │
│  /api/lead-notification   │──────────▶│  /api/lead-notification-   │
└───────────────────────────┘           │  workflow (route.ts)       │
                                       └─────────────┬──────────────┘
                                                     │
                                                     │ creates / updates
                                                     ▼
                                       ┌────────────────────────────┐
                                       │   Workflow Manager (TS)    │
                                       │  workflow-manager.ts       │
                                       │                            │
                                       │  • createWorkflow()        │
                                       │  • createWorkflowStep()    │
                                       │  • updateWorkflowStatus()  │
                                       │  • updateWorkflowStepStatus│
                                       │  • addWorkflowUpdate()     │
                                       │  • getWorkflow()           │
                                       └─────────────┬──────────────┘
                                                     │
                                                     │ uses
                                                     ▼
                                       ┌────────────────────────────┐
                                       │       Redis (Upstash)      │
                                       │                            │
                                       │  Keys (examples):          │
                                       │   - workflow:{id}          │
                                       │   - workflow:{id}:steps    │
                                       │   - workflow:step:{stepId} │
                                       │   - workflow:{id}:updates  │
                                       │   - workflow:update:{updId}│
                                       └─────────────┬──────────────┘
                                                     │
                                                     │ read status / history
                                                     ▼
                                       ┌────────────────────────────┐
                                       │  UI / Admin Tools / Email  │
                                       │  - Approval pages (HTML)   │
                                       │  - Dashboards (future)     │
                                       │  - Logs / debugging        │
                                       └────────────────────────────┘
```

---

### High-Level Design

- **Goal**: Provide a lightweight, generic workflow engine that:
  - Tracks multi-step processes (e.g. create demo → draft email → approval → send email)
  - Stores workflow state and progress centrally (currently in **Redis**)
  - Is app-agnostic enough to be moved to a separate microservice later

- **Core Concepts**:
  - **Workflow**: A single execution instance (e.g. “Lead Notification - karthik@gentic.in”)
  - **WorkflowStep**: A discrete step in that execution (e.g. `create-demo`, `draft-email`)
  - **WorkflowUpdate**: A log entry / timeline event (e.g. “Draft completed”, “Email sent”)

- **Current Storage**: **Redis (Upstash)**, using JSON-serialized records and well-defined keys.

---

### Key Modules

- `src/lib/workflow/workflow-manager.ts`
  - Generic workflow engine:
    - Creates workflows
    - Creates & updates steps
    - Adds updates
    - Fetches workflow + steps + updates from Redis
  - Contains **enums** and **types** for workflow status, step status, and update type.

- `src/lib/workflow/lead-notification.ts`
  - A **concrete workflow implementation**:
    - `createDemoForLead`
    - `draftSalesEmail`
    - `sendApprovalEmail`
  - Uses the generic manager to track its own steps and state.

- `src/app/api/lead-notification-workflow/*`
  - API routes that:
    - Trigger the workflow (`route.ts`)
    - Render approval UI and handle approval / send (`approve/route.ts`, `edit/route.ts`)
    - Send the final sales email (`send-sales-email/route.ts`)

---

### Workflow Manager: Data Model (in-code)

Defined in `workflow-manager.ts`:

- **Enums**
  - `WorkflowStatus`:
    - `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED`, `PAUSED`
  - `WorkflowStepStatus`:
    - `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `SKIPPED`
  - `WorkflowUpdateType`:
    - `INFO`, `SUCCESS`, `WARNING`, `ERROR`, `PROGRESS`, `DEBUG`

- **Types**
  - `WorkflowConfig`
    - `tenantId`, `userId`, `title`, `description?`, `type`, `config?`, `metadata?`
  - `WorkflowStepConfig`
    - `stepId`, `title`, `description?`, `order`, `metadata?`
  - `Workflow`
    - `id`, `tenantId`, `userId`, `title`, `description?`, `status`, `type`
    - `config?`, `result?`, `metadata?`
    - `startTime`, `endTime?`, `totalDuration?`
    - `createdAt`, `updatedAt`
  - `WorkflowStep`
    - `id`, `workflowId`, `userId`, `stepId`, `title`, `description?`
    - `status`, `startTime?`, `endTime?`, `duration?`, `progress`
    - `result?`, `error?`, `metadata?`, `order`, `createdAt`, `updatedAt`
  - `WorkflowUpdate`
    - `id`, `workflowId`, `stepId?`, `userId`
    - `type`, `message`, `details?`, `timestamp`

---

### Redis Storage Architecture

All workflow data is stored in **Redis** using string keys and JSON payloads.  
Key patterns (all are prefixed by `workflow:` to keep them scoped):

- **Workflow record**
  - Key: `workflow:{workflowId}`
  - Value: JSON-serialized `Workflow`
  - TTL: 30 days

- **Workflow steps set**
  - Key: `workflow:{workflowId}:steps`
  - Value: Redis **set** of `stepId`s
  - TTL: 30 days

- **Workflow step record**
  - Key: `workflow:step:{stepId}`
  - Value: JSON-serialized `WorkflowStep`
  - TTL: 30 days

- **Workflow updates list**
  - Key: `workflow:{workflowId}:updates`
  - Value: Redis **list** of `updateId`s (LPUSH)
  - Only last 50 updates retained (`LTRIM`)
  - TTL: 30 days

- **Workflow update record**
  - Key: `workflow:update:{updateId}`
  - Value: JSON-serialized `WorkflowUpdate`
  - TTL: 30 days

- **Workflow indexes**
  - Key: `workflow:index:{tenantId}` or `workflow:index:{tenantId}:{userId}`
  - Value: Redis **set** of `workflowId`s
  - TTL: 30 days
  - (Currently minimal usage, but ready for future querying by tenant/user.)

**Serialization details**:

- Data is stored with `JSON.stringify` and read back with:
  - Type guards that handle both string and (auto-deserialized) object values
  - Helpers like `deserializeWorkflow`, `deserializeWorkflowStep`, `deserializeWorkflowUpdate` that convert ISO date strings back to `Date` instances.

---

### Workflow Manager: Core APIs

All exported from `workflow-manager.ts`:

- **createWorkflow(config: WorkflowConfig): Promise<Workflow>**
  - Generates a `workflowId` (`clx{timestamp}{random}` style)
  - Stores workflow in Redis and indexes it by tenant/user.

- **updateWorkflowStatus(workflowId, status, result?): Promise<Workflow>**
  - Loads the workflow from Redis, merges `result` into `workflow.result`, updates status.
  - Sets `endTime` and `totalDuration` when workflow ends (`COMPLETED`/`FAILED`).

- **createWorkflowStep(workflowId, config, userId): Promise<WorkflowStep>**
  - Creates a step with status `PENDING`, progress 0, and adds it to the workflow’s steps set.

- **updateWorkflowStepStatus(stepId, status, result?, error?): Promise<WorkflowStep>**
  - Loads the step, updates status/result/error, sets `startTime`/`endTime`/`duration` as appropriate.

- **addWorkflowUpdate(workflowId, userId, type, message, stepId?, details?): Promise<WorkflowUpdate>**
  - Creates an update record, links it via the workflow updates list (last 50), and stores it.

- **getWorkflow(workflowId): Promise<Workflow & { steps: WorkflowStep[]; updates: WorkflowUpdate[] } | null>**
  - Hydrates a workflow with its ordered steps and latest updates.
  - Useful for:
    - Admin dashboards
    - Approval pages
    - Debugging.

- **findWorkflowStepByStepId(workflowId, stepId): Promise<WorkflowStep | null>**
  - Iterates steps for a workflow and returns the one whose `stepId` matches (e.g. `draft-email`).

---

### Environment Variables

Core env vars for workflows:

- **Redis / storage**
  - Redis configuration is centralized in `src/lib/redis.ts` (Upstash Redis).

- **Base URLs for workflow links**
  - `LEAD_WORKFLOW_BASE_URL`
    - **Primary** base URL for all workflow-related links (approval, edit, etc.)
    - Recommended to set per-environment:
      - Dev: `http://localhost:3000`
      - Prod: `https://askable.gentic.in` (or your production domain)
  - `NEXT_PUBLIC_APP_URL`
    - Fallback when `LEAD_WORKFLOW_BASE_URL` is not set.
  - `request.nextUrl.origin`
    - Last-resort fallback (current request origin).

**Effective base URL resolution**:

- In `lead-notification.ts` (for email links):
  - `LEAD_WORKFLOW_BASE_URL || NEXT_PUBLIC_APP_URL || 'http://localhost:3000'`

- In `approve/route.ts` (for render + JS fetch):
  - `LEAD_WORKFLOW_BASE_URL || NEXT_PUBLIC_APP_URL || req.nextUrl.origin || 'http://localhost:3000'`

---

### Extending the Workflow System

To add a new workflow:

1. **Define the workflow steps** in a new module under `src/lib/workflow/` (e.g. `customer-onboarding.ts`):
   - Use `createWorkflowStep`, `updateWorkflowStepStatus`, `addWorkflowUpdate` for each step.

2. **Create API routes** under `src/app/api/...` to:
   - Trigger the workflow (`POST` handler that calls `createWorkflow` + step functions).
   - Optionally provide:
     - Status endpoints (e.g. `GET /api/workflows/:id`)
     - UI endpoints (approval, review, etc.).

3. **Use Redis-friendly payloads**:
   - Store small, structured JSON in `config`, `result`, `metadata` fields.
   - Avoid very large payloads; put large blobs elsewhere (e.g. object storage) and reference by ID.

4. **Keep app-specific logic out of the manager**:
   - The manager should stay purely generic (no Askable-specific business logic).
   - All domain logic (email drafting, integrations, etc.) should live in workflow-specific modules.

---

### Future Direction (for the TODO)

When we extract this into a separate service:

- **Service responsibilities**:
  - Expose APIs like:
    - `POST /workflows` (create)
    - `GET /workflows/:id` (status)
    - `POST /workflows/:id/steps` (step updates)
    - `GET /workflows/:id/updates`
  - Handle multi-tenant isolation using `tenantId` and `userId`.

- **Askable app responsibilities**:
  - Call the workflow service for:
    - Creating workflows when new events (e.g. leads) arrive.
    - Querying workflow status for UI.
  - Keep domain logic in-app (drafting emails, calling external APIs) but record progress/updates via workflow service APIs.

- **Benefits**:
  - Shared workflow engine across multiple apps (Askable, AskOut, internal tools).
  - Easier scaling and observability.
  - Clear separation of concerns between workflow orchestration and business logic.

