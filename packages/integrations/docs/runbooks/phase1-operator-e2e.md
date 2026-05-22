# Phase 1 operator setup and end-to-end verification

Step-by-step guide to configure a **tenant**, add an **integration connection** (UI), and verify **worker execution** (console / curl). Complements [secrets-gcp-sm.md](./secrets-gcp-sm.md), [worker-operations.md](./worker-operations.md), and the [Integrations Management Plan](../../../apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Management-Plan.md).

**Phase 1 reference paths (H33 — one live vendor per category):**

| Category | Vendor | Runbook |
|----------|--------|---------|
| CRM | HubSpot | [hubspot-crm-reference.md](./hubspot-crm-reference.md) |
| Email | SendGrid | [sendgrid-email-reference.md](./sendgrid-email-reference.md) |
| Calendar | Cal.com | [cal-com-calendar-reference.md](./cal-com-calendar-reference.md) |
| Phone | Askable telephony | [askable-telephony-reference.md](./askable-telephony-reference.md) |

Full vendor index: [runbooks README](./README.md). Sample WM: [`integration-crm-email-notify.md`](../../../workflow-manager/content/workflows/integration-crm-email-notify.md).

---

## Prerequisites

### 1. Database migrations

Integration tables must exist before Admin or worker routes work.

```bash
cd packages/database

# Development
npm run deploy:dev
# or: npx dotenv-cli -e .env.development -- prisma migrate deploy

# Production
npm run deploy:prod
# or: npx dotenv-cli -e .env.production -- prisma migrate deploy
```

Relevant migrations (in order):

| Migration | Purpose |
|-----------|---------|
| `20260521043340_askable_integration_phase1_tables` | Connections, profiles, sync state, changelog, audit |
| `20260521043400_askable_integration_secret_backend` | Idempotent `secretBackend` if phase1 ran without it |

If deploy failed on the removed migration `20260520121500_askable_integration_secret_backend`:

```bash
npx dotenv-cli -e .env.production -- prisma migrate resolve --rolled-back 20260520121500_askable_integration_secret_backend
npx dotenv-cli -e .env.production -- prisma migrate deploy
```

Use **`npx dotenv-cli`** (npm), not the Python `dotenv` CLI (`-e` means something else there).

Then regenerate the client:

```bash
npx prisma generate
```

### 2. Askable environment (`apps/askable/.env.local` or deployment env)

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` / `DIRECT_URL` | Yes | Same DB migrations were applied to |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Admin sign-in |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Admin sign-in |
| `INTEGRATION_GCP_PROJECT_ID` | Yes (GCP default) | Where API keys are stored |
| `INTEGRATION_SECRET_BACKEND` | No | Omit or `gcp_secret_manager` (default) |
| `INTEGRATION_WORKER_CRON_SECRET` | Yes (worker curl) | Bearer for internal worker routes |
| GCP credentials (ADC) | Yes (GCP default) | See [secrets-gcp-sm.md](./secrets-gcp-sm.md) |

**GCP local dev (simplest):**

```bash
gcloud auth application-default login
gcloud config set project YOUR_PROJECT_ID
export INTEGRATION_GCP_PROJECT_ID=YOUR_PROJECT_ID
```

**Alternative:** `INTEGRATION_SECRET_BACKEND=supabase_vault` — see [supabase-vault.md](./supabase-vault.md); no GCP.

Optional for fewer surprises with cached Prisma reads:

```bash
export PRISMA_REDIS_CACHE=false
```

### 3. Run Askable

```bash
cd apps/askable
npm run dev
```

---

## Tenant setup

Integrations are scoped by **`tenantId`** on `AskbUserRole`, not a separate tenant table.

### Option A — Sign up / log in (typical)

1. Open **`http://localhost:3000/login`** (or your deployment login URL).
2. Register or sign in with Supabase auth.
3. Login creates (or loads) **`AskbUserRole`** with:
   - **`tenantId`:** `askable-<userId>` (default)
   - **`role`:** `admin`

Use the **`tenantId`** shown in the session / dashboard profile when running worker curl commands.

### Option B — Dedicated client tenant (SQL)

For a fixed tenant id (e.g. `acme-demo`) mapped to your operator email:

```sql
INSERT INTO askable_user_roles (id, email, role, "tenantId", "isActive", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'you@yourcompany.com',
  'admin',
  'acme-demo',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (email, "tenantId") DO UPDATE SET "isActive" = true;
```

Sign in as that email; Admin APIs use **`acme-demo`**.

---

## Create integration (Admin UI)

### Sign-in required

Admin routes require a Supabase **Bearer** token. The UI disables **Validate & save key** until `localStorage.auth` contains `session.access_token`.

**Use:** **`http://localhost:3000/askable/admin/integrations`** after login (dashboard layout enforces auth).

**Avoid:** `/admin/integrations` without login — the form renders but save is disabled and APIs return **401**.

### HubSpot private app scopes

Create a private app in HubSpot (see scoping panel in UI, sourced from `apps/askable/cms/integration-scoping/hubspot-crm.ts`):

| Scope | Purpose |
|-------|---------|
| `crm.objects.contacts.read` | Validate-on-save + `crm.contacts.read` |
| `crm.objects.contacts.write` | `crm.contacts.update` |
| `crm.schemas.contacts.read` | Optional — custom contact properties |

Validate-on-save calls:

`GET https://api.hubapi.com/crm/v3/objects/contacts?limit=1`

**401/403 on save** → fix scopes or token; nothing is written to GCP Secret Manager.

### UI steps

1. **Add connection**
   - Vendor: **HubSpot**
   - Display name: e.g. `Acme HubSpot CRM`
   - API key: paste private app token
   - Click **Validate & save key**
