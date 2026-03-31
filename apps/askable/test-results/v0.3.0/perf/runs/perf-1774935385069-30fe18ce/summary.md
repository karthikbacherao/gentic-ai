# Perf run perf-1774935385069-30fe18ce

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:36:43.606Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **1768 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1768.0 | 1768.0 | 1768.0 | 1768.0 | 1 |
| turn.end_to_end.ms | 1768.0 | 1768.0 | 1768.0 | 1768.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1768.0 | 1768.0 | 1768.0 | 1768.0 | 1 |
| turn.end_to_end.ms | 1768.0 | 1768.0 | 1768.0 | 1768.0 | 1 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **15 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 15.0 | 15.0 | 15.0 | 15.0 | 1 |
| turn.end_to_end.ms | 15.0 | 15.0 | 15.0 | 15.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 15.0 | 15.0 | 15.0 | 15.0 | 1 |
| turn.end_to_end.ms | 15.0 | 15.0 | 15.0 | 15.0 | 1 |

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
| response.first_byte.ms | 1259.0 | 1262.6 | 1262.9 | 1259.7 | 3 |
| turn.end_to_end.ms | 1261.0 | 1264.6 | 1264.9 | 1262.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1259.0 | 1262.6 | 1262.9 | 1259.7 | 3 |
| turn.end_to_end.ms | 1261.0 | 1264.6 | 1264.9 | 1262.0 | 3 |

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
| response.first_byte.ms | 1256.5 | 1262.7 | 1262.9 | 1255.5 | 4 |
| turn.end_to_end.ms | 1258.5 | 1264.7 | 1264.9 | 1257.5 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1256.5 | 1262.7 | 1262.9 | 1255.5 | 4 |
| turn.end_to_end.ms | 1258.5 | 1264.7 | 1264.9 | 1257.5 | 4 |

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
| response.first_byte.ms | 1263.0 | 1478.8 | 1506.2 | 1323.8 | 5 |
| turn.end_to_end.ms | 1265.0 | 1483.4 | 1511.1 | 1326.6 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1263.0 | 1478.8 | 1506.2 | 1323.8 | 5 |
| turn.end_to_end.ms | 1265.0 | 1483.4 | 1511.1 | 1326.6 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_
