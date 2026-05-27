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
        "defaultAttendeeName": "Guest",
        "defaultInviteeTimezone": "America/New_York"
      }
    },
    { "opId": "calendar.meeting.cancel", "filters": {} }
  ]
}
```

## Ops

- **Create:** `GET /event_types/{uuid}` → `GET /event_type_available_times` → `POST /invitees`
- **Cancel:** `POST /scheduled_events/{uuid}/cancellation`

Askable picks the first open slot in a 7-day window (from `startAt`, or the next 7 days). `start_time` must be an exact available slot, not an arbitrary timestamp.

### Location (common 400 cause)

If the event type uses Zoom/Google Meet/etc., `POST /invitees` requires `location.kind` matching the event type. Askable reads this from the event type automatically. For **phone / custom / physical** locations, set profile filters:

```json
"locationKind": "outbound_call",
"locationDetail": "+15551234567"
```

See [Schedule events with AI agents](https://developer.calendly.com/schedule-events-with-ai-agents).

### Plan requirement

Scheduling API (`POST /invitees`) requires a **paid** Calendly plan.

Validate-on-save: `GET /users/me`.

### Rate limits (429)

Each `calendar.meeting.create` performs **three** Calendly API calls (event type, available times, create invitee). A full `dispatch:tenant --all` run plus repeated retries can hit **HTTP 429**. Wait a minute and re-run Calendly only:

```bash
npm run dispatch:tenant -- --all --vendor calendly --tenant-id askable-YOUR_USER_ID
```

Paid Scheduling API plans have higher limits than heavy free-tier testing.

Agent: `askable.integration.calendar`.
