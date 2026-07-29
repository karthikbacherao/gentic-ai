# Feature AS-W-2-6-C: Sales Handoff Completion (Twilio + Product Gaps)

**Version:** v0.future (backlog candidate)  
**Status:** <span style="color:green">**Dev complete (Phases 0–2)**</span> — Twilio default; Phase 3 optional (routing / CRM / frustration heuristic) not started  
**Last updated:** 2026-07-24  
**Design doc:** [design-docs/feature-as-w-2-6-handoff-completion-twilio-design.md](./design-docs/feature-as-w-2-6-handoff-completion-twilio-design.md)  
**Parent:** [AS-W-2-6 Sales Handoff](../v0.2.0/feature-as-w-2-6-sales-handoff.md)

## Summary

Completes AS-W-2-6 beyond the Exotel MVP: Twilio website callback and phone warm transfer (with whisper), admin/API/UI persistence for `enableHandoff` + phone numbers, `[HANDOFF]` prompt injection (frustration + explicit human request), `qualifyingResults` collection, PreSales alignment with post-call transfer APIs, CLI/seed for `askable-homepage` / `askable-sales`. Optional Phase 3 (routing/CRM/heuristics) remains open.

## Implementation status

| Phase | Scope | Status |
|-------|--------|--------|
| 0 | Exotel hardening, PreSales align, exoML whisper, `[HANDOFF]` prompt, API persist | Done |
| 1 | UI phone field, qualifyingResults, CLI | Done |
| 2 | Twilio callback + warm transfer (default provider) | Done |
| 3 | Groups/sticky, CRM, frustration heuristic, marketing copy honesty | Not started |
| — | In-browser voice to sales (Twilio Voice JS) | Deferred |

## Acceptance criteria (high level)

1. Handoff config persists via create/update APIs and UI; `agentUx.handoffEnabled` maps to runtime. — **Met**
2. Prompt includes `[HANDOFF]` when enabled; tools fire on human request / clear frustration. — **Met** (prompt + tools)
3. Twilio callback + inbound warm transfer parity with Exotel session model. — **Met**
4. PreSales transferConfig can complete post-call transfer; exoML whisper fixed. — **Met**
5. CLI enables handoff with E.164 phone; `askable-sales` can be created if missing. — **Met**

## Environment

- Exotel (existing): `EXOTEL_*`
- Twilio: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
- Optional: `HANDOFF_DEFAULT_PROVIDER=twilio|exotel` (default **twilio**)

## Enable agents

```bash
cd apps/askable

# Development DB (default)
npx tsx scripts/enable-agent-handoff.ts --agent askable-homepage --phone +918197991999 --provider twilio

# Production DB
npx tsx scripts/enable-agent-handoff.ts --env production --confirm-prod \
  --agent askable-homepage --phone +918197991999 --provider twilio

npx tsx scripts/enable-agent-handoff.ts --agent askable-sales --phone +918197991999 --provider twilio \
  --create-if-missing --clone-from askable-homepage --name "Askable Sales" --type sales
```
