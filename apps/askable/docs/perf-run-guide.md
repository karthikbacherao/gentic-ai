# Askable perf run guide

This guide shows how to run the Askable performance regression suites end‑to‑end and how to read the generated outputs.

It assumes you are working from the repo root at `work/gentic-app-base-2` and targeting the `askable` workspace.

For framework internals and design notes, see `perf-regression-framework.md`. This document is focused on **hands-on steps** and **example results**.

---

## 1. One‑time setup

- **Install dependencies** (from repo root):

  ```bash
  npm install
  ```

- **Build the perf scripts** (compiled Node.js runtime):

  ```bash
  cd apps/askable
  npm run perf:build
  ```

This compiles `scripts/perf/**/*.ts` into `scripts/perf/dist/**/*.js`, which the CLI then executes with `node`.

---

## 2. Start the app + WebSocket server

Perf runs hit real Askable endpoints; you must have both the Next.js app and the WS proxy running.

### 2.1 Start Next.js dev server

From repo root:

```bash
cd apps/askable
npm run dev:next
```

This starts:

- HTTP server on `http://localhost:3000` serving `/api/voice/proxy` and `/api/exotel/get-vapi-url`.

### 2.2 Start WS server

In a **second terminal**:

```bash
cd apps/askable
PORT=3001 node ws-server.js
```

This starts:

- WS server on `ws://localhost:3001/api/voice/ws`
- Uses `src/lib/websocket/voice-proxy.js` to proxy to Gemini.

You should see logs like:

```text
[ws-server] 🚀 Starting WebSocket server...
[ws-server] Node version: v20.0.0
[ws-server] Working directory: .../apps/askable
[ws-server] NODE_ENV: development
2026-03-31T... [ws-server] ✅ WebSocket server ready on ws://0.0.0.0:3001/api/voice/ws
```

---

## 3. Configure perf environment

Most defaults are sane for local runs; only tweak what you need.

Common env vars (see `perf-regression-framework.md` for the full table):

- **HTTP target + widget origin**

  ```bash
  export ASKABLE_PERF_BASE_URL=http://localhost:3000
  export ASKABLE_PERF_ORIGIN=http://localhost:3000
  export ASKABLE_PERF_SITE_ID=askable-homepage
  ```

- **Sample count + timeouts**

  ```bash
  export ASKABLE_PERF_SAMPLE_COUNT=3          # per scenario; lower to speed runs
  export ASKABLE_PERF_FETCH_TIMEOUT_MS=12000  # HTTP request timeout
  export ASKABLE_PERF_WS_CONNECT_TIMEOUT_MS=12000
  ```

- **Instrumentation (optional but recommended for deep metrics)**

  ```bash
  export ASKABLE_PERF_INSTRUMENTATION=1
  export ASKABLE_PERF_EVENT_FILE=/tmp/askable-perf-events.jsonl
  ```

  With these set:

  - API routes (`voice/proxy`, `get-vapi-url`) and WS handlers emit `PERF.measure(...)` events.
  - Regression suites ingest those events by `sessionId` to compute layer metrics like `upstream.model.connect.ms`.

---

## 4. Run a perf suite

All commands below assume:

- You are in `apps/askable`.
- Next.js and `ws-server.js` are running.

### 4.1 Website regression suite

Run the main website regression suite for a release:

```bash
cd apps/askable
npm run perf:run -- --suite website-regression-suite --version v0.3.0 --environment development
```

What this does:

- Builds perf scripts (via `perf:build`) if needed.
- Runs `scripts/perf/dist/cli.js run` with:
  - `suite=website-regression-suite`
  - `releaseVersion=v0.3.0`
  - `environment=development` → loads `.env.development`
- Executes these scenarios:
  - `web-conn-01-voice-proxy-session-init`
  - `web-conn-02-ws-connect`
  - `web-conv-01-first-response-ttfb`
  - `web-conv-02-turn-e2e-latency`
  - `web-conv-03-tool-heavy-turns`

You should see logs like:

