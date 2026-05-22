# Zoho CRM + Mail + Calendar — Phase 1 (H17 / H22)

Single **`zoho`** vendor connection covers CRM, email, and calendar ops.

## Secret

OAuth **access token** string (stored as connection secret; runtime header `Zoho-oauthtoken`).

## Profile filters (examples)

| Op | Filters |
|----|---------|
| `crm.contacts.read` | `apiDomain`: `https://www.zohoapis.in` (or `.com`) |
| `email.send` | `fromEmail`, `mailAccountId`, optional `mailApiDomain` |
| `calendar.meeting.*` | `calendarUid`, `defaultAttendeeEmail`, optional `calendarApiDomain` |

## Tool dispatch

```bash
# CRM read
-d '{"tenantId":"'$TENANT'","toolName":"crm.contacts.read","args":{"connectionId":"'$CONN'","limit":10}}'

# Email
-d '{"tenantId":"'$TENANT'","toolName":"email.send","args":{"connectionId":"'$CONN'","to":["u@example.com"],"subject":"Hi","bodyText":"..."}}'
```

Agents: `askable.integration.crm`, `askable.integration.email`, `askable.integration.calendar`.
