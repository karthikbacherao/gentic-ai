# Perf run perf-1774934170078-6fa19444

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:16:10.082Z

- Tool overhead delta (mean tool turn e2e - mean normal): **289.20 ms**

## web-conn-01-widget-session-init (website)

- Status: **ok**

- Note: SKIPPED: ASKABLE_PERF_SKIP_HTTP=1 (no HTTP probe; stub-only connection metrics).

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_normal_turns_

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conn-02-ws-connect (website)

- Status: **ok**

- Note: SKIPPED: set ASKABLE_PERF_WS_URL to measure WebSocket connect (e.g. wss://host/path).

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_normal_turns_

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

- Connection mean (samples): **361 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 185.1 | 305.1 | 311.8 | 196.2 | 12 |
| turn.end_to_end.ms | 443.2 | 698.2 | 701.6 | 473.1 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 177.0 | 207.1 | 209.4 | 174.3 | 10 |
| turn.end_to_end.ms | 438.7 | 479.8 | 491.3 | 428.0 | 10 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 305.9 | 312.7 | 313.3 | 305.9 | 2 |
| turn.end_to_end.ms | 698.6 | 702.0 | 702.3 | 698.6 | 2 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

- Connection mean (samples): **405 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 204.8 | 323.0 | 326.7 | 221.2 | 12 |
| turn.end_to_end.ms | 465.0 | 710.7 | 714.5 | 495.3 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 202.6 | 213.9 | 214.0 | 200.8 | 10 |
| turn.end_to_end.ms | 457.5 | 490.2 | 496.3 | 452.2 | 10 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 323.4 | 327.2 | 327.5 | 323.4 | 2 |
| turn.end_to_end.ms | 711.2 | 715.0 | 715.3 | 711.2 | 2 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

- Connection mean (samples): **517 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 203.7 | 320.3 | 326.2 | 229.4 | 12 |
| turn.end_to_end.ms | 486.4 | 770.0 | 815.3 | 564.2 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 162.9 | 208.5 | 214.2 | 171.9 | 7 |
| turn.end_to_end.ms | 458.6 | 488.4 | 490.9 | 443.7 | 7 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 309.6 | 325.0 | 327.1 | 309.9 | 5 |
| turn.end_to_end.ms | 717.7 | 806.0 | 822.5 | 732.9 | 5 |