```text
[perf] boot pid=... node=v20.0.0 (loading cli-main…)
[perf] run: starting pid=... node=v20.0.0 (loading runner + suites next…)
[perf] dotenv: loading .../.env.development …
[perf] suite=website-regression-suite releaseVersion=v0.3.0 dotenvTarget=.env.development
[perf] running website-regression-suite…
[perf] website-regression-suite: starting connection probes…
[perf] web-conn-01-voice-proxy-session-init: sample 1/3 -> http://localhost:3000/api/voice/proxy
...
[perf] web-conv-03-tool-heavy-turns: cycle 5/5 -> /api/voice/proxy + ws connect
[perf] web-conv-03-tool-heavy-turns: ws connected in 2ms
[perf] runPerf: 5 scenario(s) resolved, writing artifacts…
Perf run complete: perf-1774940339126-bc2eb72f
Output directory: .../apps/askable/test-results/v0.3.0/perf/runs/perf-1774940339126-bc2eb72f
```

### 4.2 Telephony regression suite

(Optional, similar shape; update `ASKABLE_PERF_EXOTEL_FROM/TO/EXOTEL_SITE_ID` first.)

```bash
npm run perf:run -- --suite telephony-regression-suite --version v0.3.0 --environment development
```

---

## 5. Understanding the output files

All perf artifacts live under:

```text
apps/askable/test-results/<version-id>/perf/
```

For example:

```text
apps/askable/test-results/v0.3.0/perf/
  runs/
    perf-1774940339126-bc2eb72f/
      manifest.json
      metrics.json
      metrics.csv
      summary.md
      env.json
      events.jsonl      # optional per-turn events, when enabled
  baselines/
    v0.3.0-web-local/
      website/
        web-conn-01-voice-proxy-session-init.json
        web-conn-02-ws-connect.json
  comparisons/
    perf-<run-id>-vs-<baseline-version>.json
    perf-<run-id>-vs-<baseline-version>.md
```

Key files:

- **`summary.md`**: human‑readable report per scenario (p50/p95/p99, means, counts).
- **`metrics.csv`**: flattened metrics suitable for spreadsheets / dashboards.
- **`manifest.json`**: lists all scenarios, versions, suites, and basic metadata.
- **`env.json`**: captures the env snapshot used for the run (key perf env vars).
- **`events.jsonl`**: (optional) raw per‑turn events emitted by the runner.

See `perf-regression-framework.md` for a full table of files.

---

## 6. Sample `summary.md` excerpt

Below is an excerpt of a real website regression run showing both connection metrics and layer metrics:

```md
## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2800 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |
| turn.end_to_end.ms     | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |

### layer_metrics

| Metric                          | p50   | p95    | p99    | mean   | count |
|---------------------------------|-------|--------|--------|--------|-------|
| web.widget.session_init.ms      | 1401.0| 5253.9 | 5596.4 | 2799.7 | 3     |
| l1.api.entry_to_session_ready.ms| 1401.0| 5253.0 | 5595.4 | 2799.3 | 3     |
| upstream.model.connect.ms       | 0.0   | 0.0    | 0.0    | 0.0    | 0     |
```

Interpretation:

- `response.first_byte.ms` / `turn.end_to_end.ms` are computed from HTTP timing.
- `web.widget.session_init.ms` and `l1.api.entry_to_session_ready.ms` are layer‑wise metrics based on the same HTTP timings.
- `upstream.model.connect.ms` is **sourced from `PERF.measure('gemini.upstream.model.connect.ms', ...)` events** emitted on the WS path; `count=0` here means no matching upstream events were found for these sessions.

---

## 7. Sample `metrics.csv` snippet

`metrics.csv` flattens all metrics across segments and scenarios. Example rows:

