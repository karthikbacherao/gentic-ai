# Perf run perf-1774935468377-009efff5

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:38:07.110Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **1896 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1896.0 | 1896.0 | 1896.0 | 1896.0 | 1 |
| turn.end_to_end.ms | 1896.0 | 1896.0 | 1896.0 | 1896.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1896.0 | 1896.0 | 1896.0 | 1896.0 | 1 |
| turn.end_to_end.ms | 1896.0 | 1896.0 | 1896.0 | 1896.0 | 1 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **9 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 9.0 | 9.0 | 9.0 | 9.0 | 1 |
| turn.end_to_end.ms | 9.0 | 9.0 | 9.0 | 9.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 9.0 | 9.0 | 9.0 | 9.0 | 1 |
| turn.end_to_end.ms | 9.0 | 9.0 | 9.0 | 9.0 | 1 |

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
| response.first_byte.ms | 1265.0 | 1274.0 | 1274.8 | 1266.7 | 3 |
| turn.end_to_end.ms | 1268.0 | 1277.0 | 1277.8 | 1269.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1265.0 | 1274.0 | 1274.8 | 1266.7 | 3 |
| turn.end_to_end.ms | 1268.0 | 1277.0 | 1277.8 | 1269.7 | 3 |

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
| response.first_byte.ms | 1269.0 | 1310.5 | 1315.7 | 1278.8 | 4 |
| turn.end_to_end.ms | 1272.0 | 1313.5 | 1318.7 | 1281.8 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1269.0 | 1310.5 | 1315.7 | 1278.8 | 4 |
| turn.end_to_end.ms | 1272.0 | 1313.5 | 1318.7 | 1281.8 | 4 |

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
| response.first_byte.ms | 1262.0 | 1434.0 | 1468.4 | 1302.6 | 5 |
| turn.end_to_end.ms | 1264.0 | 1436.2 | 1470.4 | 1305.4 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1262.0 | 1434.0 | 1468.4 | 1302.6 | 5 |
| turn.end_to_end.ms | 1264.0 | 1436.2 | 1470.4 | 1305.4 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_
