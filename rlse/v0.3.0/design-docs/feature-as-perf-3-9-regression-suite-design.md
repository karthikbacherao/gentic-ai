## Design: AS-PERF-3-9 - Perf Regression Suite (Web and Telephony Agents)

**Version:** v0.3.0  
**Last updated:** 2026-04-03  
**Status:** ✅ **Complete (v0.3.0)**

---

## Summary

**Feature ID:** `AS-PERF-3-9` - Perf Regression Suite - Web and Telephony Agents

This design defines the concrete performance regression suites that run on top of the `AS-PERF-3-8` framework for both Website Agents and Telephony Agents (Exotel).  
The decision is to implement two scenario packs with shared schema and threshold policy enforcement, so release management can compare current runs against v0.2.0 baselines and identify regressions early.  
The suite outputs release-ready evidence (JSON/CSV/Markdown) and explicit pass/fail gating focused on connection path and conversation path metrics.

---

## Considerations

- **Framework dependency**
  - `AS-PERF-3-9` depends on `AS-PERF-3-8` (CLI, schema, comparator, report pipeline).
  - Scenario implementations should not duplicate framework-level logic.

- **Two channel variants, one governance model**
  - Website and Telephony flows differ operationally, but must share reporting shape for rollup and comparison.

- **Regression stability**
  - Noise can come from upstream APIs, network, and environment variability.
  - Suite design must enforce sample sizes, warmup behavior, and environment snapshots.

- **Release gating usability**
  - Output must be immediately understandable by engineering and rlse-mgmt (not only raw metrics).

---

## Design Choice and Rationale

### 1) Suite topology

Implement two top-level suites:

- `website-regression-suite`
- `telephony-regression-suite`

Each suite includes:

- Connection path scenarios
- Conversation path scenarios (ingress + egress behavior)
- Segmented turn reporting (`normal_turns`, `tool_involved_turns`)
- Baseline comparison and threshold evaluation

### 2) Website suite scenarios

#### A. Connection scenarios

- `web-conn-01-widget-session-init`
  - Measures widget/session bootstrap readiness.
  - Key metrics:
    - `web.widget.session_init.ms`
    - `session.connection.setup.ms`

- `web-conn-02-ws-connect`
  - Measures WS connection setup and readiness.
  - Key metrics:
    - `web.ws.connect.ms`
    - transport setup success/error rates

#### B. Conversation scenarios

- `web-conv-01-first-response-ttfb`
  - Multi-turn scripted conversation with deterministic prompts.
  - Key metrics:
    - `response.first_byte.ms`
    - `upstream.model.first_response.ms`

- `web-conv-02-turn-e2e-latency`
  - End-to-end turn latency across a full scripted dialog.
  - Key metrics:
    - `turn.end_to_end.ms`
    - segmented by `turnType`
    - `tool_overhead_delta.ms`

- `web-conv-03-tool-heavy-turns` (if tool-enabled agent config is available)
  - Tool-involved turn benchmark for regression isolation.
  - Key metrics:
    - `turn.end_to_end.ms` for `tool_involved_turns`
    - `toolCallCount`, `toolChainDepth`
    - tool timeout/error counts

### 3) Telephony suite scenarios

#### A. Connection scenarios

- `tel-conn-01-get-vapi-url`
  - Exotel entry latency from request receipt to response.
  - Key metrics:
    - `tel.get_vapi_url.ms`

- `tel-conn-02-ws-upgrade-and-ready`
  - Call-side WS upgrade and session-ready timing.
  - Key metrics:
    - `tel.ws_upgrade.ms`
    - `tel.call_connection.setup.ms`
    - `session.connection.setup.ms`

#### B. Conversation scenarios

- `tel-conv-01-first-agent-audio`
  - End-to-end from call turn ingress to first audible agent response.
  - Key metrics:
    - `response.first_byte.ms`
    - `tel.first_agent_audio.ms`
    - `upstream.model.first_response.ms`

