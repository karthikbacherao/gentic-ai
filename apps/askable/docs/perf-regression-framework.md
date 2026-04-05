# Askable performance regression framework (AS-PERF-3-8 / AS-PERF-3-9)

Status:

- `AS-PERF-3-8` — ✅ Complete (v0.3.0)
- `AS-PERF-3-9` — ✅ Complete (v0.3.0)

Run from the repo root with `npm --workspace askable` or `cd apps/askable`.

## Notes

- `baseline:create` and `compare` load **no** Askable `.env` by default so they stay fast.
- `run` loads one environment file based on `--environment`:
  - `--environment development` -> `.env.development`
  - `--environment staging` -> `.env.staging`
  - `--environment production` -> `.env.production`
  - default when omitted -> `.env.development`

## Commands

| Command | Purpose |
|--------|---------|
| `npm run perf:run -- --suite <name> --version <vX.Y.Z> [--environment development\|staging\|production]` | Run a perf suite. |
| `npm run perf:baseline:create -- --run <runId> --version <vX.Y.Z> --baseline <baselineVersion>` | Write baseline JSON files from a run. |
| `npm run perf:compare -- --run <runId> --version <vX.Y.Z> --baseline <baselineVersion>` | Compare a run to baselines; exits non-zero on regression. |

Direct CLI (compiled Node runtime):

```bash
npm run perf:build
node scripts/perf/dist/cli.js run --suite website --version v0.3.0
node scripts/perf/dist/cli.js baseline:create --run <runId> --version v0.3.0 --baseline v0.2.0
node scripts/perf/dist/cli.js compare --run <runId> --version v0.3.0 --baseline v0.2.0
```

## Suites

| Suite | Notes |
|-------|--------|
| `website` | Single **stub** website scenario (quick sanity). |
| `telephony` | Single **stub** telephony scenario. |
| `website-regression-suite` | Uses Askable widget voice path: `POST /api/voice/proxy` session creation + returned `wsUrl` connect timings, including repeated lifecycle probes for conversation-path latency. |
| `telephony-regression-suite` | Uses telephony path: `GET /api/exotel/get-vapi-url` + returned `url` WS connect timings, including repeated lifecycle probes for call-path stability. |
| `all-stub` | Both stub scenarios in one run (no HTTP). |

### AS-PERF-3-9 environment variables

| Variable | Purpose |
|----------|---------|
| `ASKABLE_PERF_BASE_URL` | Base URL for HTTP probes (default `http://localhost:3000`, or `PLAYWRIGHT_TEST_BASE_URL`). |
| `ASKABLE_PERF_ORIGIN` | `Origin` header for widget-session (default: base URL). |
| `ASKABLE_PERF_SITE_ID` | Agent / site id for widget-session and default Exotel `siteId` (default `askable-homepage`). |
| `ASKABLE_PERF_SAMPLE_COUNT` | Repeated HTTP/WS samples per connection scenario (default 3, max 50). |
| `ASKABLE_PERF_EXOTEL_FROM` / `TO` / `EXOTEL_SITE_ID` | Query params for get-vapi-url probe. |
| `ASKABLE_PERF_STRICT_HTTP` | Set to `1` to fail the run when HTTP probe returns non-2xx. |
| `ASKABLE_PERF_FETCH_TIMEOUT_MS` | Max wait per HTTP probe request (default **12000**). |
| `ASKABLE_PERF_INSTRUMENTATION` | Set to `1` to enable server-side layer timing logs (`voice/proxy`, `get-vapi-url`, WS handlers). |
| `ASKABLE_PERF_EVENT_FILE` | Optional path to a JSONL sink file. When set together with `ASKABLE_PERF_INSTRUMENTATION=1`, all `PERF.measure(...)` events are appended here and consumed by regression suites for true layer-wise metrics. |
| `ASKABLE_PERF_SKIP_DOTENV` | Set to `1` to skip reading `.env.*` (avoids long parses / odd FS). |
| `ASKABLE_PERF_SKIP_HTTP` | Set to `1` to skip widget-session and get-vapi-url probes (stubs only). |

