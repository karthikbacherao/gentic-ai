# Calendly calendar — Phase 1 (H23)

## Profile

```json
{
  "connectorVersion": "calendly@1.0.0",
  "opConfigs": [
    {
      "opId": "calendar.meeting.create",
      "filters": {
        "eventTypeUri": "https://api.calendly.com/event_types/XXXXXXXX",
        "defaultAttendeeEmail": "guest@example.com",
        "defaultAttendeeName": "Guest"
      }
    },
    { "opId": "calendar.meeting.cancel", "filters": {} }
  ]
}
```

## Ops

- **Create:** `POST /invitees` with `event_type` URI and `start_time`
- **Cancel:** `POST /scheduled_events/{uuid}/cancellation`

Validate-on-save: `GET /users/me`.

Agent: `askable.integration.calendar`.
