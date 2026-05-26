# Tenant integrations E2E (automated)

Runs **live** `tool-dispatch` against every **(connection, opId)** in the tenant’s saved integration profiles. Discovers configuration from the database—no hard-coded vendor list.

## Prerequisites

1. **Migrations applied** and **real API keys** saved via Admin (`/askable/admin/integrations`).
2. **Secrets backend** reachable from your machine:
   - GCP: `INTEGRATION_GCP_PROJECT_ID` + `gcloud auth application-default login`
   - Or `INTEGRATION_SECRET_BACKEND=supabase_vault`
3. Know your **`tenantId`** (from login / `AskbUserRole`, e.g. `askable-<userId>`).

For **Askable telephony** probes, set `INTEGRATION_WORKER_CRON_SECRET` (same as Askable app) so `phone.transcription.accept` can call internal routes.

## CLI script (recommended for read / update)

Loads **`apps/askable/.env.test`** (same as integration tests; overrides base `.env` files). Uses in-process tool-dispatch (Askable dev server **not** required).

```bash
cd packages/integrations

# Add to apps/askable/.env.test:
# INTEGRATIONS_DISPATCH_TENANT_ID=askable-YOUR_USER_ID
# DATABASE_URL=...
# INTEGRATION_GCP_PROJECT_ID=...

# One connection on the tenant — no --connection-id needed
npm run dispatch:tenant -- --read --limit 5

# Update (set external id in .env.test or flag)
npm run dispatch:tenant -- --update --external-id 003XXXXXXXXXXXXXXX

# Read then update
npm run dispatch:tenant -- --read --update --external-id 003XXXXXXXXXXXXXXX

# Only if you have multiple CRM connections for the same op:
# npm run dispatch:tenant -- --read --connection-id clxxxxxxxx

# All configured ops (same rules as test:tenant-e2e)
npm run dispatch:tenant -- --all --tenant-id askable-YOUR_USER_ID
```

`INTEGRATION_WORKER_CRON_SECRET` is **not** needed for this script (only for HTTP curl / telephony internal routes).

## CRM read + update loop (Salesforce example)

Phase 1 does **not** create contacts—seed one in the CRM, then read and patch via Askable.

### 1. Prerequisites

- Active Salesforce connection + profile with **both** `crm.contacts.read` and `crm.contacts.update`.
- **Each** opConfig that calls Salesforce REST must include the same `filters.instanceUrl` (update fails without it even when read works).
- Update `fieldMap` / `writeAllowlist` must match **existing** Salesforce columns. If you see `Vendor HTTP 400: No such column 'Call_Summary__c'`, create that custom field or map `callSummary` to `Description` for a quick test. See [salesforce-crm-reference.md](./salesforce-crm-reference.md).

```bash
cd packages/integrations
npm run dispatch:tenant -- --list --tenant-id askable-YOUR_USER_ID
```

Expect two runnable probes for Salesforce.

### 2. Create a dummy Contact (Salesforce CLI)

```bash
# Authenticate once: sf org login web --alias askable-dev
TIMESTAMP=$(date +%s)
sf data create record --sobject Contact \
  --values "LastName=AskableE2E LastName=${TIMESTAMP} Email=askable-e2e-${TIMESTAMP}@example.com" \
  --target-org askable-dev --json
# Note the "id" in result (15/18-char Contact Id, e.g. 003dN00000NT6pZQAT)
```

Or create a Contact in Salesforce Setup UI and copy its Id.

### 3. Read (discover `externalId`)

```bash
npm run dispatch:tenant -- --read --limit 5 --tenant-id askable-YOUR_USER_ID
```

Use `contacts[].externalId` from the JSON output.

### 4. Update (mutating)

```bash
export INTEGRATIONS_E2E_CRM_EXTERNAL_ID='003dN00000NT6pZQAT'   # or pass --external-id

npm run dispatch:tenant -- \
  --read --update \
  --external-id "$INTEGRATIONS_E2E_CRM_EXTERNAL_ID" \
  --tenant-id askable-YOUR_USER_ID
```

`--update` sets `allowMutations` automatically. It patches `callSummary` with a probe string (mapped via your profile `fieldMap`).

### 5. Verify in Salesforce

```bash
sf data get record --sobject Contact --record-id 003dN00000NT6pZQAT \
  --target-org askable-dev
```

Or run `--read` again and confirm mapped canonical fields changed.

### 6. Vitest harness (optional)

Same tenant DB + secrets; read always runs; update only with mutations env:

```bash
export INTEGRATIONS_TENANT_E2E=1
export INTEGRATIONS_E2E_TENANT_ID='askable-YOUR_USER_ID'
export INTEGRATIONS_E2E_ALLOW_MUTATIONS=1
export INTEGRATIONS_E2E_CRM_EXTERNAL_ID='003dN00000NT6pZQAT'
npm run test:tenant-e2e
```

## Vitest tenant E2E (read-only default)

Probes **`crm.contacts.read`** (limit 1) and **`phone.transcription.accept`** (synthetic call id) when configured. Skips mutating ops unless env flags are set.

```bash
cd packages/integrations

export INTEGRATIONS_TENANT_E2E=1
export INTEGRATIONS_E2E_TENANT_ID='askable-YOUR_USER_ID'
export DATABASE_URL='postgresql://...'
export PRISMA_REDIS_CACHE=false
export INTEGRATION_GCP_PROJECT_ID='your-gcp-project'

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
