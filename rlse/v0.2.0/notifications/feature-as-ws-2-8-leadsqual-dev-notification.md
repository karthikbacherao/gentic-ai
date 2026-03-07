# Feature complete: AS-WS-2-8 — LeadsQual Agent Flows

**To:** DEV EMAIL group  
**Subject:** [Feature complete] AS-WS-2-8 LeadsQual Agent Flows – v0.2.0

---

## Feature summary

LeadsQual agent flows are now available. You can create agents that qualify inbound leads (lead → MQL), collect data, send it by email, and optionally connect to a CRM.

## What was implemented

- **New create-agent experience:** The default create-agent flow uses a prompt builder (role, industry, category, values) and supports LeadsQual agents. The previous simple form remains available for existing workflows.
- **LeadsQual agent type:** Agents can be created with type **leads-qual** and configured with qualifying questions, data collection (name, email, phone, qualifiers), email delivery of collected data, and optional CRM configuration (push lead and update status).
- **Agents page:** Each agent has a dedicated page with the embedded voice agent and, for LeadsQual agents, a real-time leads and qualification panel.

## Release

This feature is part of the v0.2.0 release.

## Follow-ups

- Deploy to staging and verify the new create-agent flow and agent pages.
- Optional: connect to your CRM when endpoints are ready (configuration is already in place).

---

## Feature notification curl (sales-focused, customer-oriented)

Run from the askable app (or use the correct base URL). If `RELEASE_NOTIFICATION_API_KEY` is set, add: `-H "x-api-key: $RELEASE_NOTIFICATION_API_KEY"`.

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "LeadsQual Agent Flows",
    "version": "v0.2.0",
    "featureSummary": "We are excited to announce LeadsQual: voice agents that turn website visitors into qualified leads. You can now create agents that ask the right questions, collect contact and qualification details in a natural conversation, and deliver ready-to-use lead data to your team by email or CRM—so sales can focus on high-intent prospects.",
    "deliverables": [
      "New agent builder with prompt builder and LeadsQual options for qualifying leads",
      "Configurable qualifying questions and guidelines to move leads to MQL",
      "Automatic collection of name, email, phone, and custom qualifiers during the conversation",
      "Email delivery of lead data and conversation summary to your chosen recipients",
      "Optional CRM-ready configuration to push leads and update status when your integration is ready",
      "Real-time leads panel so you can see qualified leads as conversations happen"
    ],
    "followUps": [
      "Deploy to staging and try the new agent builder and leads panel",
      "Connect your CRM when ready—configuration is in place for a quick integration"
    ]
  }'
```
