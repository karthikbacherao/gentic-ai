# Design: AS-W-2-6-C — Sales Handoff Completion (Twilio + Product Gaps)

**Version:** v0.future (candidate; pull into a concrete release when scheduled)  
**Feature ID:** AS-W-2-6-C (AS-WS-2-6-C)  
**Parent feature:** AS-W-2-6 / AS-WS-2-6 — Sales Handoff  
**Parent design:** [`rlse/v0.2.0/design-docs/feature-as-w-2-6-sales-handoff-design.md`](../../v0.2.0/design-docs/feature-as-w-2-6-sales-handoff-design.md)  
**Last updated:** 2026-07-24  
**Status:** <span style="color:green">**Dev complete (Phases 0–2)**</span> — Twilio default provider; Phase 3 (routing / CRM / frustration heuristic) still optional / not started

---

## Summary

AS-W-2-6 shipped an **Exotel-centric MVP**: website callback via Exotel Connect, phone warm transfer via post-VoiceBot `handoff-config`, session `handoffData`, and tools `request_sales_callback` / `transfer_to_agent` / `decline_handoff`.

This document defines the **completion plan** so handoff is a first-class, multi-provider product capability:

1. **Twilio parity** for website callback and phone warm transfer (with whisper). — **Done** (Twilio is default callback provider)
2. **Product packaging** — persist config via APIs/UI, inject qualification into prompts, collect `qualifyingResults`, align PreSales with post-call transfer, CLI/seed for demo agents. — **Done**
3. **Advanced items** (optional phase) — agent groups / sticky routing, CRM status, optional frustration heuristics. — **Not started**
4. **Docs honesty** — stop claiming groups / sticky / CRM / auto-sentiment until implemented. — **Pending marketing copy cleanup**

**Non-goals (this completion):** SIP trunks outside Twilio/Exotel; full contact-center ACD; replacing Exotel (Exotel remains supported); **in-browser voice-to-sales** (Twilio Voice JS softphone in the widget) — deferred; website path remains `request_sales_callback` for now.

---

## Current state (gap inventory)

| Capability | Status | Notes |
|------------|--------|-------|
| Website callback (Exotel) | Done | Kept via adapter |
| Website callback (Twilio) | Done | **Default** provider |
| Phone transfer tools + session outcome | Done | Shared tools |
| `GET /api/exotel/handoff-config` | Done | PreSales-aligned; exoML `plain_whisper` fixed |
| Twilio warm transfer + whisper TwiML | Done | Call Update → `handoff-twiml` / `whisper-twiml` |
| Whisper from `handoffSummary` | Done | Shared `buildWhisperText` |
| `actionsTaken` in summaries | Done | Unchanged |
| Persist `enableHandoff` / `handoffConfig` in create/update APIs | Done | Maps `agentUx.handoffEnabled` |
| Operator UI handoff + phone field | Done | AgentCreateWizard |
| Inject `qualificationConfig` into system prompt | Done | `[HANDOFF]` block |
| Write `qualifyingResults` into session | Done | Via `transfer_to_agent` args |
| PreSales vs post-call handoff-config | Done | `isHandoffEnabled` / mirror on save |
| CLI / seed (`enable-agent-handoff.ts`, `askable-sales`) | Done | `--create-if-missing` |
| Agent groups / round-robin / sticky | Not started | Phase 3 |
| Live CRM handoff status | Not started | Phase 3 |
| Frustration auto-escalation engine | Prompt-only | `[HANDOFF]` shipped; heuristic optional Phase 3 |
| In-browser voice to sales | Deferred | Future; keep `request_sales_callback` for website |

---

## Design principles

1. **Provider-agnostic decision layer.** Gemini tools and Redis `handoffData` stay identical. Only the *execution* path (callback originate / call redirect) is provider-specific.
2. **Same config model.** Continue `enableHandoff` + `handoffConfig` on `AskbAgent.configuration` (no Prisma migration for MVP completion). Extend nested fields as needed.
3. **Session outcome is source of truth.** `handoffData.outcome ∈ { handoff, no_handoff }` drives whether telephony dials a human.
4. **Whisper is best-effort context**, not a CRM substitute. Prefer short `handoffSummary` + key `qualifyingResults`.
5. **Prompt + tools first for escalation.** Explicit `[HANDOFF]` instructions beat marketing claims of “sentiment engines” until a real detector exists.

