# LeadSquared CRM — Phase 1 (H16)

## Secret (JSON)

```json
{
  "accessKey": "YOUR_ACCESS_KEY",
  "secretKey": "YOUR_SECRET_KEY",
  "apiHost": "https://api-in21.leadsquared.com"
}
```

## Profile

```json
{
  "connectorVersion": "leadsquared-crm@1.0.0",
  "opConfigs": [
    { "opId": "crm.contacts.read", "filters": { "apiHost": "https://api-in21.leadsquared.com" } },
    {
      "opId": "crm.contacts.update",
      "writeAllowlist": ["callSummary", "callNotes", "transcriptRef", "disposition"]
    }
  ]
}
```

Map canonical fields to LeadSquared schema names in `fieldMap` (defaults use `mx_*` placeholders — replace with your account field API names).

## Ops

- **Read:** `Leads.Get` (paged by `cursor` = page index)
- **Update:** `Lead.Update?leadId=`

Agent: `askable.integration.crm`.
