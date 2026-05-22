# Cal.com calendar — Phase 1 reference (H24)

Live path for **`calendar.meeting.create`** and **`calendar.meeting.cancel`**. Platform setup: [phase1-operator-e2e.md](./phase1-operator-e2e.md).

## Scope

| Capability | Status |
|------------|--------|
| Validate-on-save (GET `/v2/me`) | Yes |
| `calendar.meeting.create` | Yes |
| `calendar.meeting.cancel` | Yes |
| CMS scoping `integration.scoping.cal_com.api` | Yes |

## Profile template

```json
{
  "connectorVersion": "cal-com@1.0.0",
  "cron": "0 0 1 1 *",
  "timeZone": "UTC",
  "opConfigs": [
    {
      "opId": "calendar.meeting.create",
      "filters": {
        "eventTypeId": 123456,
        "defaultAttendeeEmail": "guest@example.com",
        "defaultAttendeeName": "Guest"
      }
    },
    {
      "opId": "calendar.meeting.cancel",
      "filters": {}
    }
  ]
}
```

Replace **`eventTypeId`** with the numeric id from Cal.com → Event Types.

## Tool dispatch — create

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"calendar.meeting.create\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"title\": \"Product demo\",
      \"startAt\": \"2026-06-15T14:00:00.000Z\",
      \"endAt\": \"2026-06-15T14:30:00.000Z\",
      \"attendeeEmails\": [\"prospect@example.com\"],
      \"timeZone\": \"UTC\"
    }
  }" | jq
```

Use **`externalMeetingId`** from the response for cancel.

## Tool dispatch — cancel

```bash
curl -s -X POST -H "Authorization: Bearer $SECRET" -H "Content-Type: application/json" \
  "$BASE/api/internal/integrations/tool-dispatch" \
  -d "{
    \"tenantId\": \"$TENANT\",
    \"toolName\": \"calendar.meeting.cancel\",
    \"args\": {
      \"connectionId\": \"$CONN\",
      \"externalMeetingId\": \"BOOKING_UID\",
      \"reason\": \"Rescheduled\"
    }
  }" | jq
```

## WM agent

Use **`askable.integration.calendar`** with **`stepConfig.connectionId`** for the Cal.com connection.