---

## Config model (extensions)

Existing:

```ts
enableHandoff?: boolean;
handoffConfig?: {
  qualificationConfig?: {
    guidelines?: string;
    questions?: string[];
    minAnswers?: number;
  };
  handoffPhoneNumbers?: string[]; // E.164; primary = [0] until routing ships
};
```

Add (backward compatible):

```ts
handoffConfig?: {
  // ...existing...
  /** Which telephony stack executes callback + warm transfer. Default: infer from call protocol / env. */
  telephonyProvider?: 'exotel' | 'twilio' | 'auto';
  /**
   * Optional routing (phase 2). When absent, always use handoffPhoneNumbers[0].
   */
  routing?: {
    strategy: 'first' | 'round_robin' | 'sticky_caller';
    groupId?: string;
  };
  /** Optional CRM webhook/status updates (phase 2). */
  crm?: {
    onHandoffStatusUrl?: string;
    includeSummary?: boolean;
  };
};
```

**Resolution rules for `telephonyProvider`:**

| Context | `auto` behavior |
|---------|-----------------|
| Website / widget callback | Prefer agent `handoffConfig.telephonyProvider` if set; else `HANDOFF_DEFAULT_PROVIDER` env (**default `twilio`**); if preferred creds missing, fall back to the other provider when configured |
| Inbound phone (Exotel VoiceBot) | Always Exotel execution path |
| Inbound phone (Twilio Media Stream) | Always Twilio execution path |

**E.164:** All stored numbers must be E.164 (`+918197991999`). Normalize on write via `formatPhoneToE164`.

**PreSales alignment:** If `preSalesConfig.outcomes` includes `transfer_to_agent` and `transferConfig.handoffPhoneNumbers` is set, treat as handoff-enabled for **both** session tools **and** post-call config APIs (Exotel + Twilio), even when top-level `enableHandoff` is false. Prefer writing both on save from UI for clarity.

---

## Provider abstraction

Introduce a small execution interface (no new package required; live under `apps/askable/src/lib/handoff/`):

```ts
export type HandoffExecuteCallbackInput = {
  customerPhoneE164: string;
  salesPhoneE164: string;
  sessionId: string;
  siteId: string;
  whisperText?: string;
};

export type HandoffExecuteWarmTransferInput = {
  callSid: string;       // Exotel CallSid or Twilio CallSid
  sessionId: string;
  siteId: string;
  salesPhoneE164: string;
  whisperText: string;
};

export interface HandoffTelephonyAdapter {
  initiateSalesCallback(input: HandoffExecuteCallbackInput): Promise<{ ok: boolean; providerRef?: string; error?: string }>;
  /**
   * Phone path: after AI decides handoff, redirect/bridge the live caller to the human.
   * Exotel: no-op here (Exotel flow polls handoff-config). Twilio: Call Update → TwiML Dial.
   */
  executeWarmTransfer?(input: HandoffExecuteWarmTransferInput): Promise<{ ok: boolean; error?: string }>;
}
```

- **Exotel adapter:** today’s `trigger-call` + flow-driven `handoff-config` (warm transfer remains Exotel-orchestrated).
- **Twilio adapter:** REST create/update calls + TwiML endpoints below.
- **Workflow** `initiate-sales-callback` selects adapter instead of hard-coding Exotel.

---

## A) Website / widget — Twilio callback (cold connect)

### Goal

Parity with Exotel Connect: visitor agrees → AI collects phone → `request_sales_callback` → system connects **sales number first** (with whisper), then bridges **visitor**.

### Flow

```
Visitor (widget) → Gemini tool request_sales_callback(phone)
  → website-handler / voice-proxy
  → runInitiateSalesCallbackWorkflow
  → HandoffTelephonyAdapter.initiateSalesCallback
  → Twilio REST: create Call to salesPhone
       Url = /api/twilio/sales-callback-twiml?sessionId=&siteId=&customer=
  → TwiML for sales leg:
       <Say> whisper </Say>
       <Dial callerId=TWILIO_FROM_NUMBER> customer </Dial>
  → actionsTaken → conversation summary
```

### APIs to add