```csv
scenario_id,agent_variant,segment,metric,p50,p95,p99,mean,count
web-conn-01-voice-proxy-session-init,website,all_turns,response.first_byte.ms,1401,5253.9,5596.4,2799.7,3
web-conn-01-voice-proxy-session-init,website,all_turns,turn.end_to_end.ms,1401,5253.9,5596.4,2799.7,3
web-conn-01-voice-proxy-session-init,website,layer,web.widget.session_init.ms,1401,5253.9,5596.4,2799.7,3
web-conn-01-voice-proxy-session-init,website,layer,l1.api.entry_to_session_ready.ms,1401,5253,5595.4,2799.3,3
web-conn-01-voice-proxy-session-init,website,layer,upstream.model.connect.ms,0,0,0,0,0
```

You can:

- Load this into a spreadsheet or BI tool.
- Filter by `scenario_id` + `agent_variant`.
- Watch p95 / p99 over time per release.

---

## 8. Baselines and comparisons (CI / release usage)

Once you have a stable “good” run, you can capture it as a baseline and compare future runs to it.

### 8.1 Create a baseline from a run

```bash
cd apps/askable
npm run perf:baseline:create -- --run perf-1774940339126-bc2eb72f --version v0.3.0 --baseline v0.3.0-web-local
```

This writes baseline snapshots under:

```text
apps/askable/test-results/v0.3.0/perf/baselines/v0.3.0-web-local/website/
  web-conn-01-voice-proxy-session-init.json
  web-conn-02-ws-connect.json
  ...
```

### 8.2 Compare a run to a baseline

```bash
npm run perf:compare -- --run perf-<new-run-id> --version v0.3.0 --baseline v0.3.0-web-local
```

Outputs:

- `comparisons/<run-id>-vs-<baseline-version>.json`
- `comparisons/<run-id>-vs-<baseline-version>.md`

The compare CLI exits non‑zero when regressions exceed configured thresholds (e.g. `ASKABLE_PERF_MAX_REGRESSION_PCT`).

---

## 9. Troubleshooting perf runs

- **No output / appears stuck**
  - Check for `[perf] boot pid=...` and `[perf] run:` lines.
  - If you see only `boot` but no `run`, `tsc` build may still be running.
  - If it hangs on `dotenv: loading …`, consider `ASKABLE_PERF_SKIP_DOTENV=1`.

- **HTTP probe failures**
  - Ensure Next.js dev server is running on `ASKABLE_PERF_BASE_URL`.
  - Use `ASKABLE_PERF_STRICT_HTTP=1` to fail on non‑2xx responses.

- **WS connect failures**
  - Ensure `ws-server.js` is running and port matches `WS_PORT` / defaults.
  - Look at `[ws-server]` logs for auth / token errors.

- **Upstream layer metrics all zero**
  - Verify instrumentation env:

    ```bash
    echo $ASKABLE_PERF_INSTRUMENTATION
    echo $ASKABLE_PERF_EVENT_FILE
    ```

  - Confirm `/tmp/askable-perf-events.jsonl` contains events like:

    ```bash
    grep "gemini.upstream.model.connect.ms" /tmp/askable-perf-events.jsonl
    ```

  - Check `ws-server.js` startup logs for:

    - `PERF instrumentation active in ws-server { ASKABLE_PERF_EVENT_FILE: '/tmp/askable-perf-events.jsonl' }`

If you follow the steps above and still see unexpected output, capture the `summary.md` and relevant logs and treat them as artifacts alongside your run ID. This makes it easy to reason about regressions across releases.

---

## 10. Staging load run (real audio, n sessions x m turns)

For Cloud Run staging validation, you can run a dedicated load script that:

- creates `n` real widget sessions,
- sends `m` real audio turns (Google TTS generated),
- waits for the agent response and speaking completion (idle-based turn close),
- writes aggregate latency reports.

### 10.1 One-time: generate 5 Askable question audio files

From `apps/askable`:

```bash
npm run perf:tts:generate
```

This uses Google TTS (same pattern as customer regression tests) and writes:

```text
scripts/perf/audio/askable-questions/
  askable-turn-1.linear16.b64
  askable-turn-1.wav
  askable-turn-2.linear16.b64
  askable-turn-2.wav
  askable-turn-3.linear16.b64
  askable-turn-3.wav
  askable-turn-4.linear16.b64
  askable-turn-4.wav
  askable-turn-5.linear16.b64
  askable-turn-5.wav
  manifest.json
```

