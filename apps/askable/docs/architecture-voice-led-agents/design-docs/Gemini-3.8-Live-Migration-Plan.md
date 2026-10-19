# Gemini 3.8 Live Migration Plan

## Document status

| Field | Value |
|-------|-------|
| **Status** | 🚧 **In progress** — Sprint 1 scaffolding landed (2026-10-19) |
| **Author** | Askable platform team |
| **Last updated** | 2026-10-19 |
| **Sprint 0** | ✅ Audit + profile decision (`flash-live-3_8`) |
| **Sprint 1** | 🚧 Additive `flash-live-3_8` modules + resolve-profile + unit tests |
| **Playbook source** | [Gemini-3.1-Flash-Live-Migration-Plan.md](./Gemini-3.1-Flash-Live-Migration-Plan.md) §2.3.3 (Flash Live upgrade playbook) |
| **Predecessor** | ✅ 2.5 → 3.1 complete (Sprints 1–6, 2026-06-20) |
| **Current production model** | `gemini-3.1-flash-live-preview` (`flash-live-3_1`) |
| **Target model** | `gemini-3.8-live` (`flash-live-3_8`) |
| **Rollback model (during migration)** | `gemini-3.1-flash-live-preview` |
| **N−2 cleanup candidate** | `gemini-2.5-flash-native-audio-preview-12-2025` (`flash-live-2_5`) — delete after 3.8 soak |
| **SDK** | `@google/genai` (^2.8.0) over WebSocket (Live API) |
| **Primary app** | `apps/askable` |

### Relationship to Gemini 4

**Out of scope for this plan.** Gemini 4 Argon (`gemini-4-argon`) is Google’s flagship **text / reasoning** model (GA 2026-10-13). It is **not** a Live API voice model. Askable Live voice / multimodal agents migrate to **`gemini-3.8-live`**. Batch / workflow-llm / chat paths may adopt `gemini-3.8-flash` or `gemini-4-argon` under a separate workstream.

---

## 1. Objective

Migrate Askable’s **`live-api-voice`** and **`live-api-multimodal`** stacks from the legacy preview model **`gemini-3.1-flash-live-preview`** to stable **`gemini-3.8-live`**, following the dual-profile playbook established in the 2.5 → 3.1 migration.

Goals:

- Preserve existing voice UX (latency, turn-taking, multilingual support, tool use).
- Keep client, server, telephony, and ephemeral-token model ids in sync via `ai.ts` env overrides.
- Adapt Live API protocol semantics required by Gemini 3.8 (omit `thinkingLevel`, async tool calling default, proactive-audio / affective-dialog cleanup).
- Ship with automated tests and a staged rollout before flipping the production default.
- Keep **at most two** concurrent voice profiles (current + previous); retire `flash-live-2_5` after soak.

Non-goals for this migration:

- Migrating batch / non-Live Gemini callers (`gemini-2.5-flash`, chat route, workflow-llm) — track as Appendix E follow-up.
- Adopting **`gemini-3.8-live-extended-thinking`** as the production default — optional Phase F only (§6.3).
- Integrating the Gentic Model Registry for runtime resolution — follow-up; this migration keeps **`ASKABLE_LIVE_API_VOICE_MODEL_ID`** / **`ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`**.
- Pointing Live sessions at **`gemini-4-argon`**.

---

## 2. Playbook application (from §2.3.3)

The 3.1 plan’s upgrade playbook applies verbatim:

| Step | Action | This migration |
|------|--------|----------------|
| 1 | Google publishes model id + [capabilities diff](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison) | ✅ `gemini-3.8-live`; 3.1 Flash Live marked **legacy** |
| 2 | Add profile id + mapping in `resolve-profile.ts` | `'flash-live-3_8'` |
| 3 | **Wire rules differ** → new profile directory | `live-api-voice/flash-live-3_8/` (+ multimodal twin) |
| 4 | N/A — not wire-compatible with 3.1 | Do **not** map 3.8 → `flash-live-3_1` |
| 5 | Freeze outgoing production profile | Freeze `flash-live-3_1` (hotfixes only) |
| 6 | Staging env → new model id; TC-E matrix on **both** profiles | Same pattern as Sprint 4 / staging-31 |
| 7 | Canary → flip default → soak → deprecate N−2 | Remove `flash-live-2_5` in cleanup sprint |

**Decision (locked for draft):** New Google comparison-table **row** → **new** `flash-live-3_8` directory. Do not retrofit 3.8 rules into `flash-live-3_1`.