| Route | Role |
|-------|------|
| `POST /api/twilio/trigger-callback` (optional thin wrapper) | Auth/ops; or call Twilio SDK directly from adapter |
| `GET|POST /api/twilio/sales-callback-twiml` | TwiML: whisper to sales, then `<Dial>` customer |
| Status callback (optional) | Log connect/fail; update session / CRM later |

### Env

- Existing: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
- Optional: `HANDOFF_DEFAULT_PROVIDER=twilio|exotel`

### Acceptance

- With `enableHandoff` + Twilio env + `telephonyProvider: 'twilio'` (or auto→twilio), widget callback rings the configured handoff number, plays whisper, then dials the visitor.
- Failure paths return tool error text without claiming “someone will call you” if originate failed.

---

## B) Phone (inbound Twilio) — warm transfer with whisper

### Today

`GET/POST /api/get-twilio-ws-url` returns:

```xml
<Response>
  <Connect>
    <Stream url="wss://.../voice-proxy?twilio=true&..." />
  </Connect>
</Response>
```

`twilio-handler` adapts Media Streams into the shared Exotel-style audio path. **No handoff tools wired; no Call Update on transfer.**

### Target flow

```
Caller → Twilio number → get-twilio-ws-url (Media Stream) → twilio-handler / Gemini
  → tools: transfer_to_agent | decline_handoff | request_sales_callback
  → on transfer_to_agent:
       1. updateSession handoffData { outcome: handoff, handoffSummary, qualifyingResults? }
       2. trigger call summary + actionsTaken
       3. Twilio adapter.executeWarmTransfer(CallSid):
            POST Calls/{CallSid} Url=/api/twilio/handoff-twiml?sessionId=&siteId=
       4. close AI stream / session cleanly
  → Twilio fetches handoff-twiml:
       if outcome === no_handoff → <Hangup/> or empty polite Say
       else → <Dial><Number url=whisper-twiml>+sales</Number></Dial>
  → whisper-twiml → <Say>New sales lead… summary…</Say> (played to callee only)
```

### Why Call Update (not “end stream and hope”)

Unlike Exotel’s post-VoiceBot applet step, Twilio Media Streams stay on the call until redirected. Updating the live Call SID with new TwiML is the standard way to leave `<Connect><Stream>` and enter `<Dial>`.

### APIs to add

| Route | Role |
|-------|------|
| `GET|POST /api/twilio/handoff-twiml` | Session-outcome TwiML Dial / Hangup (Twilio analog of Exotel `handoff-config`) |
| `GET|POST /api/twilio/whisper-twiml` | Callee-only `<Say>` whisper before bridge |
| Shared helper | `buildWhisperText(summary, qualifyingResults)` — extract from Exotel route to shared module |

### Handler changes

- **`twilio-handler.ts`:** When session has `enableHandoff` + numbers, register same tools as Exotel; on `transfer_to_agent` / `decline_handoff`, mirror Exotel session updates; on transfer, call Twilio warm-transfer adapter with `CallSid` from stream start event.
- **`gemini-connection.ts`:** Already registers tools from session flags — no provider fork needed if session is populated.
- **`get-vapi-url` / Twilio session create:** Already supports `telephony=twilio`; ensure `enableHandoff` / PreSales transferConfig are stored on session (same as Exotel).

### Acceptance

- Inbound Twilio call with handoff enabled: user asks for human → `transfer_to_agent` → AI leg ends → human phone rings with whisper → caller bridged.
- `decline_handoff` → no Dial; call ends cleanly.
- Same Redis `handoffData` shape as Exotel.

---

## C) Remaining product gaps (required for “complete”)

### C1. Persist config in create / update agent APIs

**Files:** `apps/askable/src/app/api/create-agent/route.ts`, `apps/askable/src/app/api/agents/[agentId]/route.ts`

- Accept and write top-level `enableHandoff` and `handoffConfig` (phones, qualification, `telephonyProvider`).
- When body includes `agentUx.handoffEnabled`, map → `enableHandoff`.
- Validate phones with `formatPhoneToE164`; reject empty array when `enableHandoff === true`.
- When PreSales `transferConfig.handoffPhoneNumbers` set, also set `enableHandoff: true` (or ensure handoff-config APIs accept PreSales — see C4).

### C2. Operator / create-agent UI

- Wire checkbox to real `enableHandoff`.
- Add fields: handoff phone numbers (multi), qualification guidelines, questions, minAnswers, telephony provider select.
- PreSales “Transfer to real agent” must collect phone numbers (today missing).
- Edit-agent parity with create.

