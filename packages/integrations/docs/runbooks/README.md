# Integrations ops runbooks (Phase 1)

Operational guides for `@repo/integrations` and Askable worker routes. Normative
design: [Askable Integrations Design Specification](../../../apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Design-Specification.md).

| Runbook | When to use |
|---------|-------------|
| **[phase1-operator-e2e.md](./phase1-operator-e2e.md)** | **Tenant setup, Admin UI connection + profile, curl E2E verification** |
| **[tenant-integrations-e2e.md](./tenant-integrations-e2e.md)** | **Automated live E2E for all configured ops on a tenant** |
| **CRM** | |
| [hubspot-crm-reference.md](./hubspot-crm-reference.md) | **H14** — HubSpot CRM |
| [hubspot-calendar-reference.md](./hubspot-calendar-reference.md) | **H25** — HubSpot meetings |
| [salesforce-crm-reference.md](./salesforce-crm-reference.md) | **H15** — Salesforce CRM + Events |
| [leadsquared-crm-reference.md](./leadsquared-crm-reference.md) | **H16** — LeadSquared |
| [zoho-reference.md](./zoho-reference.md) | **H17/H22** — Zoho CRM + mail + calendar |
| **Email** | |
| [sendgrid-email-reference.md](./sendgrid-email-reference.md) | **H18** — SendGrid |
| [resend-email-reference.md](./resend-email-reference.md) | **H19** — Resend |
| [smtp-email-reference.md](./smtp-email-reference.md) | **H20** — SMTP |
| [google-workspace-reference.md](./google-workspace-reference.md) | **H21** — Google mail + calendar |
| **Calendar** | |
| [cal-com-calendar-reference.md](./cal-com-calendar-reference.md) | **H24** — Cal.com |
| [calendly-calendar-reference.md](./calendly-calendar-reference.md) | **H23** — Calendly |
| **Phone** | |
| [askable-telephony-reference.md](./askable-telephony-reference.md) | **H27** — Askable telephony |
| **Platform** | |
| [secrets-gcp-sm.md](./secrets-gcp-sm.md) | API key save, rotation, soft delete (default backend) |
| [supabase-vault.md](./supabase-vault.md) | **H12** — Supabase Vault alternative |
| [worker-operations.md](./worker-operations.md) | Scheduler tick, pull-sync, tool dispatch |
| [metrics-and-alerts.md](./metrics-and-alerts.md) | Dashboards, error-code spike alerts (§9.2) |

## Regression tests

From `packages/integrations`:

```bash
npm test
```

Covers profile hash, outbound classification, metrics label cardinality,
`mutatingRetryPolicy` matrix, credential lifecycle (mocked GCP SM), connection
resolution, tool dispatch, and **`phase1-vendor-catalog.test.ts`** (H31 — mocked
HTTP per live vendor).

### Opt-in integration tests (H13)

Requires applied Phase 1 integration migrations and a reachable Postgres URL:

```bash
export INTEGRATIONS_PHASE1_INTEGRATION=1
export DATABASE_URL='postgresql://...'
export PRISMA_REDIS_CACHE=false

# Package: Prisma fixtures + cadence scheduler
cd packages/integrations && npm run test:integration

# Askable: HTTP worker + admin scoping routes
cd apps/askable && npm run test:integration -- src/__tests__/integration/integrations/
```

Skipped when `INTEGRATIONS_PHASE1_INTEGRATION` is unset (default CI).
