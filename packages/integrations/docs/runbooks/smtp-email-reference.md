# SMTP email — Phase 1 (H20)

## Secret (JSON)

```json
{
  "host": "smtp.example.com",
  "port": 587,
  "user": "smtp-user",
  "pass": "app-password",
  "secure": false
}
```

## Profile

```json
{
  "connectorVersion": "smtp@1.0.0",
  "opConfigs": [
    {
      "opId": "email.send",
      "filters": { "fromEmail": "noreply@your-domain.com", "fromName": "Askable" }
    }
  ]
}
```

Validate-on-save runs **nodemailer** `verify()` against the relay.

Agent: `askable.integration.email`.