### Profile lifecycle (this cycle)

```
                    ┌─────────────────┐
   staging / canary │  flash-live-3_8 │  ← new; active development
                    └────────┬────────┘
                             │ promote default (Sprint 6)
                    ┌────────▼────────┐
   production       │ flash-live-3_8  │  ← frozen after GA
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
   rollback (N−1)   │ flash-live-3_1  │  ← env flip target
                    └────────┬────────┘
                             │ after 2-week soak
                    ┌────────▼────────┐
   remove (N−2)     │ flash-live-2_5  │  ← delete in cleanup sprint
                    └─────────────────┘
```

**Supported concurrently:** `flash-live-3_1` + `flash-live-3_8` during migration. Third profile (`flash-live-2_5`) only until cleanup — not a permanent rollback tier after 3.8 GA.

---

## 3. Differences: Gemini 3.1 Flash Live vs Gemini 3.8 Live

Per [Live API model comparison](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison) and [Gemini 3.8 Live model docs](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-live). Askable qualifiers: **`live-api-voice`**, **`live-api-multimodal`**.

| Area | **Gemini 3.1 Flash Live Preview** (current prod) | **Gemini 3.8 Live** (target) | Askable impact |
|------|--------------------------------------------------|------------------------------|----------------|
| **Model ID** | `gemini-3.1-flash-live-preview` | `gemini-3.8-live` | Update `DEFAULT_*` in `ai.ts`, ephemeral tokens, WS setup, docs |
| **Status** | Legacy preview — Google recommends upgrade | Stable default for low-latency voice | Urgency: leave legacy preview |
| **Thinking** | `thinkingConfig.thinkingLevel` (`minimal` / `low` / `medium` / `high`) | Interleaved reasoning; **`thinkingLevel` / `thinkingConfig` not supported — omit from setup** | **Critical:** strip from all 3.8 setup builders (§4.2) |
| **Server events** | Multi-part events (already handled) | Same multi-part semantics | Reuse shared multi-part parsers |
| **Client content** | Supported with 3.1-era constraints (Askable uses `sendRealtimeInput` mid-session) | Full-session `sendClientContent` with explicit roles; `turn_complete=true` **unconditionally interrupts** | Document interrupt semantics; greeting stays `sendRealtimeInput` unless product chooses client-content seeding |
| **Async / non-blocking tools** | **Not supported** — sync only | **Default `NON_BLOCKING`**; optional `BLOCKING` for back-compat; scheduling `SILENT` / `WHEN_IDLE` / `INTERRUPTED` | **Critical:** tool UX + handlers (§6) — inverse of 2.5→3.1 |
| **Proactive audio** | Not supported on 3.1 | **Permanently enabled**; `proactive_audio: false` → **error** | Audit and remove any `false` / disable flags |
| **Affective dialogue** | Not supported on 3.1 | **Removed from API** | Audit and remove `enable_affective_dialog` if present |
| **Turn coverage default** | `TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO` | Same default; video frames counted toward context/cost | Multimodal: keep ≤1 fps throttle; do not spam frames |
| **Response modalities** | `AUDIO` only + `outputAudioTranscription` | Same — audio is the supported response modality | Unchanged product surface |
| **Audio I/O** | 16 kHz PCM in, 24 kHz PCM out | Same | Verify resampler + playback unchanged |
| **`setupComplete` gate** | Required before realtime input | Still required (carry forward from 3.1) | Reuse 3.1 greeting / gate patterns in new profile |
| **Upstream telephony audio** | camelCase `realtimeInput.audio` (TC-U-17) | Expect same; re-validate | Copy 3.1 telephony builders into 3.8; golden-test wire format |

### Optional sibling model (not default)

| Model | When to use | Extra protocol burden |
|-------|-------------|----------------------|
| **`gemini-3.8-live-extended-thinking`** | Higher background reasoning during live calls | `interactionStatus` (`IN_PROGRESS` / `IDLE`); `turnComplete` ≠ idle; **async tools only** (no `BLOCKING`); configurable `thinkingLevel` (`low`/`medium`/`high`, not `minimal`) |

Default Askable production target remains **`gemini-3.8-live`**. Extended Thinking is Phase F only.

---

## 4. Critical compatibility fixes

### 4.1 Update model identifiers

1. In `apps/askable/src/lib/config/ai.ts`:

   ```ts
   export const DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID = 'gemini-3.8-live';
   export const ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID =
     'gemini-3.1-flash-live-preview';
   export const TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID =
     DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID;

   export const DEFAULT_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID = 'gemini-3.8-live';
   ```

