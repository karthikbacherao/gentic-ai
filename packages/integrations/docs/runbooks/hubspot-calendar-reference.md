# HubSpot CRM meetings — Phase 1 (H25)

Optional **calendar** path on the same **`hubspot`** connection as CRM (H14).

## Profile

Add calendar op configs alongside CRM ops:

```json
{
  "opId": "calendar.meeting.create",
  "filters": {}
},
{ "opId": "calendar.meeting.cancel", "filters": {} }
```

## Ops

- **Create:** `POST /crm/v3/objects/meetings` (`hs_meeting_title`, `hs_meeting_start_time`, `hs_meeting_end_time`)
- **Cancel:** `PATCH` meeting `hs_meeting_outcome` → `CANCELED`

Requires CRM meeting scopes on the private app (see HubSpot meetings API docs).

Agent: `askable.integration.calendar` with HubSpot **`connectionId`**.
