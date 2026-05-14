# Workflow Manager (`apps/workflow-manager`)

Next.js **App Router** service for **Phase 1**:

- **Definitions** — list and create Markdown workflow files under `content/workflows/`.
- **Editor** — server-backed Markdown editor (server actions save to disk).
- **Observability** — stub summary + `GET /api/observability/summary` until Supabase + Redis are connected per [`Askable-Workflow-Manager-Design-Specification.md`](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md).

## Run

```bash
cd apps/workflow-manager
npm install
npm run dev
```

Default URL: **http://localhost:3020**

## Environment

| Variable | Purpose |
|----------|---------|
| `WORKFLOW_MANAGER_DEFINITIONS_DIR` | Optional absolute path to Markdown definitions folder (default: `./content/workflows` under this app). |
| `WORKFLOW_MANAGER_API_TOKEN` | If set, **PUT/POST** on `/api/workflow-definitions*` require `Authorization: Bearer <token>`. |
| `WORKFLOW_MANAGER_REQUIRE_AUTH_FOR_READ` | If `1`, **GET** on those APIs also requires the Bearer token. |

Dashboard **server actions** (create/save Markdown) do not use `WORKFLOW_MANAGER_API_TOKEN`; restrict network access in production or add middleware auth in a follow-up.

## API (machine)

- `GET /api/health` — liveness JSON.
- `GET /api/workflow-definitions` — list `{ definitions: [{ id, href }] }`.
- `POST /api/workflow-definitions` — body `{ id, content? }` create file (409 if exists).
- `GET|PUT /api/workflow-definitions/[id]` — read / replace Markdown body `{ content }`.
- `GET /api/observability/summary` — stub JSON for operators and future dashboards.

## Related docs

- [Askable-Workflow-Manager-Design-Specification.md](../askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md)