2. Keep env overrides (`ASKABLE_LIVE_API_VOICE_MODEL_ID`, `ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`, `NEXT_PUBLIC_*`) as the no-redeploy rollback path.
3. Ensure widget-session ephemeral token `liveConnectConstraints.model` matches client + voice-proxy session payload.
4. Update `TARGET_FLASH_LIVE_31_MODEL_SUFFIX` pattern: add `TARGET_FLASH_LIVE_38_MODEL_SUFFIX = 'gemini-3.8-live'` in `live-api-voice/constants.ts`.
5. Extend model-id drift regression tests: hardcoded `gemini-3.1-flash-live-preview` only allowed in `ai.ts` rollback constant, docs, and frozen `flash-live-3_1` comments after GA.

**Verification:** After Sprint 6, production default is 3.8; grep for 3.1 outside allow-list fails CI.

---

### 4.2 Omit `thinkingConfig` on 3.8 setup

**Problem:** Current 3.1 builders always send:

```ts
thinkingConfig: {
  thinkingLevel: 'MINIMAL',
  includeThoughts: false,
}
```

Locations today:

| Path | File |
|------|------|
| Voice proxy WS | `live-api-voice/flash-live-3_1/voice-proxy-setup.ts` |
| Telephony WS | `live-api-voice/flash-live-3_1/gemini-connection-setup.ts` |
| Multimodal WS | `live-api-multimodal/flash-live-3_1/ws-setup.ts` |
| SDK connect helper | `live-audio.ts` (`buildNativeAudioLiveConnectConfig` / equivalent) |

**Required for `flash-live-3_8`:** Setup **must not** include `thinkingConfig` / `thinkingLevel`. Sending it may cause connect / 1007 failures.

```ts
// flash-live-3_8 voice-proxy setup — conceptual
generationConfig: {
  responseModalities: ['AUDIO'],
  speechConfig: { /* voice */ },
  // intentionally no thinkingConfig
},
```

**Do not** edit frozen `flash-live-3_1` modules to remove thinking — 3.1 rollback still needs it.

---

### 4.3 Dual-path strategy (3.1 frozen + 3.8 additive)

Same architecture as §2.3.2 of the 3.1 plan:

| Layer | `flash-live-3_1` (prod until S6) | `flash-live-3_8` (staging → canary) |
|-------|----------------------------------|-------------------------------------|
| **Raw WS** | **Frozen** — no behavior change | **New** `flash-live-3_8/` — no thinkingConfig; tool behavior defaults; same `setupComplete` gate |
| **Entry points** | Thin router already exists | Extend `resolveLiveApiVoiceProtocolProfile` + handlers map |
| **SDK hook** | Frozen 3.1 connect path | Parallel 3.8 connect/config module; hook dispatches by profile |
| **Multimodal** | Frozen `live-api-multimodal/flash-live-3_1/` | New `live-api-multimodal/flash-live-3_8/` |
| **Shared utilities** | Multi-part parse, tool timeout, continuity helpers | Extend for async tool scheduling if needed |

**Suggested module layout:**

```
src/lib/gemini-live/
  live-api-voice/
    resolve-profile.ts              # → flash-live-2_5 | flash-live-3_1 | flash-live-3_8
    capabilities.ts                 # extend matrix for 3.8
    flash-live-2_5/                 # rollback / N−2 — delete after soak
    flash-live-3_1/                 # frozen production until S6; then rollback-only
    flash-live-3_8/                 # NEW
      voice-proxy-setup.ts          # no thinkingConfig
      voice-proxy-greeting.ts       # copy 3.1 gate + plain text greeting
      gemini-connection-setup.ts
      gemini-connection-greeting.ts
      gemini-connection-realtime-input.ts
      tool-declarations.ts          # NON_BLOCKING default + BLOCKING allow-list
    shared/
  live-api-multimodal/
    resolve-profile.ts
    flash-live-3_1/                 # frozen
    flash-live-3_8/                 # NEW (setup / greeting / attachments)
```

**Router change (conceptual):**

```ts
type LiveApiVoiceProtocolProfile =
  | 'flash-live-2_5'
  | 'flash-live-3_1'
  | 'flash-live-3_8';

function resolveLiveApiVoiceProtocolProfile(modelId: string): LiveApiVoiceProtocolProfile {
  const id = normalize(modelId);
  if (id === 'gemini-3.8-live' || id.includes('3.8') && id.includes('live')) {
    return 'flash-live-3_8';
  }
  if (isFlashLive31Model(id)) return 'flash-live-3_1';
  return 'flash-live-2_5'; // until N−2 cleanup
}
```

