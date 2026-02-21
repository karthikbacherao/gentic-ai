# Feature Notification: AS-WS-2-12 – Conversation Summary Emails to Configured Admins

**Feature ID:** AS-WS-2-12 (FEAT-0.2-RLSE-001)  
**Version:** v0.2.0  
**Status:** ✅ Completed  
**Date:** 2026-02-21

---

## Subject

[Feature complete] AS-WS-2-12 – Conversation summary emails to configured admins – v0.2.0

---

## Feature Summary (customer-friendly)

You can now control who receives conversation summary emails per agent. Each agent can have its own list of admin email addresses for summaries. When you set these, summaries are sent to your chosen recipients and a copy is also sent to the Askable team for quality and support. If you don’t set agent-level recipients, behavior is unchanged: summaries go to your global admin email list.

---

## What Was Implemented

- **Agent-level configuration:** Optional `summaryEmailRecipients` (comma-separated) on each agent. When set, conversation summary emails (website and phone/call) are sent **to** those addresses.
- **BCC for quality:** When agent-level recipients are configured, summaries are also **BCC’d** to Askable admins (from environment) for debugging and quality checks.
- **Fallback:** When an agent has no summary recipients configured, emails are sent only to the global admin list (existing env vars: `ADMIN_EMAILS`, `CALL_SUMMARY_EMAIL`, `WEBSITE_CONVERSATION_EMAIL`).

---

## Deliverables

- Agent config: `summaryEmailRecipients` in `AgentConfig` and in DB `configuration` JSON (no migration).
- Lib: `getAskableAdminEmails()`, `getSummaryEmailOptions(agentId)`, and BCC via `ASKABLE_SUMMARY_BCC_EMAILS` or admin env in `apps/askable/src/lib/summary-email-options.ts`. Env fallback path also sets BCC when env is present.
- Conversation summary and email: optional `emailBcc` in summary flow; `sendEmail` and `sendCallSummaryEmail` support BCC.
- Integration: summarize API route, website-handler, and call-summary flow resolve recipients via `getSummaryEmailOptions(agentId)` and pass to/BCC.
- Design doc: `rlse/v0.2.0/design-docs/as-ws-2-12-summary-email-admins-design.md`.
- Unit tests: `src/__tests__/unit/lib/summary-email-options.test.ts` (14 tests for getAskableAdminEmails and getSummaryEmailOptions).

---

## Where the code lives

- `apps/askable/src/lib/db/agentConfig.ts` – `summaryEmailRecipients` on AgentConfig and extraction.
- `apps/askable/src/lib/summary-email-options.ts` – new (getAskableAdminEmails, getSummaryEmailOptions).
- `apps/askable/src/lib/conversation-summary.ts` – emailBcc option and BCC passed to sendEmail/sendCallSummaryEmail.
- `apps/askable/src/lib/email.ts` – sendCallSummaryEmail optional bcc.
- `apps/askable/src/app/api/conversations/summarize/route.ts` – resolve options and pass to/bcc.
- `apps/askable/src/lib/websocket/protocols/website-handler.ts` – triggerSummaryGeneration uses getSummaryEmailOptions.
- `apps/askable/src/lib/call-summary.ts` – getSummaryEmailOptions(agentId) and pass to/bcc to sendCallSummaryEmail.

---

## Release / version

Part of **v0.2.0**. Release doc: `rlse/v0.2.0/rlse-doc.md`.

---

## Follow-ups

- Configure `summaryEmailRecipients` per agent in dashboard or config when that UI is available.
- Set `ASKABLE_SUMMARY_BCC_EMAILS` or `ADMIN_EMAILS` in the Next.js app env so BCC is populated when the summarize API runs (e.g. from voice-proxy). Optional: remove or make BCC configurable (e.g. env flag) if some deployments prefer no BCC.

---

## Trigger (curl)

Run from repo root or apps/askable. Ensure Next app is running and `RELEASE_NOTIFICATION_API_KEY` is set if required. See `.cursor/commands/rlse-mgmt/send-notification-email.md`.

```bash
curl -X POST "http://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "AS-WS-2-12 Conversation summary emails to configured admins",
    "version": "v0.2.0",
    "featureSummary": "Agent-level summary email recipients and BCC to Askable admins for quality. Env fallback also sets BCC when configured.",
    "deliverables": ["Agent config summaryEmailRecipients", "summary-email-options lib", "BCC in conversation-summary and email", "Summarize API and website-handler and call-summary integration", "Design doc and unit tests"],
    "codePaths": ["apps/askable/src/lib/summary-email-options.ts", "apps/askable/src/lib/db/agentConfig.ts", "apps/askable/src/app/api/conversations/summarize/route.ts"],
    "followUps": ["Set ASKABLE_SUMMARY_BCC_EMAILS or ADMIN_EMAILS in Next app for BCC", "Configure summaryEmailRecipients per agent when UI available"]
  }'
```
