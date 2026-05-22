# Google Workspace — Phase 1 (H21)

Gmail **send** + Google Calendar **events** on vendor `google`.

## Secret options

1. **Service account JSON** (`client_email`, `private_key`) + profile `delegatedUserEmail` for domain-wide delegation.
2. **OAuth access token:** `{ "accessToken": "ya29..." }` or plain token string.

## Profile

```json
{
  "connectorVersion": "google-mail@1.0.0",
  "opConfigs": [
    {
      "opId": "email.send",
      "filters": {
        "fromEmail": "bot@your-domain.com",
        "gmailUserId": "bot@your-domain.com"
      }
    },
    {
      "opId": "calendar.meeting.create",
      "filters": {
        "calendarId": "primary",
        "defaultAttendeeEmail": "guest@example.com"
      }
    },
    { "opId": "calendar.meeting.cancel", "filters": { "calendarId": "primary" } }
  ]
}
```

## Calendar cancel

`DELETE` Calendar API event by `externalMeetingId`.

Agents: `askable.integration.email`, `askable.integration.calendar`.
