## Design: AS-PERF-3-8 - Performance Regression Test Framework

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** ✅ **Complete (v0.3.0)**

---

## Summary

**Feature ID:** `AS-PERF-3-8` - Performance Regression Test Framework

This design defines a reusable, release-over-release performance regression framework for Askable that measures, stores, compares, and reports performance data for two agent variants: Website Agents and Telephony Agents.  
The primary decision is to create a single CLI-driven framework with suite configs, standardized metrics, environment snapshots, and baseline comparison logic that can be reused for `AS-PERF-3-9` concrete perf suites and future releases.  
The framework writes machine-readable outputs (JSON/CSV/Markdown) under `apps/askable/test-results/<version-id>/perf/` and enforces threshold-based pass/fail gates against stored baselines (initially v0.2.0 baselines).

---

## Considerations

- **Cross-release comparability**
  - Measurements are useful only if collection methodology and environments are stable and reproducible.
  - The framework must capture environment metadata (runtime, region, commit SHA, model/provider config, warm/cold mode) alongside latency metrics.

- **Two product variants with different latency profiles**
  - **Website Agents** and **Telephony Agents (Exotel path)** have different connection semantics, turn boundaries, and external dependencies.
  - We need a shared metric taxonomy with variant-specific scenario packs.

- **External API and dependency variability**
  - Upstream model/network latencies can move independently of our app changes.
  - We must collect and surface external dependency latencies explicitly, not hide them inside one aggregate number.

- **Practical automation and CI friendliness**
  - Framework runs must be scriptable and non-interactive for local runs and CI/CD.
  - Outputs should support both engineer-level drill-down and release-management summaries.

- **Perf gate behavior**
  - A strict single threshold can produce noisy failures.
  - We should combine absolute thresholds, regression percentage checks, and minimum sample sizes.

---

## Design Choice and Rationale

### 1) Scope and goals

For v0.3.0 (`AS-PERF-3-8`), we implement the framework foundations:

- CLI and config system for running named perf suites.
- Metric collector contract and result schema.
- Baseline store and comparator with thresholds.
- Result writers (JSON, CSV, Markdown summary).
- Release-oriented reporting and pass/fail exit codes.

Concrete scenario implementations for website and telephony flows are delivered in `AS-PERF-3-9` using this framework.

This split keeps framework mechanics stable while allowing scenario packs to evolve independently.

### 2) Data to measure and track across releases

The framework must persist all metrics with `p50`, `p95`, `p99`, `min`, `max`, `mean`, `stdDev`, sample count, and confidence notes where applicable.

#### Aggregation levels

Each run must publish metrics at three levels:

- `turn` level
  - Raw measurements per turn (for root-cause analysis).
- `conversation` level
  - Aggregates per full session/conversation (for end-user experience view).
- `run` level
  - Aggregates across all conversations in the run (for release gate decisions).

Conversation-level outputs must include average/percentile latency across all turns in that conversation and the same split by turn type (normal vs tool-call turns).

#### Common metrics (both variants)

- `session.connection.setup.ms`
  - Time from test-initiated connect/start until session transport is ready.
- `response.first_byte.ms` (TTFB for first agent response)
  - Time from user turn submit/start-of-speech marker to first agent response byte/chunk.
- `turn.end_to_end.ms`
  - Time per turn from user input boundary to completed agent response boundary.
- `upstream.model.connect.ms`
  - Time to establish upstream model connection when part of the flow.
- `upstream.model.first_response.ms`
  - Time from first payload sent upstream to first response received.
- `error.rate`
  - Fraction of failed turns/sessions.
- `timeouts.count`
  - Number of timeout events by phase.

#### Website Agents metrics

- `web.widget.session_init.ms`
  - Widget session initialization/start handshake.
- `web.ws.connect.ms`
  - Browser/widget WS connection setup time.
- `web.turn.ttfb.ms`
  - Website flow TTFB for first agent response per turn.
- `web.turn.e2e.ms`
  - Website flow end-to-end turn latency.

#### Telephony Agents metrics

- `tel.get_vapi_url.ms`
  - Exotel `get-vapi-url` request received to response sent.
- `tel.ws_upgrade.ms`
  - Exotel WS request to WS connection established.
- `tel.call_connection.setup.ms`
  - Telephony session setup until media path is ready.
- `tel.first_agent_audio.ms`
  - End-to-end from call start marker (T0) to first agent audio sent.
- `tel.media_to_model.forward.ms`
  - Time to forward media chunks to upstream model path.