### C3. Inject `[HANDOFF]` into system prompt

**Files:** `apps/askable/src/lib/utils/system-prompt.ts` (and builder used by voice-proxy / get-vapi-url)

When `enableHandoff` (or PreSales transfer) is true, append:

```
[HANDOFF]
Human handoff is enabled for this agent.
Guidelines: {qualificationConfig.guidelines}
Qualifying questions to ask when appropriate:
- ...
When to hand off:
- User explicitly asks for a human / agent / manager
- Clear frustration / agitation after you tried to help
- High-intent lead who wants to talk now (sales)
Website: collect E.164 phone then call request_sales_callback in the SAME turn.
Phone: call transfer_to_agent with a short summary in the SAME turn; do not claim transfer without the tool.
If resolved without a human: call decline_handoff before ending.
```

This makes “frustration + requested human” behavior reliable without a separate ML detector.

### C4. Collect `qualifyingResults`

- Tool or structured updates: e.g. extend `transfer_to_agent` args with optional `qualifyingResults: Record<string,string>`, **or** add `update_handoff_qualification` tool.
- On write: `updateSession({ handoffData: { qualifyingResults: merge(...) } })`.
- Whisper builders (Exotel + Twilio) already read this field — wiring write path unblocks whisper quality.

### C5. Align PreSales with post-call handoff-config

**Bug:** Session can enable tools via PreSales `transferConfig`, but `GET /api/exotel/handoff-config` requires `agentConfig.enableHandoff === true`.

**Fix (either):**

- Prefer: on create/update, when PreSales transfer phones exist, set `enableHandoff: true` and mirror numbers into `handoffConfig`; **or**
- In handoff-config (Exotel + Twilio TwiML): `isHandoffEnabled(agentConfig)` helper that ORs PreSales transferConfig.

Apply the same helper everywhere.

### C6. Fix Exotel exoML whisper gap

JSON Connect uses `start_call_playback`. exoML path should set `plain_whisper` (or equivalent) on `<Number>` as design originally specified.

### C7. CLI + demo agents

Add `apps/askable/scripts/enable-agent-handoff.ts`:

```bash
npx tsx scripts/enable-agent-handoff.ts \
  --agent askable-homepage \
  --phone +918197991999 \
  --provider auto \
  --frustration
```

- Upserts `enableHandoff` + `handoffConfig` (guidelines for frustration / explicit human request).
- Create/seed **`askable-sales`** (referenced by CMS CTAs `/agent/askable-sales` but missing in DB).
- Update `create-homepage-industry-agents.ts` to optionally set handoff off by default (explicit enable via CLI).

### C8. Ops runbooks

Document in feature notes / internal runbook:

1. **Exotel:** applet post-VoiceBot → `GET /api/exotel/handoff-config?siteId=&sessionId=` (or callSid).
2. **Twilio:** voice URL → `get-twilio-ws-url`; ensure Account can Update Calls; public HTTPS for handoff/whisper TwiML.
3. Env matrix for Exotel vs Twilio.
4. How to verify: tool call in logs → session Redis outcome → dial event.

---

## D) Optional phase (docs currently over-claim)

Ship only after C1–C8; then update marketing/docs.

### D1. Agent groups / round-robin / sticky

- Store `handoffPhoneNumbers[]` + `routing.strategy`.
- Sticky: Redis key `handoff:sticky:{tenantId}:{callerE164}` → last agent index, TTL 7d.
- Round-robin: Redis `INCR handoff:rr:{agentId}`.

### D2. Live CRM status

- On outcome handoff / callback success, POST to `handoffConfig.crm.onHandoffStatusUrl` with sessionId, summary, phones (redacted options).
- Reuse patterns from LeadsQual CRM if present.

### D3. Frustration heuristic (optional)

Not a full sentiment model. Optional lightweight signals:

- Repeated negative phrases / “human” / “manager” / “speak to someone” keyword hits in recent user turns.
- Escalation score in session; if above threshold **and** handoff enabled, prompt injection strengthens “you MUST call transfer tool now”.

Still ultimately tool-calling; no silent transfer without model/tool.

### D4. Twilio Conference alternative

If simple `<Dial><Number>` proves weak (hold music, multi-party), migrate warm transfer to Conference + announce URL. Keep as follow-up; start with Dial + whisper URL.

