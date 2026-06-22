# Post-Migration: `@google/genai` v2.8.0 Upgrade

## Document status

| Field | Value |
|-------|-------|
| **Status** | In progress — Steps 1–4 complete (CI automated); staging smoke pending |
| **Prerequisite** | ✅ [Gemini 3.1 Flash Live migration](./Gemini-3.1-Flash-Live-Migration-Plan.md) complete (production default 3.1) |
| **Last updated** | 2026-06-20 |
| **Installed** | `@google/genai@2.9.0` (was `^1.19.0`; caret `^2.8.0` resolves to latest 2.x) |
| **Current (Askable)** | `@google/genai` `^1.19.0` |
| **Target** | `@google/genai` `^2.8.0` |
| **Scope** | `apps/askable` (optional: align `onboarding-agent`, `onboard-voice-agent`) |

---

## Why after 3.1 (not during)

- 3.1 migration is protocol + model work; SDK upgrade is a separate variable.
- v2.0 breaking changes affect **Interactions API only** — Askable does not use it; Live + `generateContent` paths are low-risk.
- Widgets bundle `@google/genai` into browser IIFEs — needs its own bundle + runtime QA.
- `apps/knowledge-source` already runs `^2.6.0` with the same `GoogleGenAI` import pattern — good reference, but Askable’s Live/widget surface is larger.

**Do not start this until 3.1 is on production default and the 2-week soak from the main migration plan is done.**

---

## Quick plan

| Step | Action | Status |
|------|--------|--------|
| 1 | Bump `apps/askable/package.json` → `"@google/genai": "^2.8.0"`; run install at repo root | ✅ |
| 2 | `npm run typecheck` + `npm run test:unit` in `apps/askable` | ✅ No SDK-related code changes required |
| 3 | Rebuild all widget bundles (`widget-build:*` scripts) | ✅ |
| 4 | Compare widget JS size before/after | ✅ See [bundle sizes](#widget-bundle-sizes-post-upgrade) below |
| 5 | Staging smoke on **3.1 model** (unchanged model ID) | ⏳ QA |
| 6 | Production deploy; monitor 48h | ⏳ Ops |

**Code changes:** `package.json` bump only (+ widget-session test expectation aligned to 3.1 default). No Live hook or SDK import breaks with v2.8.0.

**Rollback:** Revert `package.json` + lockfile; redeploy previous artifact. Model stays on 3.1.

### Widget bundle sizes (post-upgrade)

| Bundle | Size (bytes) | Notes |
|--------|-------------|--------|
| `askable-native.js` | 590,594 | `@google/genai` 2.9.0 bundled |
| `askable.js` | 591,661 | Rebuilt OK |
| `askable-live.js` | 351,368 | Rebuilt OK (run `widget-build:askable-live` **last** — `clean: true` wipes `public/`) |
| `widget.js` | 357,278 | No SDK |

Record pre-upgrade baseline from prior release artifact if comparing >10% growth before production deploy.

---

## Affected surfaces (smoke-test these)

### Live API (highest priority)

- `src/lib/hooks/useGeminiLiveNative.ts`
- `src/widget/askable-native.tsx`, `askable.tsx`, `widget.ts`, `askable-live.ts`
- Legacy hooks: `useAskableNative.ts`, `useGeminiNativeAudio.ts`, `useGeminiLive.ts`, `useGeminiLiveTextV2.ts`

### generateContent (regression only)

- `src/lib/conversation-summary.ts`
- `src/lib/agent-mem-workflow-llm*.ts`
- `src/app/api/chat/route.ts`
- Internal workflow modules under `src/lib/workflows/`

### Not in scope (raw WebSocket)

- `src/lib/websocket/protocols/gemini-connection.ts`, `voice-proxy.js` — use raw WSS, not the SDK.

---

## Testing steps

### Automated (CI — must pass before staging)

- [x] `npm run typecheck` (askable)
- [x] `npm run test:unit`
- [ ] `npm run test:integration`
- [ ] `npm run test:regression`
- [x] All `widget-build:*` scripts complete without error

### Staging smoke — Live / voice (real API, model = 3.1)

- [ ] Homepage demo: connect → greeting → Q&A → hang up
- [ ] Native widget embed: first mic click → agent speaks within 15s
- [ ] Email / waitlist tool: tool fires, confirmation spoken, WS stays open
- [ ] Language switch (en → hi): new session, coherent response
- [ ] Interrupt mid-utterance: playback stops, agent listens again
- [ ] Voice proxy / askable-ws path (if used in staging): two-turn conversation

### Staging smoke — non-Live

- [ ] Conversation summary job or API path (one agent session)
- [ ] One workflow LLM call (e.g. lead enrichment or internal workflow test)
- [ ] `/api/chat` happy path (if enabled in staging)

### Widget / browser

- [ ] Load embed on a test page; no console errors from bundled SDK
- [ ] Mic permission + audio playback work in Chrome and Safari
- [ ] Record widget bundle sizes; flag if >10% growth without approval

### Production (48h post-deploy)

- [ ] WS connection error rate flat vs pre-upgrade baseline
- [ ] Tool-call success rate flat
- [ ] No spike in widget load / mic-click analytics drop-offs

---

## Optional follow-ups (same epic, separate PRs)

- Align `onboarding-agent` and `onboard-voice-agent` to `^2.8.0`
- Extract shared `createGoogleGenAIClient()` pattern from `knowledge-source` if duplication grows
- Pin exact version (drop caret) after one stable release

---

## References

- [Gemini 3.1 Flash Live Migration Plan](./Gemini-3.1-Flash-Live-Migration-Plan.md)
- [@google/genai CHANGELOG](https://github.com/googleapis/js-genai/blob/main/CHANGELOG.md)
- [Migrate to Google GenAI SDK](https://ai.google.dev/gemini-api/docs/migrate)
- In-repo reference: `apps/knowledge-source/src/lib/services/google-genai-client.ts`