#### Context and slicing dimensions

Each run stores dimensions for stable slicing:

- `releaseVersion` (`v0.3.0`, future versions)
- `baselineVersion` (`v0.2.0`, etc.)
- `agentVariant` (`website`, `telephony`)
- `scenarioId`
- `environment` (`local`, `staging`, `preprod`)
- `region/zone`
- `warmMode` (`warm`, `cold`)
- `modelProvider/modelName`
- `commitSha`
- `timestamp`
- `turnType` (`normal`, `tool_call`, `tool_error`, `tool_timeout`)
- `toolCallCount` (number of tool calls in the turn)
- `toolChainDepth` (single-step vs multi-step tool orchestration)

#### Turn classification (normal vs tool-call turns)

To avoid blended metrics hiding behavior differences, every measured turn must be classified:

- `normal`
  - Turn has no tool invocation in the assistant response path.
- `tool_call`
  - Turn includes one or more successful tool invocations.
- `tool_error`
  - Turn includes at least one failed tool invocation.
- `tool_timeout`
  - Turn includes tool timeout(s), regardless of eventual success/failure.

Classification precedence (highest first): `tool_timeout` -> `tool_error` -> `tool_call` -> `normal`.

The framework reports all key latency metrics in three views:

- `all_turns` (blended)
- `normal_turns`
- `tool_involved_turns` (`tool_call` + `tool_error` + `tool_timeout`)

This also enables reporting a derived metric:

- `tool_overhead_delta.ms = mean(tool_involved_turns.turn.end_to_end.ms) - mean(normal_turns.turn.end_to_end.ms)`

### 3) Result storage layout

Framework outputs for each run:

- Base folder:
  - `apps/askable/test-results/<version-id>/perf/`
- Per run:
  - `runs/<run-id>/metrics.json` (raw + aggregated metrics)
  - `runs/<run-id>/metrics.csv` (flat export)
  - `runs/<run-id>/summary.md` (human-readable)
  - `runs/<run-id>/env.json` (environment snapshot)
  - `runs/<run-id>/events.jsonl` (optional event timeline)
- Baselines:
  - `baselines/<baseline-version>/<agent-variant>/<scenario-id>.json`
- Comparisons:
  - `comparisons/<run-id>-vs-<baseline-version>.json`
  - `comparisons/<run-id>-vs-<baseline-version>.md`

This structure supports release evidence retention and quick regression review.

### 4) Framework architecture (implementation plan)

Proposed implementation under `apps/askable/scripts/perf/`:

- `cli.ts`
  - Commands:
    - `run` - execute one or more suites.
    - `baseline:create` - capture baseline from a run.
    - `compare` - compare run to baseline.
    - `report` - generate summary reports.
- `config/`
  - `perf.config.ts` root config (paths, defaults, thresholds).
  - Suite definitions (`website`, `telephony`) and scenario references.
- `core/runner.ts`
  - Orchestrates scenarios, retries, warmups, concurrency control.
- `core/collectors/`
  - Metric collectors and timeline hooks.
- `core/comparator.ts`
  - Computes deltas and regression verdicts.
- `core/reporters/`
  - JSON/CSV/Markdown output writers.
- `types/`
  - Typed contracts for scenarios, metrics, thresholds, and run manifests.

### Connection and conversation flow (ASCII diagram)