2. On success: connection appears in the list (masked key suffix only).
3. Select the connection → **Save profile** (JSON). Example:

```json
{
  "connectorVersion": "hubspot-crm@1.0.0",
  "cron": "0 */6 * * *",
  "timeZone": "UTC",
  "dedupeKeyTemplate": null,
  "opConfigs": [
    {
      "opId": "crm.contacts.read",
      "fieldMap": { "email": "email", "firstName": "firstname", "lastName": "lastname" }
    },
    {
      "opId": "crm.contacts.update",
      "fieldMap": {},
      "writeAllowlist": ["callSummary", "callNotes", "disposition"]
    }
  ]
}
```

4. Note from the UI after save:
   - **`connectionId`** (list / detail)
   - **`profileContentHash`** (chip on profile panel)

---

## End-to-end verification (console)

Set shell variables from the UI / DB:

```bash
export BASE=http://localhost:3000
export SECRET='your-INTEGRATION_WORKER_CRON_SECRET'
export TENANT='askable-xxxxxxxx'          # your AskbUserRole.tenantId
export CONN='clxxxxxxxx'                  # connection id
export HASH='sha256:...'                  # profileContentHash from UI
```

### 1. List eligible connections

```bash
curl -s -H "Authorization: Bearer $SECRET" \
  "$BASE/api/internal/integrations/eligible-connections?tenantId=$TENANT&toolName=crm.contacts.read" | jq
```

Expect one connection; `requiresExplicitConnectionId: false` when only one HubSpot CRM connection exists.

### 2. Tool dispatch (live HubSpot read)

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"crm.contacts.read\",
    \"args\": { \"connectionId\": \"$CONN\", \"limit\": 5 }
  }" | jq
```

Stable tool names also include legacy aliases (e.g. `crm.read_contacts`); see `@repo/integrations/skills` tool registry.

### 2b. Tool dispatch — update contact (allowlisted fields)

Requires profile **`crm.contacts.update`** with **`writeAllowlist`** and **`fieldMap`** (see [hubspot-crm-reference.md](./hubspot-crm-reference.md)). Use a contact **`externalId`** from step 2.

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"crm.contacts.update\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"externalId\": \"HUBSPOT_CONTACT_ID\",
      \"fields\": { \"callSummary\": \"Test summary from Phase 1 E2E\" }
    }
  }" | jq
```

### 3. Pull sync (changelog + cursor)

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/pull-sync" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"connectionId\": \"$CONN\",
    \"opId\": \"crm.contacts.read\",
    \"profileContentHash\": \"$HASH\",
    \"connectorVersion\": \"hubspot-crm@1.0.0\",
    \"idempotencyKey\": \"pull:manual-$(date +%s)\"
  }" | jq
```

### 4. Scheduler tick (optional)

Runs **all** due crons in the database for that environment — use carefully on shared dev DB.

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/scheduler-tick" \
  -d '{"tickAt":"2026-05-20T12:00:00.000Z"}' | jq
```

---

## Verify in the database

```sql
-- Connection + secret ref (no plaintext key)
SELECT id, "tenantId", vendor, status, "secretBackend", "secretResourceName", "keyFingerprintSuffix"
FROM askable_integration_connections
WHERE "tenantId" = 'YOUR_TENANT_ID';

-- Profile + hash
SELECT "connectionId", "profileContentHash", "connectorVersion", cron
FROM askable_integration_profiles
WHERE "tenantId" = 'YOUR_TENANT_ID';

-- After pull-sync / tool run
SELECT COUNT(*) FROM askable_integration_audit_events WHERE "tenantId" = 'YOUR_TENANT_ID';
SELECT COUNT(*) FROM askable_integration_changelog_facts WHERE "tenantId" = 'YOUR_TENANT_ID';
```

---

## Automated integration tests (no real HubSpot)

Opt-in suites use fake secret refs and mocked or skipped vendor I/O:

```bash
export INTEGRATIONS_PHASE1_INTEGRATION=1
export PRISMA_REDIS_CACHE=false
# DATABASE_URL must point at a DB with integration migrations applied

cd packages/integrations && npm run test:integration

cd apps/askable && npm run test:integration -- src/__tests__/integration/integrations/
```

See [README.md](./README.md#regression-tests).

---

## Troubleshooting

| Symptom | Likely fix |
|---------|------------|
| “Sign in to manage…” / save disabled | Log in; open `/askable/admin/integrations`; check `localStorage.auth` |
| Save key 401 / HubSpot rejected | Fix private app scopes (`crm.objects.contacts.read`) |
| Save key GCP error | `INTEGRATION_GCP_PROJECT_ID` + `gcloud auth application-default login` |
| GET connections 503 | Run `prisma migrate deploy` (integration tables missing) |
| `updatedAt.toISOString is not a function` | Fixed in `connection-dto.ts`; restart app |
| Worker 401 | Set `INTEGRATION_WORKER_CRON_SECRET`; send `Authorization: Bearer` |
| Tool dispatch 409 | Multiple CRM connections — pass explicit `connectionId` in `args` |
| `P3018` / table does not exist on migrate | Resolve rolled-back `20260520121500`, pull latest migrations, redeploy |

---

## Related docs

| Doc | Topic |
|-----|-------|
| [secrets-gcp-sm.md](./secrets-gcp-sm.md) | GCP Secret Manager, rotate, soft delete |
| [supabase-vault.md](./supabase-vault.md) | Vault backend |
| [worker-operations.md](./worker-operations.md) | Worker route reference |
| [packages/integrations/README.md](../../README.md) | Package API surface |