---

### 4.4 Proactive audio / affective dialogue audit

Confirm absence of (remove if found during Sprint 0 audit):

- `proactivity.proactiveAudio` / `proactive_audio: false`
- `enableAffectiveDialog` / `enable_affective_dialog` / `affectiveDialog`

3.8 **requires** proactive audio on; disabling it errors. Affective dialogue configs must be stripped.

---

### 4.5 Multimodal turn coverage / cost

3.8 (like 3.1) defaults turn coverage to include video frames when sent. Askable multimodal already throttles to ≤1 fps — re-validate:

- Camera / screen-share sessions do not exceed 1 fps toward Gemini.
- Audio-only `live-api-voice` sessions send **no** video blobs.
- Staging cost sample: compare token / session cost 3.1 vs 3.8 on multimodal demos.

---

### 4.6 Audio format verification checklist

| Check | Spec | Where validated |
|-------|------|-----------------|
| User input PCM | 16 kHz, 16-bit LE mono | hooks, widgets, telephony |
| Model output PCM | 24 kHz, 16-bit LE mono | playback path |
| End-of-utterance | `sendRealtimeInput({ audioStreamEnd: true })` | hooks + proxy |
| WS stays open through tool round-trip | No close on `toolCall` | integration + staging |
| `setupComplete` before first realtime input | 3.8 profile | unit + staging |

---

## 5. Detailed migration plan (phased)

### Phase A — Discovery & foundation (no model switch)

1. Sign off §3 capability matrix + profile decision (`flash-live-3_8`).
2. Audit all setup builders for `thinkingConfig`, proactive, affective flags.
3. Inventory tool declarations (`submit_user_email`, workflow / ecommerce tools, Exotel) and classify **BLOCKING vs NON_BLOCKING** needs (§6).
4. Add `TARGET_FLASH_LIVE_38_MODEL_SUFFIX` + resolve-profile stub (still defaults prod to 3.1).
5. Document rollback: env → `gemini-3.1-flash-live-preview`.
6. Clone staging runbook → [Gemini-3.8-Staging-Validation-Runbook.md](./Gemini-3.8-Staging-Validation-Runbook.md) (create with Sprint 4).

### Phase B — Additive `flash-live-3_8` modules (prod still 3.1)

1. Copy `flash-live-3_1/` → `flash-live-3_8/`; strip `thinkingConfig`.
2. Tool declaration helper: default `NON_BLOCKING`; allow-list critical tools as `BLOCKING`.
3. SDK connect config path for 3.8 (no thinking).
4. Multimodal twin modules.
5. Unit tests: setup snapshots (3.1 still has thinking; 3.8 must not); router resolves 3.8 model id.
6. Golden: frozen 3.1 setup **byte-equivalent** to pre-change.

### Phase C — Server / telephony / session alignment

1. Voice-proxy + gemini-connection routers dispatch 3.8.
2. Widget-session + playground + voice-proxy Redis payload model field.
3. Exotel path: setup / greeting / upstream audio for 3.8 (expect reuse of 3.1 camelCase audio).
4. Ephemeral token constraints bind `models/gemini-3.8-live` when env set.

### Phase D — Staging validation

1. Staging env: `ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live` (+ multimodal twin).
2. Run TC-E matrix (§7); compare vs 3.1 baseline latency / tool success.
3. Fix 1007 / tool races in **3.8 modules only**.

### Phase E — Production canary + GA

1. Canary 1–3 siteIds via env / per-tenant override.
2. Flip `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` (+ multimodal default) to `gemini-3.8-live`.
3. Set `ROLLBACK_*` → `gemini-3.1-flash-live-preview`.
4. Soak 2 weeks; then cleanup sprint removes `flash-live-2_5`.

### Phase F — Optional Extended Thinking (separate)

Only if product needs background reasoning with spoken fillers during long tools. New profile or capability flag; do not block 3.8 GA.

---

## 6. Tool calling: sync (3.1) → async default (3.8)

### 6.1 What changed

In **3.1**, function calling is **strictly synchronous** — model pauses until `toolResponse`.

In **3.8 Live**, **`NON_BLOCKING` is the default**:

1. Model may emit `toolCall` and **continue speaking** (or schedule follow-up) while the client runs the tool.
2. Client must still send `toolResponse`.
3. Function scheduling (`SILENT`, `WHEN_IDLE`, `INTERRUPTED`) is supported.
4. For sequential UX (confirm-after-write), set `behavior: BLOCKING` on that declaration.

