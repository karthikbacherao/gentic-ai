# Feature complete: AS-WS-2-9 — PreSales Agent Flows

**To:** DEV EMAIL group  
**Subject:** [Feature complete] AS-WS-2-9 PreSales Agent Flows – v0.2.0

---

## Feature summary

PreSales agent flows are now available. You can create agents that work with your existing sales pipeline: they reach out to Sales Qualified Leads, run the pre-sales steps you define, and either schedule a call with a real agent or hand off the conversation when the lead is ready to talk.

## What was implemented

- **PreSales agent type:** Create agents that operate on SQLs already in your pipeline. You define the pre-sales workflow (discovery questions, nurture, objection handling) and the outcomes: schedule a call for a sales rep or transfer the conversation to a human when the lead is ready.
- **Create-agent experience:** In the agent builder, choose PreSales and configure workflow steps and outcomes. Add handoff phone numbers so the agent can collect the lead’s number and initiate a callback or warm transfer.
- **SQL context:** When starting a conversation with a specific lead, you can pass lead context (name, company, stage) so the agent personalizes the conversation and follows your process before scheduling or transferring.

## Release

This feature is part of the v0.2.0 release.

## Follow-ups

- Deploy to staging and create a PreSales agent with workflow steps and transfer/handoff configured.
- Verify that when a lead says they’re available for a call, the agent asks for their phone number and completes the handoff instead of ending the conversation.

---

## Feature notification curl (sales-oriented, customer-friendly)

Run from the askable app (or use the correct base URL). If `RELEASE_NOTIFICATION_API_KEY` is set, add: `-H "x-api-key: $RELEASE_NOTIFICATION_API_KEY"`.

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "PreSales Agent Flows",
    "version": "v0.2.0",
    "featureSummary": "PreSales agents are here: voice agents that work your pipeline for you. They contact your Sales Qualified Leads, run the discovery and nurture steps you define, and either book a time for your team to call or hand off the conversation when the lead is ready—so every SQL gets a consistent, personalized experience and your reps step in at the right moment.",
    "deliverables": [
      "New PreSales agent type for outbound engagement with SQLs already in your pipeline",
      "Configurable pre-sales workflows: discovery questions, nurture, and objection handling defined at agent creation",
      "Two outcomes: schedule a call for a sales rep or warm transfer to a human when the lead wants to talk",
      "Optional lead context so the agent knows who they are calling and can personalize the conversation",
      "Handoff and callback support so the agent collects the lead phone number and initiates the next step instead of ending the conversation"
    ],
    "followUps": [
      "Deploy to staging and create a PreSales agent with workflow steps and handoff numbers",
      "Test the full flow: agent runs workflow then schedules or transfers when the lead is ready"
    ]
  }'
```