```text
ASKABLE PERF STACK (SIDE-BY-SIDE VIEW)
(Website Agents and Telephony Agents)

CONNECTION PATH (session establishment)                 CONVERSATION PATH (after connection)
┌───────────────────────────────────────────────┐       ┌───────────────────────────────────────────────┐
│ L0 Client/Channel                             │       │ L0 Client/Channel                             │
│ - Website: Browser + Askable Widget           │       │ - Context only (no primary timer boundary)    │
│ - Telephony: Exotel call leg                  │       │ - Optional client markers for correlation     │
│ Measure: web.widget.session_init.ms           │       └───────────────────────────────────────────────┘
│          tel.get_vapi_url.ms (telephony)      │                         │
└───────────────────────────────────────────────┘                         ▼
                        │                              ┌───────────────────────────────────────────────┐
                        ▼                              │ L1 Edge/API Entry                             │
┌───────────────────────────────────────────────┐       │ - Context only (no primary turn timer)       │
│ L1 Edge/API Entry                             │       │ - Validation/auth tags for correlation       │
│ - Next.js bootstrap/get-vapi-url route        │       └───────────────────────────────────────────────┘
│ Measure: api.entry_to_session_ready.ms        │                         │
│          tel.get_vapi_url.ms                  │                         ▼
└───────────────────────────────────────────────┘       ┌───────────────────────────────────────────────┐
                        │                              │ L2 Transport Session Layer                    │
                        ▼                              │ - turn ingress baseline: t_turn_ingress_l2    │
┌───────────────────────────────────────────────┐       │ - per-turn transport ingress/egress          │
│ L2 Transport Session Layer                    │       │ - stream jitter/dropped frames (optional)    │
│ - WebSocket/realtime connection setup         │       └───────────────────────────────────────────────┘
│ Measure: session.connection.setup.ms          │                         │
│          web.ws.connect.ms                    │                         ▼
│          tel.ws_upgrade.ms                    │       ┌───────────────────────────────────────────────┐
│          tel.call_connection.setup.ms         │       │ L3 Askable Orchestration                     │
└───────────────────────────────────────────────┘       │ - response.first_byte.ms (TTFB)              │
                        │                              │ - turn.end_to_end.ms                          │
                        ▼                              │ - tool_call_count / tool_chain_depth          │
┌───────────────────────────────────────────────┐       │ - tool segments + error.rate + timeouts      │
│ L3 Askable Orchestration                      │       └───────────────────────────────────────────────┘
│ - first route/model path ready                │                         │
│ Measure: first_route_ready.ms                 │                         ▼
└───────────────────────────────────────────────┘       ┌───────────────────────────────────────────────┐
                        │                              │ L4 Internal Dependencies                      │
                        ▼                              │ - per-turn Redis/DB/service latency slices    │
┌───────────────────────────────────────────────┐       │ - cache hit/miss impact (optional)           │
│ L4 Internal Dependencies                      │       └───────────────────────────────────────────────┘
│ - session lookup/create latency               │                         │
└───────────────────────────────────────────────┘                         ▼
                        │                              ┌───────────────────────────────────────────────┐
                        ▼                              │ L5 External Upstream(s)                       │
┌───────────────────────────────────────────────┐       │ - upstream.model.first_response.ms            │
│ L5 External Upstream(s)                       │       │ - tel.first_agent_audio.ms (telephony)       │
│ - model provider connect                      │       │ - tel.media_to_model.forward.ms              │
│ Measure: upstream.model.connect.ms            │       └───────────────────────────────────────────────┘
└───────────────────────────────────────────────┘

CONVERSATION PATH DETAIL - INGRESS (client voice packets in)
-------------------------------------------------------------

Website ingress:
[Browser + Askable Widget]
  voice packet/frame (ws.media)
        |
        v
[L2 Transport WS ingress] -- mark `t_turn_ingress_l2`
        |
        v
[L3 Orchestration + tool planner]
        |
        v
[L4 Redis/DB/internal reads]
        |
        v
[L5 Model upstream input]

Telephony ingress:
[Exotel media stream]
  voice packet/frame (media)
        |
        v
[L2 WS upgrade/session transport ingress] -- mark `t_turn_ingress_l2`
        |
        v
[L3 Exotel protocol + orchestration]
        |
        v
[L4 Redis/DB/internal reads]
        |
        v
[L5 Model upstream input]

Ingress metrics focus:
- L2 ingress marker: `t_turn_ingress_l2`
- transport ingress latency/jitter
- `tel.media_to_model.forward.ms` (telephony)
- dependency slice latency (L4) before first model output

CONVERSATION PATH DETAIL - EGRESS (response packets out)
--------------------------------------------------------

Website egress:
[L5 Model upstream output]
  response chunk/audio token
        |
        v
[L3 Orchestration response builder]
  first output boundary -> `response.first_byte.ms` (TTFB)
        |
        v
[L2 Transport WS egress]
        |
        v
[Browser + Askable Widget]
  response packet/audio playback

Telephony egress:
[L5 Model upstream output]
  response chunk/audio token
        |
        v
[L3 Exotel protocol response builder]
  first output boundary -> `response.first_byte.ms` (TTFB)
        |
        v
[L2 WS egress to Exotel media stream]
        |
        v
[Exotel call leg playback]
  first audio milestone -> `tel.first_agent_audio.ms`

Egress metrics focus:
- `response.first_byte.ms` (TTFB)
- L2 egress transport latency
- final turn boundary for `turn.end_to_end.ms`
- telephony first audible response: `tel.first_agent_audio.ms`


END-TO-END VIEWS REPORTED BY FRAMEWORK
--------------------------------------

1) CONNECTION PATH (session establishment)
   Start: user/call initiates session
   End: transport/session is ready for first conversational turn
   Reported as:
   - website: web.widget.session_init.ms, web.ws.connect.ms, session.connection.setup.ms
   - telephony: tel.get_vapi_url.ms, tel.ws_upgrade.ms, tel.call_connection.setup.ms

2) CONVERSATION PATH (after connection established)
   Start: L2 turn ingress boundary (`t_turn_ingress_l2`)
   End: agent response completion boundary
   Reported as:
   - response.first_byte.ms (TTFB)
   - turn.end_to_end.ms
   - segmented by turnType:
     * normal_turns
     * tool_involved_turns (tool_call/tool_error/tool_timeout)
   - plus tool_overhead_delta.ms
   Notes:
   - L0/L1 are treated as context/correlation layers for conversation path.
   - Primary conversation latency timers start at L2 and continue through L3-L5.
```

