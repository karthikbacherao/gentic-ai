# Gemini 3.8 Live — Staging Validation Runbook (Sprint 3)

Ops and QA guide for validating **`gemini-3.8-live`** on staging before production canary (Sprint 4).

> **Status:** 📝 Draft — fill sign-off column during Sprint 3. Production must remain on **3.1** until Sprint 4 (`DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID` unchanged).

Related: [Migration Plan](./Gemini-3.8-Live-Migration-Plan.md) · [Rollback Runbook](./Gemini-3.8-Rollback-Runbook.md) · Predecessor: [3.1 Staging Runbook](./Gemini-3.1-Staging-Validation-Runbook.md)

---

## 1. Enable 3.8 on staging

Set on **askable-app**, **askable-ws**, and rebuild client bundles:

```bash
ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.8-live
NEXT_PUBLIC_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.8-live
```

Cloud Run deploy (from repo root):

```bash
export ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
export NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID=gemini-3.8-live
export ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID=gemini-3.8-live
./scripts/deploy/cloud-run.sh askable
./scripts/deploy/cloud-run.sh askable-ws
```

Local dev:

```bash
cd apps/askable
# cp docs/env-staging-38.example .env.local   # create in Sprint 3
npm run dev
```

**Production must remain on 3.1** until Sprint 4.

---

## 2. Automated checks (CI / local)

```bash
cd apps/askable

# Unit + migration tests (extend as Sprint 1–2 land)
npx vitest run src/__tests__/unit/config/ai-config.test.ts \
  src/__tests__/regression/model-id-drift.regression.test.ts \
  src/__tests__/unit/gemini-live/ \
  src/__tests__/unit/hooks/useGeminiLiveNative.test.ts \
  src/__tests__/unit/api/

# Staging 3.8 Playwright smoke (add script in Sprint 3)
# npm run test:e2e:staging-38
```

---

## 3. Manual / E2E test cases (TC-E-01 – TC-E-10)

| ID | Scenario | Pass criteria | Sign-off |
|----|----------|---------------|----------|
| **TC-E-01** | Homepage demo: connect → greeting → Q&A → email tool → confirmation | Full flow completes; waitlist receives email | [ ] |
| **TC-E-02** | Embedded native widget: first mic click | Agent speech within **15s** | [ ] |
| **TC-E-03** | Language switch en → hi (or en-IN) | New token/session; coherent response | [ ] |
| **TC-E-04** | Exotel / Twilio two-turn + tool | Audio both ways; tool response; no WS drop; no 1007 | [ ] |
| **TC-E-05** | Interrupt mid-utterance | Agent stops; listens; resumes | [ ] |
| **TC-E-06** | **BLOCKING** tool (email / CRM write) with 5–8s delay | Hold phrase; outcome only after tool response; WS open | [ ] |
| **TC-E-07** | Session idle / resume policy | Matches agent `sessionPolicy` | [ ] |
| **TC-E-08** | `askable-ws-multi` / multimodal (text + optional video) | Connect; transcript; ≤1 fps video if enabled | [ ] |
| **TC-E-09** | **NON_BLOCKING** tool (read-only) | Model may speak during tool; no false “done” before response | [ ] |
| **TC-E-10** | Env rollback 3.8 → 3.1 on staging | Connect on 3.1 without redeploy (restart OK) | [ ] |

### TC-E-06 / TC-E-09 tool notes

- **3.8 default is async** — do not assume silence during every tool (that was 3.1).
- Critical writes must use `behavior: BLOCKING` per [Migration Plan §6](./Gemini-3.8-Live-Migration-Plan.md).
- On staging only, inject delay via `ASKABLE_STAGING_SLOW_WAITLIST_MS=8000` if implemented.

---

## 4. Protocol-specific checks (3.8)

| Check | Pass criteria | Sign-off |
|-------|---------------|----------|
| Setup has **no** `thinkingConfig` | Inspect voice-proxy / gemini-connection outbound setup logs | [ ] |
| `setupComplete` before greeting | No 1007 on connect with tools enabled | [ ] |
| No `proactive_audio: false` | Connect succeeds | [ ] |
| Profile = `flash-live-3_8` | Log / debug flag on session open | [ ] |

---

## 5. Performance baseline

Capture vs staging 3.1 (same scenarios):

| Metric | 3.1 baseline | 3.8 staging | Notes |
|--------|--------------|-------------|-------|
| Greeting TTFB (p50 / p95) | | | |
| Tool round-trip p95 (BLOCKING) | | | |
| Session error rate / 1007 rate | | | |
| Multimodal cost sample (optional) | | | |

---

## 6. Sign-off

| Role | Name | Date | Result |
|------|------|------|--------|
| Eng | | | Pass / Fail |
| QA | | | Pass / Fail |
| Ops | | | Pass / Fail |

**Gate:** All TC-E-01..E-10 pass (or waived with written risk) before Sprint 4 canary.

Rollback: [Gemini-3.8-Rollback-Runbook.md](./Gemini-3.8-Rollback-Runbook.md)