Env requirement:

- `GOOGLE_CLOUD_TTS_API_KEY` (or fallback `GOOGLE_GENERATIVE_AI_API_KEY`)

### 10.2 Run staging load

```bash
npm run perf:staging:load -- \
  --base-url https://<staging-api-domain> \
  --site-id askable-homepage \
  --sessions 20 \
  --turns 5 \
  --concurrency 5
```

Optional flags:

- `--audio-dir scripts/perf/audio/askable-questions`
- `--turn-timeout-ms 90000`
- `--first-response-timeout-ms 45000`
- `--inter-chunk-delay-ms 30`

### 10.3 Collect layer metrics for a staging load run

Use this 3-step flow to collect run-level + layer-level metrics from instrumentation events.

Pre-reqs:

- `ASKABLE_PERF_INSTRUMENTATION=1` must be enabled on the running server.
- `ASKABLE_PERF_EVENT_FILE` must be set on the running server (example: `/tmp/askable-perf-events.jsonl`).
- `PERF_ADMIN_TOKEN` must be set locally (or pass `--admin-token` to collect scripts).

From `apps/askable`:

1) Rotate the active perf event file so the next run has a clean event window:

```bash
npm run perf:staging:rotate -- --base-url http://localhost:3000
```

If ws-server is on a different deployment/domain:

```bash
npm run perf:staging:rotate -- --base-url https://<app-domain> --ws-base-url https://<ws-domain>
```

2) Run staging load and note the emitted run directory:

```bash
npm run perf:staging:load -- \
  --base-url http://localhost:3000 \
  --sessions 1 \
  --turns 5 \
  --concurrency 1
```

Expected tail log:

```text
[staging-load] complete. output: .../apps/askable/test-results/staging-perf/staging-<timestamp>
```

3) Collect server-side events for that exact run directory:

```bash
npm run perf:staging:collect -- \
  --base-url http://localhost:3000 \
  --run-dir test-results/staging-perf/staging-<timestamp>
```

If ws-server is separate, include `--ws-base-url` so upstream/conversation events are merged:

```bash
npm run perf:staging:collect -- \
  --base-url https://<app-domain> \
  --ws-base-url https://<ws-domain> \
  --run-dir test-results/staging-perf/staging-<timestamp>
```

Expected collect log:

```text
[staging-collect] fetched <N> events from /api/perf/events
[staging-collect] wrote events-seen.json (<M> distinct end-phase event names for this run)
[staging-collect] wrote layer metrics to test-results/staging-perf/staging-<timestamp>/layer-metrics.{json,csv}
```

Quick verification:

- Open `test-results/staging-perf/staging-<timestamp>/summary.md` for turn metrics.
- Open `test-results/staging-perf/staging-<timestamp>/layer-metrics.json` for layer metrics.
- Confirm non-zero counts for expected layers (for example `l1.api.entry_to_session_ready.ms`, `upstream.model.connect.ms`, and `upstream.model.first_response.ms` when matching events exist).

### 10.4 Output artifacts for staging load

Written under:

```text
apps/askable/test-results/staging-perf/staging-<timestamp>/
  summary.md
  run-config.json
  sessions.json
  metrics.csv
  layer-metrics.json
  layer-metrics.csv
  events-seen.json          # after collect: counts of end-phase perf event names for this run’s sessionIds
```

Notes:

- `turn.first_response.ms`: first agent response chunk after turn audio send starts.
- `turn.end_to_end.ms`: turn send start to agent response completion (idle-based close).
- If instrumentation is enabled on staging (`ASKABLE_PERF_INSTRUMENTATION=1` + `ASKABLE_PERF_EVENT_FILE`), you can correlate server-side events separately by `sessionId`.

### 10.4.2 Adding a new staging perf counter / metric

Staging metrics are driven by one registry so load output, collect output, and regression baselines stay in sync:

- Registry: `apps/askable/scripts/perf/registry/staging-metrics.ts`
- Helpers: `apps/askable/scripts/perf/utils/perf-event-source.ts` (`collectEndPhaseSamples`, `countEndEventsForSessions`, `collectMetricSamples`)

**Steps:**

1. **Instrument** — In the server path (and any client path if needed), call `PERF.measure('<event.name>', 'start' | 'end', { sessionId, ... })` from `src/lib/perf/perf-instrumentation.ts`. End phases must carry `valueMs` (duration) for the same logical `event` string and correlation fields (`measureKey` uses `sessionId` / `siteId` / `tenantId` / `userId` when present). Enable `ASKABLE_PERF_INSTRUMENTATION=1` and `ASKABLE_PERF_EVENT_FILE` where the code runs.

2. **Register the reported metric** — Edit `staging-metrics.ts`:
   - **Layer / server-side metrics** (rows in `layer-metrics.json` after collect): add an entry to `STAGING_LAYER_METRIC_SAMPLES` with a stable `id` (this is the key in JSON and in regression baselines) and a `samples(ctx)` function that returns an array of durations (ms). Use `collectEndPhaseSamples(ctx.events, ctx.sessionIds, { eventNames: [...], predicate? })` for standard end-phase `valueMs` extraction. For hybrid logic (e.g. L1 from HTTP timings vs `voice_proxy.*` events), follow the existing `l1.api.entry_to_session_ready.ms` pattern.
   - **Load summary only** (rows in `summary.md` from the load script): add an entry to `STAGING_LOAD_SUMMARY_METRICS` with a `samples(sessions)` function over `StagingLoadSessionLike` (session-init, ws connect, per-turn timings). Extend `StagingLoadSessionLike` / `SessionResult` if you need new fields persisted in `sessions.json`.

3. **Optional: empty-event warning** — If the new metric depends on WebSocket-layer events that should appear for every staging run, add the instrumentation `event` string to `STAGING_WS_LAYER_EMPTY_WARN_EVENTS` so `perf:staging:collect` can warn when none of those events matched the run’s `sessionIds` (split-app vs `--ws-base-url` issues).

4. **Document the mapping** — Add a row to the “Instrumentation events → layer metrics” table in `docs/perf-regression-framework.md` so regression suites and humans know the event name.

5. **Rebuild and verify** — From `apps/askable`: `npm run perf:build`, then run load + collect. Check `events-seen.json` for your end-phase event name and counts; check `layer-metrics.json` / `summary.md` for the new `id`.

6. **Baselines** — If you gate on regression vs a baseline snapshot, refresh the baseline (`npm run perf:regression:baseline -- ...`) so the new metric is included; older baselines will not list the new key until updated.

### 10.4.1 Production: upstream / conversation layer metrics show `0` (but dev looks fine)

`layer-metrics.json` mixes two sources:

- **Client-measured** (from `sessions.json`): `l1.api.entry_to_session_ready.ms` (when present) and `api.entry_to_intro_audio_on_client.ms` — these work as long as the load script completes turns.
- **Server WebSocket–measured** (from perf events): `upstream.model.connect.ms`, `upstream.model.response.ms`, `conversation.response.*` — these require `gemini.*` / `website.*` events in the event stream.

In **production**, Askable often runs **two processes**:

- **Next.js** serves `/api/voice/proxy` and `/api/perf/events` (reads `ASKABLE_PERF_EVENT_FILE` in the Next process).
- **`ws-server.js`** handles WebSocket voice traffic and writes Gemini-related perf lines to **its own** `ASKABLE_PERF_EVENT_FILE` on **its own** filesystem.

If those two files are not the same, the collector only sees HTTP-side events (e.g. `voice_proxy.*`) and **no** `gemini.upstream.model.connect.ms` / `website.*` lines for your sessions — so upstream and conversation layer metrics collapse to **count `0` and p50 `0`**.

**What to fix (pick one):**

