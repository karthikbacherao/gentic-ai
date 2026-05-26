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
      "filters": { "instanceUrl": "https://YOUR_INSTANCE.my.salesforce.com" },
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

## Custom fields (update)

`crm.contacts.update` PATCHes only fields in your profile **`fieldMap`**. Defaults map `callSummary` → **`Call_Summary__c`** and `callNotes` → **`Call_Notes__c`**. Those columns must exist on **Contact** in your org, or Salesforce returns HTTP **400** (`No such column 'Call_Summary__c'…`).

**Option A — production:** Setup → Object Manager → Contact → create Long Text Area fields `Call_Summary` and `Call_Notes` (API names `Call_Summary__c`, `Call_Notes__c`).

**Option B — quick E2E:** Point `fieldMap.callSummary` at a standard field, e.g. `"Description"`, and keep it in `writeAllowlist`.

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
