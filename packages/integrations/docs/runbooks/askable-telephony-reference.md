# Askable telephony — Phase 1 reference (H27)

Live path for **`phone.call.trigger`** and **`phone.transcription.accept`**. Platform setup: [phase1-operator-e2e.md](./phase1-operator-e2e.md).

## Scope

| Capability | Status |
|------------|--------|
| Validate-on-save (token length) | Yes |
| `phone.call.trigger` (Exotel via internal route) | Yes |
| `phone.transcription.accept` (MANUAL changelog) | Yes |
| CMS scoping `integration.scoping.askable.telephony` | Yes |

## Environment (Askable app)

| Variable | Purpose |
|----------|---------|
| `INTEGRATION_WORKER_CRON_SECRET` | Bearer for internal telephony routes + adapter |
| `INTEGRATION_ASKABLE_BASE_URL` | Base URL for adapter callbacks (default `http://127.0.0.1:3000`) |
| `EXOTEL_*` | Platform Exotel credentials for outbound calls |

## Connection secret

Store a **tenant-scoped token** (≥16 characters). Tool calls must pass the same value as **`tenantToken`** in the op payload (validated against the connection secret).

## Profile template

```json
{
  "connectorVersion": "askable-telephony@1.0.0",
  "cron": "0 0 1 1 *",
  "timeZone": "UTC",
  "opConfigs": [
    {
      "opId": "phone.call.trigger",
      "filters": { "defaultAgentId": "askable-demo-telephony" }
    },
    {
      "opId": "phone.transcription.accept",
      "filters": {}
    }
  ]
}
```

## Tool dispatch — trigger call

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"phone.call.trigger\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"toE164\": \"+919876543210\",
      \"tenantToken\": \"YOUR_STORED_TENANT_TOKEN\",
      \"correlationId\": \"wm-step-1\"
    }
  }" | jq
```

## Tool dispatch — accept transcription

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"phone.transcription.accept\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"callId\": \"CA123\",
      \"tenantToken\": \"YOUR_STORED_TENANT_TOKEN\",
      \"transcriptSummary\": \"Customer asked for pricing\",
      \"disposition\": \"qualified\"
    }
  }" | jq
```

Writes **`IntegrationChangelogFact`** with `source: MANUAL`.

## WM agent

Use **`askable.integration.telephony`** with **`stepConfig.connectionId`**.