### 5) Threshold and regression policy

A scenario fails when any gating metric violates policy:

- Absolute guardrails (example):
  - `response.first_byte.p95` must be <= configured max.
  - `turn.end_to_end.p95` must be <= configured max.
- Relative regression guardrails:
  - `p95` regression vs baseline cannot exceed configured percentage (for example 10-15% depending on metric criticality).
- Error/timeout guardrails:
  - Error rate and timeout counts must remain below strict caps.
- Sample-size guardrails:
  - Comparisons require minimum sample counts to avoid false alarms.
- Segmentation guardrails:
  - Evaluate regressions separately for `normal_turns` and `tool_involved_turns` to prevent false positives from traffic-mix shifts.
  - Require minimum sample size per segment; if not met, mark segment as `insufficient_sample` and do not hard-fail on that segment alone.

Policy files are scenario-specific and checked into repo for traceability.

### 6) Automated perf test execution plan

#### Local developer run

- Prepare stable env variables and test fixtures.
- Run a suite:
  - `npm --filter askable perf:run --suite website --version v0.3.0`
  - `npm --filter askable perf:run --suite telephony --version v0.3.0`
- Compare to baseline:
  - `npm --filter askable perf:compare --run <run-id> --baseline v0.2.0`

#### CI or release pipeline run

- Trigger on:
  - Manual release checks.
  - Nightly scheduled runs.
  - Candidate go/no-go builds.
- Steps:
  - Execute both suites with fixed config.
  - Generate comparison reports against baseline.
  - Publish artifacts from `apps/askable/test-results/<version-id>/perf/`.
  - Fail pipeline if gating policy fails.

#### Run hygiene

- Warmup phase before measured samples.
- Controlled concurrency and rate limits.
- Fixed scenario payloads and deterministic prompts where possible.
- Isolate cold-start runs from warm-path runs.

### 7) AS-PERF-3-9 handoff plan (what this enables next)

After this framework is in place, `AS-PERF-3-9` will add concrete scenario packs:

- `website` suite:
  - Session init, first response TTFB, multi-turn e2e latency.
- `telephony` suite:
  - `get-vapi-url`, WS setup, first agent audio, turn-level latency timeline.

Both suites will use the same schema, writers, comparator, and gating engine defined here.

### 8) Release management outputs

For each tracked run, produce:

- Perf gate verdict (`pass`/`fail`) with failed metric list.
- Top regressions table (metric, baseline, current, delta, threshold).
- Variant split summary:
  - Website Agents
  - Telephony Agents
- Aggregation split summary:
  - Conversation-level averages/percentiles (all turns)
  - Normal-turn-only latency profile
  - Tool-involved-turn-only latency profile
  - Tool overhead delta
- Artifact paths for audit and go/no-go evidence.

These outputs become part of v0.3.0 release sign-off and future release trend tracking.

---

## Initial delivery checklist (AS-PERF-3-8)

- [x] Add framework skeleton (`cli`, `config`, `runner`, `collector`, `comparator`, `reporters`).
- [x] Define metric schema and baseline schema.
- [x] Implement result writers (JSON/CSV/Markdown).
- [x] Add threshold policy evaluation and non-zero exit on failures.
- [x] Add run scripts in `apps/askable/package.json`.
- [x] Document execution in `apps/askable/docs/perf-regression-framework.md`.
- [x] Store first baseline candidates under `apps/askable/test-results/v0.3.0/perf/baselines/` (baseline version label e.g. `v0.2.0`; create via `perf:baseline:create`).