---

## Implementation order

### Phase 0 — Correctness (Exotel MVP hardening) — **Done**

### Phase 1 — Product packaging — **Done**

### Phase 2 — Twilio parity — **Done** (Twilio default for website callbacks)

### Phase 3 — Advanced (optional) — **Not started**

<details>
<summary>Original phased checklist (historical)</summary>

### Phase 0 — Correctness (Exotel MVP hardening)

1. Shared `isHandoffEnabled` + PreSales alignment (C5).
2. Fix exoML whisper (C6).
3. Extract `buildWhisperText` to shared module.
4. `[HANDOFF]` prompt injection (C3).
5. Persist API fields + map `agentUx.handoffEnabled` (C1).

### Phase 1 — Product packaging

6. UI phone + qualification fields (C2).
7. `qualifyingResults` write path (C4).
8. CLI + seed `askable-sales` (C7).
9. Ops runbook (C8).

### Phase 2 — Twilio parity

10. Handoff adapter interface; refactor Exotel callback into adapter.
11. Twilio sales-callback TwiML + workflow path (A).
12. Twilio handoff-twiml + whisper-twiml + Call Update from twilio-handler (B).
13. Integration tests: mock Twilio REST; session outcome → TwiML snapshots.
14. Staging soak: inbound Twilio number + website Twilio callback.

### Phase 3 — Advanced (optional)

15. Routing strategies (D1).
16. CRM webhook (D2).
17. Frustration heuristic (D3).
18. Update release notes / CMS claims to match reality.

### Later — In-browser voice to sales (deferred)

Not in current scope. Website remains phone callback via `request_sales_callback`. Revisit with Twilio Voice JS / TwiML App when ready.

</details>

---

## Testing plan

| Layer | Cases | Location |
|-------|--------|----------|
| Unit | enable helpers, whisper, `[HANDOFF]` prompt, persist-config, public URL skip localhost | `src/__tests__/unit/lib/handoff/` |
| Unit | Twilio adapter (mocked REST): callback Url, Call Update, missing creds | `src/__tests__/unit/lib/handoff/twilio-adapter.test.ts` |
| Unit | TwiML routes: sales-callback, handoff, whisper | `src/__tests__/unit/api/twilio-handoff-twiml.test.ts` |
| Unit | Exotel handoff-config JSON/exoML/no_handoff | `src/__tests__/unit/api/exotel-handoff-config.test.ts` |
| Unit | create-agent persists enableHandoff / agentUx / PreSales mirror | `src/__tests__/unit/api/create-agent-handoff.test.ts` |
| Integration | Agent + Redis session → handoff-config JSON/exoML/decline | `src/__tests__/integration/handoff/handoff.integration.test.ts` |
| Integration | create-agent persists handoff; getAgentConfigBySiteId reads it | `src/__tests__/integration/handoff/create-agent-handoff.integration.test.ts` |

```bash
# Unit
npx vitest run src/__tests__/unit/lib/handoff/ src/__tests__/unit/api/twilio-handoff-twiml.test.ts \
  src/__tests__/unit/api/exotel-handoff-config.test.ts src/__tests__/unit/api/create-agent-handoff.test.ts

# Integration (requires vitest.integration.config.mts + DB/Redis)
npm run test:integration -- src/__tests__/integration/handoff/
```

Artifacts: `apps/askable/test-results/<version>/feature-as-w-2-6-c/`.

---

## Acceptance criteria (feature complete)

Phases 0–2 acceptance (1–8) are **met** in code. Criterion 9 (marketing copy honesty) and Phase 3 remain open.

1. `enableHandoff` + `handoffConfig` persist via create/update APIs and operator UI (including phone numbers). — **Met**
2. `agentUx.handoffEnabled` maps to runtime `enableHandoff`. — **Met**
3. System prompt includes `[HANDOFF]` with guidelines when enabled; model is instructed to hand off on **explicit human request** and **clear frustration**. — **Met**
4. `qualifyingResults` can be stored on session and appear in whisper text. — **Met**
5. PreSales transferConfig alone can complete post-call Exotel/Twilio transfer (no silent failure). — **Met**
6. Exotel exoML whisper matches design. — **Met**
7. **Twilio:** website callback connects sales ↔ visitor with whisper; inbound Media Stream call can warm-transfer with whisper via Call Update + TwiML. — **Met**
8. CLI can enable handoff for `askable-homepage` and upsert `askable-sales` with a given E.164 number. — **Met**
9. Docs/marketing only claim groups / sticky / CRM / auto-sentiment if Phase 3 shipped; otherwise wording is corrected. — **Open**

