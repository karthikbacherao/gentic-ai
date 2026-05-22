# SendGrid email — Phase 1 reference (H18)

Live path for **`email.send`** via SendGrid v3 Mail Send. Platform setup: [phase1-operator-e2e.md](./phase1-operator-e2e.md).

## Scope

| Capability | Status |
|------------|--------|
| Validate-on-save (GET `/v3/scopes`) | Yes |
| `email.send` | Yes |
| CMS scoping `integration.scoping.sendgrid.api` | Yes |

## Profile template

```json
{
  "connectorVersion": "sendgrid@1.0.0",
  "cron": "0 0 1 1 *",
  "timeZone": "UTC",
  "opConfigs": [
    {
      "opId": "email.send",
      "filters": {
        "fromEmail": "noreply@your-domain.com",
        "fromName": "Your Team"
      }
    }
  ]
}
```

`fromEmail` must be a verified sender in SendGrid.

## Tool dispatch

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"email.send\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"to\": [\"recipient@example.com\"],
      \"subject\": \"Hello from Askable\",
      \"bodyText\": \"Plain text body\",
      \"idempotencyKey\": \"optional-dedupe-key\"
    }
  }" | jq
```

## WM agent

Use **`askable.integration.email`** with **`stepConfig.connectionId`** pointing at the SendGrid connection.
