# Perf run perf-1774935644607-7f22a49b

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:41:10.776Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **1835 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1366.0 | 2646.7 | 2760.5 | 1835.0 | 3 |
| turn.end_to_end.ms | 1366.0 | 2646.7 | 2760.5 | 1835.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1366.0 | 2646.7 | 2760.5 | 1835.0 | 3 |
| turn.end_to_end.ms | 1366.0 | 2646.7 | 2760.5 | 1835.0 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **5 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 8.4 | 8.9 | 5.0 | 3 |
| turn.end_to_end.ms | 3.0 | 8.4 | 8.9 | 5.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 8.4 | 8.9 | 5.0 | 3 |
| turn.end_to_end.ms | 3.0 | 8.4 | 8.9 | 5.0 | 3 |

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
| response.first_byte.ms | 1340.0 | 1352.6 | 1353.7 | 1341.3 | 3 |
| turn.end_to_end.ms | 1342.0 | 1356.4 | 1357.7 | 1344.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1340.0 | 1352.6 | 1353.7 | 1341.3 | 3 |
| turn.end_to_end.ms | 1342.0 | 1356.4 | 1357.7 | 1344.3 | 3 |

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
| response.first_byte.ms | 1356.5 | 1570.5 | 1600.5 | 1418.8 | 4 |
| turn.end_to_end.ms | 1361.0 | 1573.5 | 1603.5 | 1422.3 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1356.5 | 1570.5 | 1600.5 | 1418.8 | 4 |
| turn.end_to_end.ms | 1361.0 | 1573.5 | 1603.5 | 1422.3 | 4 |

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
| response.first_byte.ms | 1354.0 | 1390.4 | 1395.7 | 1362.0 | 5 |
| turn.end_to_end.ms | 1356.0 | 1392.6 | 1397.7 | 1364.2 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1354.0 | 1390.4 | 1395.7 | 1362.0 | 5 |
| turn.end_to_end.ms | 1356.0 | 1392.6 | 1397.7 | 1364.2 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_
