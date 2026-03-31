# Perf run perf-1774934900918-b34e5ea8

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:28:28.721Z

## web-conn-01-widget-session-init (website)

- Status: **ok**

- Connection mean (samples): **3742 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3742.0 | 3742.0 | 3742.0 | 3742.0 | 1 |
| turn.end_to_end.ms | 3742.0 | 3742.0 | 3742.0 | 3742.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3742.0 | 3742.0 | 3742.0 | 3742.0 | 1 |
| turn.end_to_end.ms | 3742.0 | 3742.0 | 3742.0 | 3742.0 | 1 |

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

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 224.0 | 2001.5 | 2159.5 | 877.3 | 3 |
| turn.end_to_end.ms | 224.0 | 2001.5 | 2159.5 | 877.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 224.0 | 2001.5 | 2159.5 | 877.3 | 3 |
| turn.end_to_end.ms | 224.0 | 2001.5 | 2159.5 | 877.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 151.5 | 190.9 | 192.6 | 154.0 | 4 |
| turn.end_to_end.ms | 151.5 | 190.9 | 192.6 | 154.0 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 151.5 | 190.9 | 192.6 | 154.0 | 4 |
| turn.end_to_end.ms | 151.5 | 190.9 | 192.6 | 154.0 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 167.0 | 191.8 | 195.2 | 161.2 | 5 |
| turn.end_to_end.ms | 168.0 | 191.8 | 195.2 | 161.4 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 167.0 | 191.8 | 195.2 | 161.2 | 5 |
| turn.end_to_end.ms | 168.0 | 191.8 | 195.2 | 161.4 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_
