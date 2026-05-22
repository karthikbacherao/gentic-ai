# Tenant integrations E2E (automated)

Runs **live** `tool-dispatch` against every **(connection, opId)** in the tenant’s saved integration profiles. Discovers configuration from the database—no hard-coded vendor list.

## Prerequisites

1. **Migrations applied** and **real API keys** saved via Admin (`/askable/admin/integrations`).
2. **Secrets backend** reachable from your machine:
   - GCP: `INTEGRATION_GCP_PROJECT_ID` + `gcloud auth application-default login`
   - Or `INTEGRATION_SECRET_BACKEND=supabase_vault`
3. Know your **`tenantId`** (from login / `AskbUserRole`, e.g. `askable-<userId>`).

For **Askable telephony** probes, set `INTEGRATION_WORKER_CRON_SECRET` (same as Askable app) so `phone.transcription.accept` can call internal routes.

## Run (read-only default)

Probes **`crm.contacts.read`** (limit 1) and **`phone.transcription.accept`** (synthetic call id) when configured. Skips mutating ops unless env flags are set.

```bash
cd packages/integrations

export INTEGRATIONS_TENANT_E2E=1
export INTEGRATIONS_E2E_TENANT_ID='askable-YOUR_USER_ID'
export DATABASE_URL='postgresql://...'
export PRISMA_REDIS_CACHE=false
export INTEGRATION_GCP_PROJECT_ID='your-gcp-project'
export INTEGRATION_WORKER_CRON_SECRET='your-worker-secret'

npm run test:tenant-e2e
```

## Optional: mutating probes

```bash
export INTEGRATIONS_E2E_ALLOW_MUTATIONS=1
export INTEGRATIONS_E2E_EMAIL_TO='you@example.com'          # email.send
export INTEGRATIONS_E2E_CRM_EXTERNAL_ID='HUBSPOT_CONTACT_ID' # crm.contacts.update
export INTEGRATIONS_E2E_PHONE_E164='+919876543210'         # phone.call.trigger (real call if Exotel configured)
export INTEGRATIONS_E2E_MEETING_EXTERNAL_ID='event-id'      # calendar.meeting.cancel only
# Optional override instead of reading Askable connection secret:
export INTEGRATIONS_E2E_ASKABLE_TENANT_TOKEN='your-tenant-token'
```

| Op | Default | With mutations + env |
|----|---------|----------------------|
| `crm.contacts.read` | Runs | Runs |
| `crm.contacts.update` | Skip | Needs `CRM_EXTERNAL_ID` |
| `email.send` | Skip | Needs `EMAIL_TO` |
| `calendar.meeting.create` | Skip | Runs (creates real meeting) |
| `calendar.meeting.cancel` | Skip | Needs `MEETING_EXTERNAL_ID` |
| `phone.call.trigger` | Skip | Needs `PHONE_E164` (may place call) |
| `phone.transcription.accept` | Runs | Runs (changelog only) |

## HTTP route variant (Askable)

Same runner via internal API (validates route + auth):

```bash
cd apps/askable
export INTEGRATIONS_TENANT_E2E=1
export INTEGRATIONS_E2E_TENANT_ID='...'
export INTEGRATION_WORKER_CRON_SECRET='...'
npm run test:integration -- src/__tests__/integration/integrations/tenant-integrations-e2e.integration.test.ts
```

## CI

Not enabled in default CI (requires secrets + tenant data). Use a dedicated job with protected secrets and a staging `INTEGRATIONS_E2E_TENANT_ID`.

## Related

- [phase1-operator-e2e.md](./phase1-operator-e2e.md) — manual Admin setup
- [worker-operations.md](./worker-operations.md) — curl reference
