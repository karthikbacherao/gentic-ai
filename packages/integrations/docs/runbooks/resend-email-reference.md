# Resend email — Phase 1 (H19)

## Profile

```json
{
  "connectorVersion": "resend@1.0.0",
  "opConfigs": [
    {
      "opId": "email.send",
      "filters": { "from": "onboarding@resend.dev" }
    }
  ]
}
```

Use verified domain sender in `from` or `fromEmail` filter.

## Validate-on-save

`GET https://api.resend.com/domains` with API key.

Agent: `askable.integration.email`.