1. **Shared event file** — Set the **same** `ASKABLE_PERF_EVENT_FILE` path on **both** Next and `ws-server`, backed by a **shared volume** (or equivalent) so both append to one file.
2. **Single combined process** — Run `node server.js` (custom Next + WebSocket on one HTTP server) so one process owns both HTTP and WS and one file is enough.
3. **Env on both** — Ensure `ASKABLE_PERF_INSTRUMENTATION=1` (or `true`) on **both** processes; otherwise the WS side emits nothing.

`perf:staging:collect` prints a warning when this mismatch is detected.

**Split deployment fix (recommended when Next and ws-server are separate services):**

- Enable instrumentation on ws-server:
  - `ASKABLE_PERF_INSTRUMENTATION=1`
  - `ASKABLE_PERF_EVENT_FILE=/tmp/askable-perf-events.jsonl` (or another writable path)
- Use the secured perf endpoint on ws deployment and pass it to collect/rotate:
  - `--ws-base-url https://<ws-service-domain>`
- Collector merges events from:
  - app `--base-url` (`/api/perf/events`)
  - ws `--ws-base-url` (`/api/perf/events`)

### 10.5 Create a staging regression baseline

Use this command to run a full staging sample (`rotate -> load -> collect`) and store a reusable baseline snapshot:

```bash
npm run perf:regression:baseline -- \
  --base-url https://<staging-api-domain> \
  --ws-base-url https://<staging-ws-domain> \
  --baseline staging-3s-5t-v1 \
  --site-id askable-homepage \
  --sessions 3 \
  --turns 5 \
  --concurrency 3
```

Output:

- Baseline file written to:

```text
apps/askable/test-results/staging-perf/baselines/staging-3s-5t-v1.json
```

- Baseline payload includes:
  - baseline metadata (`baseline`, `createdAt`, `sourceRunDir`, `baseUrl`)
  - run config snapshot (`siteId`, `sessions`, `turns`, `concurrency`)
  - collected `layerMetrics` object from that run

Production/release baseline (stored in release directory):

```bash
npm run perf:regression:baseline -- \
  --base-url https://<prod-domain> \
  --ws-base-url https://<prod-ws-domain> \
  --environment production \
  --release-version v0.3.0 \
  --baseline v0.3.0-prod-major-feature-a \
  --site-id askable-homepage \
  --sessions 3 \
  --turns 5 \
  --concurrency 3
```

Release baseline output path:

```text
rlse/v0.3.0/perf/production-baselines/v0.3.0-prod-major-feature-a.json
```

### 10.6 Run staging regression against baseline

Use this command to execute another staging sample and compare p95 metrics against a saved baseline:

```bash
npm run perf:regression -- \
  --base-url https://<staging-api-domain> \
  --ws-base-url https://<staging-ws-domain> \
  --baseline staging-3s-5t-v1 \
  --site-id askable-homepage \
  --sessions 3 \
  --turns 5 \
  --concurrency 3 \
  --max-regression-pct 20
```

What it does:

- Runs `rotate -> load -> collect`.
- Loads baseline from `test-results/staging-perf/baselines/<baseline>.json`.
- Compares current run vs baseline using **p95** per metric.
- Flags a regression when current p95 exceeds baseline p95 by more than `--max-regression-pct`.

Reports written under the new run directory:

```text
apps/askable/test-results/staging-perf/staging-<timestamp>/
  regression-vs-<baseline>.json
  regression-vs-<baseline>.md
```

Exit behavior:

- Exit `0`: pass (no threshold-exceeding regressions)
- Exit `2`: fail (one or more regressions)
- Exit `1`: command/runtime error

Production/release regression (for major features and next-release deployment checks):

```bash
npm run perf:regression -- \
  --base-url https://<prod-domain> \
  --ws-base-url https://<prod-ws-domain> \
  --environment production \
  --release-version v0.3.0 \
  --baseline v0.3.0-prod-major-feature-a \
  --site-id askable-homepage \
  --sessions 3 \
  --turns 5 \
  --concurrency 3 \
  --max-regression-pct 15
```

Release regression report output path:

```text
rlse/v0.3.0/perf/production-regressions/staging-<timestamp>-vs-v0.3.0-prod-major-feature-a.{json,md}
```

