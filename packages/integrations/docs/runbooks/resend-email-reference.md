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

`GET https://api.resend.com/domains` with the API key.

- **Full access** keys: domains list returns 200 → accepted.
- **Sending access** keys (recommended): domains returns `401` with `restricted_api_key` → still accepted (key is valid for `email.send`).
- **Invalid** keys: `403` / `invalid_api_key` → rejected.

Use **Sending access** in Resend dashboard (matches Askable scoping). Do not paste keys with extra quotes or whitespace.

Agent: `askable.integration.email`.