- `tel-conv-02-turn-e2e-latency`
  - Scripted multi-turn voice conversation latency.
  - Key metrics:
    - `turn.end_to_end.ms`
    - `tel.media_to_model.forward.ms`
    - transport ingress/egress stability counters

- `tel-conv-03-extended-call-stability`
  - Longer call run for drift, timeout, and degradation checks.
  - Key metrics:
    - error/timeouts by phase
    - turn latency drift over call duration

### 4) Measurement boundaries

#### Connection path boundary

- Start: channel/session initiation event
- End: transport/session ready for first conversational turn

#### Conversation path boundary

- Start: `t_turn_ingress_l2` (L2 transport ingress)
- End: final response boundary for the turn
- Key outputs:
  - `response.first_byte.ms` (TTFB)
  - `turn.end_to_end.ms`
  - segment views:
    - `all_turns`
    - `normal_turns`
    - `tool_involved_turns`

### 5) Threshold policy for AS-PERF-3-9

For each scenario, enforce:

- **Absolute thresholds**
  - Scenario-specific max bounds (p95/p99) for core latency metrics.
- **Relative regression thresholds**
  - Max allowed regression vs baseline version (v0.2.0).
- **Reliability thresholds**
  - Error rate and timeout caps.
- **Segment thresholds**
  - Evaluate normal and tool-involved segments independently.
- **Sample-size guard**
  - Mark segment/scenario `insufficient_sample` when below minimum sample.

Initial defaults should be conservative and tuned after baseline capture.

### 6) Baselines and comparison strategy

- Baseline source:
  - `v0.2.0` stored under:
    - `apps/askable/test-results/v0.3.0/perf/baselines/v0.2.0/`
- Comparison modes:
  - scenario-level metric diffs
  - variant-level aggregate diffs (website vs telephony)
  - segment-level diffs (normal vs tool-involved)

Every failed gate must include:

- metric name
- baseline value
- current value
- delta percent
- threshold exceeded

### 7) Output and reporting requirements

For each run:

- `metrics.json` and `metrics.csv` (machine-readable)
- `summary.md` with:
  - pass/fail verdict
  - top regressions
  - website summary
  - telephony summary
  - segmentation summary (normal/tool-involved)
- `comparisons/*.md` suitable for rlse-mgmt go/no-go reviews

### 8) Execution plan (local and CI)

Local:

- `npm --filter askable perf:run --suite website-regression-suite --version v0.3.0`
- `npm --filter askable perf:run --suite telephony-regression-suite --version v0.3.0`
- `npm --filter askable perf:compare --run <run-id> --baseline v0.2.0`

CI/release pipeline:

- Run both suites on schedule and release candidate builds.
- Persist artifacts in `apps/askable/test-results/v0.3.0/perf/`.
- Fail build on policy violations.
- Publish summary report for release sign-off.

### 9) Integration with release process

`AS-PERF-3-9` outputs feed v0.3.0 go/no-go criteria:

- no critical regressions on core connection/conversation metrics
- no critical reliability degradation (errors/timeouts)
- clear evidence for both channel variants

---

## Initial delivery checklist (AS-PERF-3-9)

- [x] Implement website scenario pack (`scripts/perf/scenarios/website-regression.ts`) and wire `website-regression-suite` in the runner.
- [x] Implement telephony scenario pack (`scripts/perf/scenarios/telephony-regression.ts`) and wire `telephony-regression-suite` in the runner.
- [x] Deterministic **stub** conversation streams (same schema as framework); HTTP probes use repeated samples for stable distributions.
- [ ] Define and tune scenario thresholds with baseline evidence (ops: capture baselines on staging after server is up).
- [ ] Generate first v0.2.0 baseline comparison report in CI or release prep.
- [x] Release-facing summary: `summary.md` per run + `comparisons/*.md` from `perf:compare` (extend rlse-mgmt template as needed).