This is the **inverse** of the 2.5 → 3.1 migration (which removed async). Re-read Askable’s 3.1 tool hardening (hold phrases, in-flight guards) — much of it still applies, but **assumptions that the model is silent during tools may break**.

### 6.2 Askable policy (proposed)

| Tool class | Behavior | Examples |
|------------|----------|----------|
| **Must confirm before speaking outcome** | `BLOCKING` | `submit_user_email`, CRM writes, payment / order mutations, agent transfer |
| **Safe background fetch** | `NON_BLOCKING` + `WHEN_IDLE` (or default) | Knowledge lookup, catalog read, schedule availability preview |
| **Extended Thinking sessions** | `NON_BLOCKING` only | Phase F — no `BLOCKING` |

### 6.3 Implementation notes

- Centralize declaration wrapping in `flash-live-3_8/tool-declarations.ts` so voice-proxy, SDK hook, and multimodal share one policy.
- Keep tool in-flight timeout / guard from 3.1; extend for overlapping async calls (queue or correlate by `functionCall.id`).
- Prompt copy: hold phrases (“Kindly hold on…”) remain useful for `BLOCKING` tools; for `NON_BLOCKING`, prefer natural fillers and avoid promising completion until `toolResponse` is applied.
- Unit tests: assert critical tools serialize `behavior: 'BLOCKING'` in 3.8 setup; regression that 3.1 profile still omits / sync-only.

### 6.4 Extended Thinking caveat

If Phase F adopts `gemini-3.8-live-extended-thinking`:

- Do **not** treat `turnComplete: true` as session idle.
- Drive UI / barge-in / “ready for next utterance” off `interactionStatus === 'IDLE'`.
- Only `NON_BLOCKING` tools.

---

## 7. Test plan

### 7.1 Unit (Vitest)

| ID | Assertion |
|----|-----------|
| TC-U-38-01 | `resolveLiveApiVoiceProtocolProfile('gemini-3.8-live')` → `flash-live-3_8` |
| TC-U-38-02 | 3.8 voice-proxy / gemini-connection / multimodal setup JSON **has no** `thinkingConfig` |
| TC-U-38-03 | Frozen 3.1 setup snapshot **unchanged** (still has `thinkingLevel: MINIMAL`) |
| TC-U-38-04 | Critical tools declare `behavior: BLOCKING` on 3.8; read-only tools `NON_BLOCKING` |
| TC-U-38-05 | `setupComplete` gate still blocks realtime input until greeting on 3.8 |
| TC-U-38-06 | Multi-part server events still play all audio parts (shared helper) |
| TC-U-38-07 | Model-id drift: no hardcoded 3.8/3.1 outside allow-list after GA |
| TC-U-38-08 | Env override `ASKABLE_LIVE_API_VOICE_MODEL_ID` selects 3.8 without code default flip |

### 7.2 Integration

| ID | Assertion |
|----|-----------|
| TC-I-38-01 | Widget-session ephemeral token model = `models/gemini-3.8-live` when env set |
| TC-I-38-02 | Voice-proxy Redis session stores 3.8 model resource |
| TC-I-38-03 | Profile router: 3.1 vs 3.8 open/message handlers |
| TC-I-38-04 | Multimodal attachment + video throttle on 3.8 |
| TC-I-38-05 | Tool round-trip: BLOCKING tool completes before model outcome speech |

### 7.3 Staging / E2E (reuse 3.1 matrix)

Clone [Gemini-3.1-Staging-Validation-Runbook.md](./Gemini-3.1-Staging-Validation-Runbook.md) → 3.8:

| ID | Scenario |
|----|----------|
| TC-E-01 | Homepage / demo agent connects and greets ≤15s |
| TC-E-02 | Widget mic barge-in / interrupt |
| TC-E-03 | Multilingual sample (en-US, en-IN, hi) |
| TC-E-04 | Exotel / Twilio telephony round-trip |
| TC-E-05 | `askable-ws-multi` text + voice modes |
| TC-E-06 | Workflow / ecommerce tools (BLOCKING + NON_BLOCKING mix) |
| TC-E-07 | Session idle / resume policy |
| TC-E-08 | Live video multimodal (if enabled on staging) |
| TC-E-09 | **New:** Async tool — model speaks while NON_BLOCKING tool runs; no double-confirm |
| TC-E-10 | **New:** ROLLBACK env flip 3.8 → 3.1 mid-staging without redeploy |