---

## Risks and dependencies

| Risk | Mitigation |
|------|------------|
| Twilio Media Stream + Call Update race (stream closes before Update) | Update Call **before** closing WS; short delay; idempotent TwiML |
| Whisper too long / TTS cost | Cap whisper ~300 chars; prefer summary over full transcript |
| Dual-provider misconfig (Exotel flow + Twilio agent) | Resolve provider from live protocol for warm transfer; document clearly |
| India DND / caller ID for callbacks | Use verified `TWILIO_FROM_NUMBER` / Exotel caller ID; surface originate errors to user |
| Prompt-only escalation misses some frustrated users | Phase 3 heuristic; measure tool invocation rate in summaries |
| Docs already claimed “complete” | Treat this as **completion / honesty** release note |

---

## File / area map (planned)

| Area | Path |
|------|------|
| Adapters | `apps/askable/src/lib/handoff/` (new) |
| Shared whisper / enable helper | `apps/askable/src/lib/handoff/whisper.ts`, `enable.ts` |
| Exotel handoff-config | `apps/askable/src/app/api/exotel/handoff-config/route.ts` |
| Twilio TwiML | `apps/askable/src/app/api/twilio/handoff-twiml/`, `whisper-twiml/`, `sales-callback-twiml/` |
| Twilio handler | `apps/askable/src/lib/websocket/protocols/twilio-handler.ts` |
| Workflow | `apps/askable/src/lib/workflow/sales-handoff/` |
| Prompt | `apps/askable/src/lib/utils/system-prompt.ts` |
| APIs | `create-agent`, `agents/[agentId]` |
| UI | `AgentCreateWizard`, create-agent / edit-agent pages |
| CLI | `apps/askable/scripts/enable-agent-handoff.ts` |
| Parent design | `rlse/v0.2.0/design-docs/feature-as-w-2-6-sales-handoff-design.md` |

---

## References

- Parent design: AS-W-2-6 sales handoff (Exotel MVP)
- Twilio Voice: [Call resource Update](https://www.twilio.com/docs/voice/api/call-resource#update-a-call-resource), [TwiML `<Dial>`](https://www.twilio.com/docs/voice/twiml/dial), [Media Streams](https://www.twilio.com/docs/voice/media-streams), Number `url` attribute for callee whisper
- Existing Twilio entry: `apps/askable/src/app/api/get-twilio-ws-url/route.ts`, `twilio-handler.ts`, `POST /api/twilio/create-call`
- Existing Exotel entry: `POST /api/exotel/trigger-call`, `GET /api/exotel/handoff-config`
- Compliance prompt (escalation wording): `apps/askable/src/prompts/compliance/industry/shared/transparency.ts`

---

## Appendix — Example agent config after completion

```json
{
  "enableHandoff": true,
  "handoffConfig": {
    "telephonyProvider": "auto",
    "handoffPhoneNumbers": ["+918197991999"],
    "qualificationConfig": {
      "guidelines": "Hand off when the user asks for a human or shows clear frustration/agitation after you tried to help. On website use request_sales_callback with E.164; on phone use transfer_to_agent with a short summary in the same turn.",
      "questions": [
        "What do you need help with most right now?",
        "Is this urgent (need someone now)?"
      ],
      "minAnswers": 0
    }
  }
}
```

## Appendix — Example CLI (target)

```bash
cd apps/askable

# Development DB (default)
npx tsx scripts/enable-agent-handoff.ts \
  --agent askable-homepage \
  --phone +918197991999 \
  --provider auto \
  --frustration

# Production DB
npx tsx scripts/enable-agent-handoff.ts \
  --env production --confirm-prod \
  --agent askable-homepage \
  --phone +918197991999 \
  --provider twilio

npx tsx scripts/enable-agent-handoff.ts \
  --agent askable-sales \
  --phone +918197991999 \
  --provider auto \
  --frustration \
  --create-if-missing \
  --clone-from askable-homepage \
  --name "Askable Sales" \
  --type sales
```
