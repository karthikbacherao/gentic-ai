# Design: AS-WS-2-12 — Conversation Summary Emails to Configured Admins

**Version:** v0.2.0  
**Last updated:** 2026-02-21

---

## Summary

Conversation summary emails (website and phone/call) use **agent-level** config when present: each agent can set `summaryEmailRecipients` (comma-separated). When set, emails are sent **to** those addresses and **BCC** to Askable admins (from env) for debugging/quality. When not set, **to** = env-based admins and **BCC** is still set when env is present so Askable gets a copy. No new DB table; config lives in existing agent `configuration` JSON. Optional env `ASKABLE_SUMMARY_BCC_EMAILS` dedicates BCC addresses when set.

---

## Considerations

- **Alternatives:** (1) Env-only; (2) Per-tenant table for admin emails; (3) Agent-level only with no BCC. Chosen: agent-level field + BCC to Askable admins; BCC also set in env fallback when env is present.
- **Constraints:** Agent config is JSON in `AskbAgent.configuration`; `getAgentConfigBySiteId` already used by summarize route and Exotel. Must not break when env or agent config is missing.
- **Risks:** BCC may be undesired in some deployments; leave `ASKABLE_SUMMARY_BCC_EMAILS` and admin env unset to avoid BCC.

---

## Design choice and rationale

- **Agent config:** `summaryEmailRecipients?: string` (comma-separated) on `AgentConfig` and in DB `configuration` JSON; no migration.
- **Recipient resolution:** `getSummaryEmailOptions(agentId?)` returns `{ to: string; bcc?: string } | null`. BCC source: `ASKABLE_SUMMARY_BCC_EMAILS` (preferred) or `ADMIN_EMAILS` / `CALL_SUMMARY_EMAIL` / `WEBSITE_CONVERSATION_EMAIL`. If agent has `summaryEmailRecipients`: `to` = that list, `bcc` = BCC env when set. If no agent recipients: `to` = admin env, `bcc` = BCC env when set (so Askable still gets a copy for quality/debug). Null when no `to` address.
- **Email sending:** `generateAndStoreConversationSummary` accepts optional `emailBcc`. Website path uses `sendEmail({ to, bcc, ... })`; call summary path uses `sendCallSummaryEmail(..., bcc)`.
- **Integration points:** Summarize API, website-handler, and call-summary use `getSummaryEmailOptions(agentId)` and pass `to` and `emailBcc` into summary/email flow.