Artifacts: `playwright.staging-38.config.ts`, `e2e/regression/staging/gemini-38-staging-validation.spec.ts`, `docs/env-staging-38.example`.

---

## 8. Sprint plan

### Sprint 0 — Discovery & sign-off

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S0-1 | This plan reviewed (§3 matrix, tool policy §6.2) | Written sign-off |
| S0-2 | Audit: thinkingConfig / proactive / affective / tool sites | Inventory checklist in PR |
| S0-3 | Decide Extended Thinking: **defer** vs Phase F | Locked in status table |
| S0-4 | Confirm N−2 cleanup of `flash-live-2_5` after soak | Cleanup ticket filed |

**Release:** Docs only; production remains 3.1.

---

### Sprint 1 — Profile scaffolding + unit tests

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S1-1 | `flash-live-3_8` voice modules (setup without thinking) | TC-U-38-02, U-38-05 |
| S1-2 | `resolve-profile` + types + capabilities matrix | TC-U-38-01, U-38-03 |
| S1-3 | Tool declaration policy helper | TC-U-38-04 |
| S1-4 | Multimodal `flash-live-3_8` setup twin | Unit green |
| S1-5 | SDK connect config dispatch for 3.8 | Snapshot test |

**Release:** Code on main; prod default still 3.1; 3.8 only via env in local/dev.

---

### Sprint 2 — Server / telephony / session wiring

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S2-1 | Router dispatch in `voice-proxy.js` + `gemini-connection.ts` | TC-I-38-03 |
| S2-2 | Widget-session + playground + voice-proxy model consistency | TC-I-38-01, I-38-02 |
| S2-3 | Exotel 3.8 path smoke (local/staging) | No immediate 1007 |
| S2-4 | Async tool handler correlation by call id | TC-I-38-05 |

**Release:** Staging-ready binary; prod still 3.1.

---

### Sprint 3 — Staging validation on Gemini 3.8

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S3-1 | Staging env + runbook + Playwright config | TC-E-01..E-10 |
| S3-2 | Triage failures → 3.8-only fixes | No open SEV for connect/tools |
| S3-3 | Perf baseline vs 3.1 (TTFB, tool p95) | Documented |
| S3-4 | Multimodal cost sample | Within budget or throttle tuned |

**Release:** Staging on 3.8; production remains 3.1.

**Artifacts:** [Gemini-3.8-Staging-Validation-Runbook.md](./Gemini-3.8-Staging-Validation-Runbook.md), [Gemini-3.8-Rollback-Runbook.md](./Gemini-3.8-Rollback-Runbook.md)

---

### Sprint 4 — Production canary + GA

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S4-1 | Canary 1–3 production siteIds on 3.8 | 72h no SEV-2+ |
| S4-2 | Flip `DEFAULT_*` to `gemini-3.8-live` | Production default migrated |
| S4-3 | `ROLLBACK_*` = `gemini-3.1-flash-live-preview` | Env rollback verified |
| S4-4 | Update widget README + internal runbooks | Docs match production |
| S4-5 | Monitor: WS 1007, tool failures, session length | Within thresholds |

**Release:** GA on **3.8**. 3.1 via env rollback only.

---

### Sprint 5 — Soak cleanup

| Item | Deliverable | Exit criteria |
|------|-------------|---------------|
| S5-1 | 2-week soak complete | No rollback required |
| S5-2 | Delete `flash-live-2_5/` + update resolve-profile | CI green; only 3.1 + 3.8 remain |
| S5-3 | Freeze `flash-live-3_8`; mark `flash-live-3_1` rollback-only | Playbook §2.3.3 closed for this cycle |
| S5-4 | Optional: demo Live (`gemini-2.0-flash-live-001`) → 3.8 | Separate ticket if bundled |

---

### Sprint overview table

| Sprint | Focus | Model in prod | Status |
|--------|-------|---------------|--------|
| **0** | Discovery / sign-off | 3.1 | ✅ Complete |
| **1** | Additive `flash-live-3_8` + tests | 3.1 | 🚧 In progress |
| **2** | Server / telephony / sessions | 3.1 | 🚧 Partially done (routers wired) |
| **3** | Staging 3.8 validation | 3.1 (staging 3.8) | Pending |
| **4** | Canary + GA | **3.8** | Pending |
| **5** | Soak + remove `flash-live-2_5` | **3.8** | Pending |

**Estimated duration:** 6–8 weeks calendar (5 sprints + discovery), compressible if Sprint 1–2 overlap and QA reuses the 3.1 staging matrix.