If a run appears stuck:

1. You should see stderr lines starting with `[perf]` immediately. If you see **nothing**, build/runtime startup may still be in progress.
2. If it hangs after `[perf] dotenv: loading …`, your `.env.<environment>` may be huge or on a slow volume — set **`ASKABLE_PERF_SKIP_DOTENV=1`** and export needed vars in the shell, or trim the file.
3. If it hangs during HTTP probes, each request is bounded by **`ASKABLE_PERF_FETCH_TIMEOUT_MS`** (default 12000). Lower **`ASKABLE_PERF_SAMPLE_COUNT`** (default **3**).
4. To run **without any HTTP** (all connection + conversation HTTP probes skipped): **`ASKABLE_PERF_SKIP_HTTP=1`**.
5. Ensure Askable is running at `ASKABLE_PERF_BASE_URL` when using HTTP probes.

Conversation-path metrics in regression suites now use the real Askable transport lifecycle (session bootstrap + WS connect), not stub or chat-only endpoints.

### Instrumentation events → layer metrics

When `ASKABLE_PERF_INSTRUMENTATION=1` and `ASKABLE_PERF_EVENT_FILE` are enabled, `PERF.measure(event, phase, fields?)` writes JSONL records that regression suites ingest by `sessionId` to compute deep layer metrics.

Key mappings:

| Event name | Layer metric id | Layer |
|-----------|-----------------|-------|
| `voice_proxy.l1.entry_to_session_ready.ms` | `l1.api.entry_to_session_ready.ms` | L1 — API entry to session-ready (widget) |
| `exotel.l1.entry_to_session_ready.ms` | `l1.api.entry_to_session_ready.ms` | L1 — API entry to session-ready (telephony) |
| `gemini.upstream.model.connect.ms` | `upstream.model.connect.ms` | L4/L5 — upstream model WS connect |
| `website.upstream.model.first_response.ms` | `upstream.model.first_response.ms` | L4/L5 — first model token/response on website WS path |
| `telephony.upstream.first_agent_audio.ms` | `tel.first_agent_audio.ms` | L4/L5 — first synthesized agent audio on telephony WS path |

Scenarios fall back to HTTP/WS proxy approximations when these events are missing; the summary markdown notes when samples for a given layer metric are empty.

**Staging load (`perf:staging:load` + `perf:staging:collect`):** reported metric ids and how instrumentation events roll up into `layer-metrics.json` are defined in `apps/askable/scripts/perf/registry/staging-metrics.ts`. To add or change a counter for staging, follow **§10.4.2** in `docs/perf-run-guide.md`.

## Output layout

Under `apps/askable/test-results/<version-id>/perf/`:

- `runs/<run-id>/manifest.json` — full run manifest.
- `runs/<run-id>/metrics.json` — manifest + environment.
- `runs/<run-id>/metrics.csv` — flattened segment metrics.
- `runs/<run-id>/summary.md` — human-readable summary.
- `runs/<run-id>/env.json` — environment snapshot.
- `runs/<run-id>/events.jsonl` — optional per-turn events (stub).
- `baselines/<baseline-version>/<agent-variant>/<scenario-id>.json` — baseline snapshots.
- `comparisons/<run-id>-vs-<baseline-version>.json` — compare results.
- `comparisons/<run-id>-vs-<baseline-version>.md` — compare report.

## Thresholds

Environment overrides:

- `ASKABLE_PERF_MAX_REGRESSION_PCT` — max allowed increase in p95 vs baseline (default 15).
- `ASKABLE_PERF_MIN_SAMPLE_COUNT` — minimum samples per segment before hard-gating (default 5).

## Typecheck (perf only)

```bash
npx tsc -p scripts/perf/tsconfig.json --noEmit
```

## Design docs

- `rlse/v0.3.0/design-docs/feature-as-perf-3-8-perf-framework-design.md`
- `rlse/v0.3.0/design-docs/feature-as-perf-3-9-regression-suite-design.md`
