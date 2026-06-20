# Gemini 3.1 — Staging Validation Runbook (Sprint 4)

Ops and QA guide for validating **`gemini-3.1-flash-live-preview`** on staging before production canary (Sprint 6).

> **2026-06-19:** Sprint 4 sign-off is blocked on **Sprint 5** (`live-api-voice` raw WebSocket bridge). Naming taxonomy: [Migration Plan §2.3](./Gemini-3.1-Flash-Live-Migration-Plan.md#23-live-api-naming-taxonomy-review-before-sprint-5). SDK/widget paths may pass while `askable-ws` fails with **1007** until Sprint 5 lands.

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
| **TC-E-01** | Homepage demo: connect → greeting → Q&A → email tool → confirmation | Full flow completes; waitlist receives email | [ ] |
| **TC-E-02** | Embedded native widget: first mic click | Agent speech within **15s** | [ ] |
| **TC-E-03** | Language switch en → hi | New token/session; coherent Hindi/code-mixed response | [ ] |
| **TC-E-04** | Exotel two-turn + tool (if configured) | Audio both ways; tool response; no WS drop | [ ] |
| **TC-E-05** | Interrupt mid-utterance | Agent stops; listens; resumes | [ ] |
| **TC-E-06** | Slow waitlist (inject 5–8s delay) | Hold phrase **before** tool; silence during handler; confirmation after; WS open | [ ] |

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

- [ ] Output PCM 24 kHz plays without distortion
- [ ] Input PCM 16 kHz accepted
- [ ] Tool call completes; model resumes speaking
- [ ] WebSocket open through full tool round-trip
- [ ] No WS close **1007** for en-US, en-IN, hi-IN
- [ ] No WS close **1007** precondition failures on `askable-ws` / voice-proxy (Sprint 5 — TC-E-08)
- [ ] Ephemeral token path: no duplicate/conflicting system prompts

---

## 6. Rollback

If staging fails, flip env back to 2.5 per [Gemini-3.1-Rollback-Runbook.md](./Gemini-3.1-Rollback-Runbook.md). File bugs in S4-2 tracker; voice-proxy **1007** → Sprint 5 backlog.

---

## 7. Sprint 4 exit

| Item | Owner sign-off |
|------|----------------|
| S4-1 Env on staging | [ ] |
| Sprint 5 complete (voice-proxy 1007 fixed) | [ ] |
| TC-E-01..E-06 manual | [ ] |
| TC-E-08 askable-homepage voice-proxy | [ ] |
| S4-3 Baseline doc saved | [ ] |
| S4-4 Playwright `@staging-31` green | [ ] |
| S4-2 Bug list closed/deferred | [ ] |