---

## 9. Rollback procedure

1. Set env (no redeploy if runtime env works):

   ```bash
   ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.1-flash-live-preview
   NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.1-flash-live-preview
   ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.1-flash-live-preview
   ```

   Or use `ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID` constant value.

2. If code relied on 3.8-only APIs without profile dispatch, redeploy previous release artifact.
3. Invalidate active ephemeral tokens (short TTL — wait ≤5 min).
4. Confirm widget-session / voice-proxy logs show `models/gemini-3.1-flash-live-preview`.
5. See [Gemini-3.8-Rollback-Runbook.md](./Gemini-3.8-Rollback-Runbook.md) (create in Sprint 3).

Protocol support for **both** profiles via router is required before GA — rollback must be env-flip only.

---

## 10. References

- [Gemini 3.8 Live — model docs](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-live)
- [Live API capabilities guide — model comparison](https://ai.google.dev/gemini-api/docs/live-api/capabilities#model-comparison)
- [Thinking in the Live API](https://ai.google.dev/gemini-api/docs/live-api/thinking)
- [Gemini Live API migration notes (google-gemini/gemini-skills)](https://github.com/google-gemini/gemini-skills/blob/main/skills/gemini-live-api-dev/references/migration.md)
- Internal: [Gemini-3.1-Flash-Live-Migration-Plan.md](./Gemini-3.1-Flash-Live-Migration-Plan.md) (§2.3.3 playbook)
- Internal: [Gemini-3.1-Staging-Validation-Runbook.md](./Gemini-3.1-Staging-Validation-Runbook.md)
- Internal: [Gemini-3.1-Rollback-Runbook.md](./Gemini-3.1-Rollback-Runbook.md)
- Internal: `apps/askable/src/lib/config/ai.ts`
- Internal: `apps/askable/src/lib/gemini-live/live-api-voice/`

---

## Appendix A — File change checklist

| File / area | Change |
|-------------|--------|
| `src/lib/config/ai.ts` | Default → 3.8; rollback → 3.1; multimodal default → 3.8 |
| `src/lib/gemini-live/live-api-voice/types.ts` | Add `'flash-live-3_8'` |
| `src/lib/gemini-live/live-api-voice/constants.ts` | `TARGET_FLASH_LIVE_38_MODEL_SUFFIX` |
| `src/lib/gemini-live/live-api-voice/resolve-profile.ts` | Map 3.8 model ids |
| `src/lib/gemini-live/live-api-voice/flash-live-3_8/*` | **New** WS setup/greeting/realtime/tools |
| `src/lib/gemini-live/live-api-voice/flash-live-3_1/*` | **Freeze** (hotfixes only) |
| `src/lib/gemini-live/live-api-multimodal/flash-live-3_8/*` | **New** multimodal twin |
| `src/lib/gemini-live/live-audio.ts` | Profile-aware connect config (no thinking on 3.8) |
| `src/lib/hooks/useGeminiLiveNative.ts` | Dispatch 3.8 connect / tool behavior |
| `src/lib/websocket/voice-proxy.js` | Router includes 3.8 handlers |
| `src/lib/websocket/protocols/gemini-connection.ts` | Router includes 3.8 handlers |
| `src/app/api/askable/widget-session/route.ts` | Token model consistency |
| `src/app/api/playground/ws-session/route.ts` | Model field |
| `src/__tests__/unit/config/ai-config.test.ts` | Default / rollback expectations |
| `src/__tests__/regression/model-id-drift.regression.test.ts` | Allow-list updates |
| `src/__tests__/unit/gemini-live/*` | TC-U-38-* |
| Widget / staging docs | Model strings + runbooks |
| `flash-live-2_5/` | Delete in Sprint 5 cleanup |

---

## Appendix B — Environment variables

| Variable | Purpose | Example |
|----------|---------|---------|
| **`ASKABLE_LIVE_API_VOICE_MODEL_ID`** | Override voice Live model | Staging: `gemini-3.8-live`; rollback: `gemini-3.1-flash-live-preview` |
| `NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID` | Client/widget bundle override | Same |
| **`ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID`** | Multimodal Live model | Same as voice unless split |
| `NEXT_PUBLIC_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID` | Widget labels | Same |
| `ASKABLE_NATIVE_AUDIO_MODEL_ID` | Legacy alias (if still present) | Prefer new vars |
| `ASKABLE_DEMO_MODEL_ID` | `live-api-demo` only | Out of scope unless Sprint 5.4 |
| `GOOGLE_GENERATIVE_AI_API_KEY` | API key / fallback auth | (existing) |
| `GCP_PROJECT_ID` | Ephemeral token creation | (existing) |

**Read order in `ai.ts`:** env overrides → `DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID`. After Sprint 4: default **3.8**; rollback constant **3.1**.

---

## Appendix C — Capability matrix (extend `capabilities.ts`)

```ts
// Conceptual — Sprint 1 deliverable
type LiveApiVoiceCapabilities = {
  requiresSetupCompleteBeforeRealtimeInput: boolean;
  multiPartServerEvents: boolean;
  thinkingConfig: 'thinkingBudget' | 'thinkingLevel' | 'omit';
  toolCalling: 'sync-only' | 'async-default-with-blocking-opt-in';
  proactiveAudio: 'unsupported' | 'always-on';
  affectiveDialog: 'unsupported' | 'removed';
  defaultTurnCoverage: 'activity-only' | 'audio-activity-and-video';
  interactionStatusRequired: boolean; // true only for extended-thinking
};

const CAPABILITIES = {
  'flash-live-2_5': { /* frozen */ },
  'flash-live-3_1': {
    requiresSetupCompleteBeforeRealtimeInput: true,
    multiPartServerEvents: true,
    thinkingConfig: 'thinkingLevel',
    toolCalling: 'sync-only',
    proactiveAudio: 'unsupported',
    affectiveDialog: 'unsupported',
    defaultTurnCoverage: 'audio-activity-and-video',
    interactionStatusRequired: false,
  },
  'flash-live-3_8': {
    requiresSetupCompleteBeforeRealtimeInput: true,
    multiPartServerEvents: true,
    thinkingConfig: 'omit',
    toolCalling: 'async-default-with-blocking-opt-in',
    proactiveAudio: 'always-on',
    affectiveDialog: 'removed',
    defaultTurnCoverage: 'audio-activity-and-video',
    interactionStatusRequired: false,
  },
} as const;
```

---

## Appendix D — Flash Live upgrade checklist (this cycle)

### Discovery

- [x] Read Google model comparison vs current production profile (`flash-live-3_1`)
- [x] Decide: **new `flash-live-3_8` directory** (wire rules differ)
- [ ] Sprint 0 sign-off on tool BLOCKING allow-list

### Implementation

- [ ] Add model id → profile mapping in `resolve-profile.ts`
- [ ] Implement `flash-live-3_8` (WS + SDK + multimodal)
- [ ] Extend `capabilities.ts` + unit tests
- [ ] **Do not edit** frozen `flash-live-3_1` except hotfixes

### Validation

- [ ] Golden tests: frozen 3.1 profile unchanged
- [ ] Staging TC-E matrix on `gemini-3.8-live`
- [ ] Canary 1–3 siteIds → 72h monitoring
- [ ] Flip default → 2-week soak

### Cleanup (after soak)

- [ ] Freeze `flash-live-3_8`
- [ ] Mark `flash-live-3_1` as rollback-only
- [ ] Delete `flash-live-2_5` profile code
- [ ] Update runbooks + this plan status table → ✅ Complete

---

## Appendix E — Out-of-scope follow-ups

| Item | Suggested target | Notes |
|------|------------------|-------|
| Demo Live (`ASKABLE_DEMO_MODEL_ID` / `gemini-2.0-flash-live-001`) | `gemini-3.8-live` | Google 2.0 Flash line shut down |
| Workflow-llm / agent-mem batch | `gemini-3.8-flash` | Env `GEMINI_MODEL` |
| Heavy compile / agentic text | `gemini-4-argon` | Cost-gated; not Live |
| Chat route hardcoded pro preview | Registry or 3.8 Flash | Separate PR |
| Model Registry resolution for Live | Post-GA | Replace hardcoded resolve-profile map |

---

## Appendix F — Naming quick reference

| Term | Use in Askable |
|------|----------------|
| **Live API** | Umbrella transport |
| **`live-api-voice`** | Voice-first agents (widgets, proxy, Exotel) |
| **`live-api-multimodal`** | Text-primary / video Live sessions |
| **`flash-live-3_1`** | Current production protocol profile (→ rollback after GA) |
| **`flash-live-3_8`** | Target protocol profile |
| **`gemini-3.8-live`** | Production model id string |
| **`gemini-3.8-live-extended-thinking`** | Optional Phase F only |
| **`gemini-4-argon`** | Non-Live reasoning — not this migration |
