# Salesforce CRM — Phase 1 (H15)

## Profile

```json
{
  "connectorVersion": "salesforce-rest@1.0.0",
  "opConfigs": [
    {
      "opId": "crm.contacts.read",
      "filters": { "instanceUrl": "https://YOUR_INSTANCE.my.salesforce.com" }
    },
    {
      "opId": "crm.contacts.update",
      "fieldMap": {
        "callSummary": "Call_Summary__c",
        "callNotes": "Call_Notes__c"
      },
      "writeAllowlist": ["callSummary", "callNotes", "transcriptRef", "disposition"]
    },
    {
      "opId": "calendar.meeting.create",
      "filters": { "instanceUrl": "https://YOUR_INSTANCE.my.salesforce.com" }
    },
    { "opId": "calendar.meeting.cancel", "filters": {} }
  ]
}
```

## Secret

- **Runtime:** Salesforce **access token** (Bearer).
- **Validate ping:** JSON `{ "accessToken": "...", "instanceUrl": "https://..." }` recommended on save.

## Calendar (H26)

- **Create:** `POST .../sobjects/Event`
- **Cancel:** `DELETE .../sobjects/Event/{id}`

## Tool dispatch

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d '{"tenantId":"'$TENANT'","toolName":"crm.contacts.read","args":{"connectionId":"'$CONN'","limit":5}}'
```

Agent: `askable.integration.crm` / `askable.integration.calendar`.
