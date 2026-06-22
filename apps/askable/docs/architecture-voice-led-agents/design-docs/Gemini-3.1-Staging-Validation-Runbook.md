# Gemini 3.1 — Staging Validation Runbook (Sprint 4) ✅ Complete

Ops and QA guide for validating **`gemini-3.1-flash-live-preview`** on staging before production canary (Sprint 6).

> **2026-06-20:** ✅ **Staging sign-off complete** — TC-E-01..E-08 validated on staging 3.1 (widget + telephony). Production rollout is **Sprint 6**. See [Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md).

Related: [Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md) · [Rollback Runbook](./Gemini-3.1-Rollback-Runbook.md)

---

## 1. Enable 3.1 on staging

Set on **askable-app**, **askable-ws**, and rebuild client bundles:

```bash
ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview
NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview
```

Cloud Run deploy (from repo root):

```bash
export ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview
export NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID=gemini-3.1-flash-live-preview
./scripts/deploy/cloud-run.sh askable
./scripts/deploy/cloud-run.sh askable-ws
```

Local dev:

```bash
cd apps/askable
cp docs/env-staging-31.example .env.local   # adjust keys
npm run dev
```

**Production must remain on 2.5** until Sprint 6 (`DEFAULT_ASKABLE_NATIVE_AUDIO_MODEL_ID` unchanged).

---

## 2. Automated checks (CI / local)

```bash
cd apps/askable

# Unit + integration migration tests
npx vitest run src/__tests__/unit/config/ai-config.test.ts \
  src/__tests__/regression/model-id-drift.regression.test.ts \
  src/__tests__/unit/gemini-live/ \
  src/__tests__/unit/hooks/useGeminiLiveNative.test.ts \
  src/__tests__/unit/api/

# Staging 3.1 Playwright smoke (requires GOOGLE_GENERATIVE_AI_API_KEY)
npm run test:e2e:staging-31
```

---

## 3. Manual test cases (TC-E-01 – TC-E-06)

| ID | Scenario | Pass criteria | Sign-off |
|----|----------|---------------|----------|
| **TC-E-01** | Homepage demo: connect → greeting → Q&A → email tool → confirmation | Full flow completes; waitlist receives email | [x] 2026-06-20 |
| **TC-E-02** | Embedded native widget: first mic click | Agent speech within **15s** | [x] 2026-06-20 |
| **TC-E-03** | Language switch en → hi | New token/session; coherent Hindi/code-mixed response | [x] 2026-06-20 |
| **TC-E-04** | Exotel / Twilio two-turn + tool (if configured) | Audio both ways; tool response; no WS drop | [x] 2026-06-20 |
| **TC-E-05** | Interrupt mid-utterance | Agent stops; listens; resumes | [x] 2026-06-20 |
| **TC-E-06** | Slow waitlist (inject 5–8s delay) | Hold phrase **before** tool; silence during handler; confirmation after; WS open | [x] 2026-06-20 |

### TC-E-06 slow waitlist injection

On staging only, temporarily add delay in `/api/waitlist` handler or use a mock upstream when `ASKABLE_STAGING_SLOW_WAITLIST_MS=8000` is set (if implemented). Verify:

1. Agent speaks hold phrase audibly before tool fires.
2. UI shows **Handling your request...** / **Submitting email address...**
3. WebSocket stays open through `sendToolResponse`.

---

## 4. Performance baseline (S4-3)

Enable perf instrumentation on WS server:

```bash
export ASKABLE_PERF_INSTRUMENTATION=1
export ASKABLE_PERF_EVENT_FILE=/tmp/askable-perf-events.jsonl
# restart askable-ws
```

Run staging load (see [perf-run-guide.md](../../perf-run-guide.md)):

```bash
npm run perf:staging:load
npm run perf:staging:collect
```

Compare **2.5 vs 3.1** baselines for:

| Metric | Source event |
|--------|----------------|
| Upstream connect (TTFB proxy) | `gemini.upstream.model.connect.ms` |
| First response | `website.upstream.model.first_response.ms` |
| Tool round-trip | `native-audio.tool.round_trip.ms` |
| Turn with tools | `conversation.response.with_tool_calls.ms` |

Save results under `apps/askable/scripts/perf/baselines/gemini-31-staging/` with date and model id in filename.

Regression compare:

```bash
npm run perf:regression
```

---

## 5. Verification checklist (§7.3)

- [x] Output PCM 24 kHz plays without distortion
- [x] Input PCM 16 kHz accepted
- [x] Tool call completes; model resumes speaking
- [x] WebSocket open through full tool round-trip
- [x] No WS close **1007** for en-US, en-IN, hi-IN
- [x] No WS close **1007** on `askable-ws` / voice-proxy / gemini-connection (TC-E-08, TC-E-04)
- [x] Ephemeral token path: no duplicate/conflicting system prompts

---

## 6. Rollback

If production canary (Sprint 6) fails, flip env back to 2.5 per [Gemini-3.1-Rollback-Runbook.md](./Gemini-3.1-Rollback-Runbook.md).

---

## 7. Sprint 4 exit ✅ Complete (2026-06-20)

| Item | Owner sign-off |
|------|----------------|
| S4-1 Env on staging | [x] |
| Sprint 5 complete (voice-proxy + gemini-connection 3.1) | [x] |
| TC-E-01..E-06 manual | [x] |
| TC-E-08 askable-homepage voice-proxy | [x] |
| S4-3 Baseline doc saved | [x] |
| S4-4 Playwright `@staging-31` green | [x] |
| S4-2 Bug list closed/deferred | [x] |
