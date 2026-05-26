# HubSpot CRM — Phase 1 reference integration (H14)

End-to-end reference for **`crm.contacts.read`** and **`crm.contacts.update`** on HubSpot private apps. General platform setup: [phase1-operator-e2e.md](./phase1-operator-e2e.md).

## Scope (H14 complete)

| Capability | Status |
|------------|--------|
| Validate-on-save (live API ping) | Yes |
| `crm.contacts.read` (list + cursor) | Yes |
| `crm.contacts.update` (allowlisted PATCH) | Yes |
| Canonical ↔ HubSpot field map (defaults + profile overrides) | Yes |
| Pull sync + changelog | Yes |
| CMS scoping `integration.scoping.hubspot.crm` | Yes |
| Tool dispatch `crm.contacts.read` / `crm.contacts.update` | Yes |

Non-CRM HubSpot capabilities (`email.send`, calendar, phone on HubSpot vendor) remain **stub** until optional **H25** or category agents use another vendor.

## HubSpot private app

Required scopes (see `apps/askable/cms/integration-scoping/hubspot-crm.ts`):

- `crm.objects.contacts.read`
- `crm.objects.contacts.write` (for `crm.contacts.update`)

## Profile template

```json
{
  "connectorVersion": "hubspot-crm@1.0.0",
  "cron": "0 */6 * * *",
  "timeZone": "UTC",
  "opConfigs": [
    {
      "opId": "crm.contacts.read",
      "fieldMap": {
        "email": "email",
        "firstName": "firstname",
        "lastName": "lastname"
      }
    },
    {
      "opId": "crm.contacts.update",
      "filters": { "logMode": "call" },
      "writeAllowlist": [
        "callSummary",
        "callNotes",
        "transcriptRef",
        "disposition"
      ]
    }
  ]
}
```

### `crm.contacts.update` → Calls timeline (default)

By default HubSpot uses **`logMode: "call"`** (or omit `logMode`): Askable creates a **Call** activity on the contact ([HubSpot Calls API](https://developers.hubspot.com/docs/api-reference/crm-calls-v3/guide)) with:

| Canonical field | HubSpot Call field |
|-----------------|-------------------|
| `callSummary` | `hs_call_title` + body section |
| `callNotes` | `hs_call_body` |
| `transcriptRef` | `hs_call_body`, or `hs_call_recording_url` if value is `https://…` |
| `disposition` | `hs_call_body` |

No custom contact properties (`call_summary`, etc.) are required.

Optional profile filters: `callDirection` (`OUTBOUND` default), `logMode: "contact"` to PATCH contact properties via **`fieldMap`** instead (legacy/custom-property path).

## Tool dispatch — update (allowlisted)

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"crm.contacts.update\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"externalId\": \"HUBSPOT_CONTACT_ID\",
      \"fields\": { \"callSummary\": \"Voice call completed — summary here\" }
    }
  }" | jq
```

Use a real HubSpot contact id from a prior **`crm.contacts.read`** response (`externalId`).

## Workflow Manager agents (H34 / H28)

Use packaged **`agentId`** values on sequential WM steps (requires **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`** on agent-runtime):

| Step kind | `agentId` | `stepConfig` |
|-----------|-----------|--------------|
| Read / update CRM | `askable.integration.crm` | `{ "connectionId": "<CONN>" }` |
| Send email | `askable.integration.email` | `{ "connectionId": "<mail-conn>" }` |
| Schedule / cancel meeting | `askable.integration.calendar` | `{ "connectionId": "<cal-conn>" }` |
| Call / transcription | `askable.integration.telephony` | `{ "connectionId": "<tel-conn>" }` |

The Askable **`workflow-llm`** handler runs a Gemini tool loop and calls in-process **`tool-dispatch`** (not LLM-only prose).

## Verification checklist

- [ ] Admin validate-on-save succeeds
- [ ] `crm.contacts.read` with `limit: 5` returns canonical-shaped contacts
- [ ] `crm.contacts.update` patches only allowlisted canonical fields
- [ ] `pull-sync` writes `IntegrationChangelogFact` rows
- [ ] `npm test` in `packages/integrations` (includes `hubspot.test.ts`, `field-map.test.ts`)

## Tests

```bash
cd packages/integrations && npm test
```

Opt-in DB harness: `INTEGRATIONS_PHASE1_INTEGRATION=1` (see [phase1-operator-e2e.md](./phase1-operator-e2e.md)).
