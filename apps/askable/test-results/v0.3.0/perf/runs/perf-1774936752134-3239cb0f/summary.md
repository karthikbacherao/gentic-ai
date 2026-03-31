# Perf run perf-1774936752134-3239cb0f

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:59:32.489Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **3599 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3599.0 | 3599.0 | 3599.0 | 3599.0 | 1 |
| turn.end_to_end.ms | 3599.0 | 3599.0 | 3599.0 | 3599.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3599.0 | 3599.0 | 3599.0 | 3599.0 | 1 |
| turn.end_to_end.ms | 3599.0 | 3599.0 | 3599.0 | 3599.0 | 1 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 3599.0 | 3599.0 | 3599.0 | 3599.0 | 1 |
| l1.api.entry_to_session_ready.ms | 3598.0 | 3598.0 | 3598.0 | 3598.0 | 1 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **11 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |
| turn.end_to_end.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |
| turn.end_to_end.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |
| session.connection.setup.ms | 1275.0 | 1275.0 | 1275.0 | 1275.0 | 1 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1273.0 | 1274.8 | 1275.0 | 1271.7 | 3 |
| turn.end_to_end.ms | 1275.0 | 1281.3 | 1281.9 | 1275.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1273.0 | 1274.8 | 1275.0 | 1271.7 | 3 |
| turn.end_to_end.ms | 1275.0 | 1281.3 | 1281.9 | 1275.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1273.0 | 1274.8 | 1275.0 | 1271.7 | 3 |
| web.widget.session_init.ms | 1273.0 | 1274.8 | 1275.0 | 1271.7 | 3 |
| web.ws.connect.ms | 3.0 | 6.6 | 6.9 | 4.0 | 3 |
| session.connection.setup.ms | 1275.0 | 1281.3 | 1281.9 | 1275.7 | 3 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1261.0 | 1266.3 | 1266.8 | 1260.3 | 4 |
| turn.end_to_end.ms | 1263.5 | 1268.3 | 1268.8 | 1262.3 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1261.0 | 1266.3 | 1266.8 | 1260.3 | 4 |
| turn.end_to_end.ms | 1263.5 | 1268.3 | 1268.8 | 1262.3 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1261.0 | 1266.3 | 1266.8 | 1260.3 | 4 |
| web.widget.session_init.ms | 1261.0 | 1266.3 | 1266.8 | 1260.3 | 4 |
| web.ws.connect.ms | 2.0 | 2.8 | 3.0 | 2.0 | 4 |
| session.connection.setup.ms | 1263.5 | 1268.3 | 1268.8 | 1262.3 | 4 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1268.0 | 1441.0 | 1474.6 | 1309.2 | 5 |
| turn.end_to_end.ms | 1271.0 | 1443.8 | 1477.6 | 1311.6 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1268.0 | 1441.0 | 1474.6 | 1309.2 | 5 |
| turn.end_to_end.ms | 1271.0 | 1443.8 | 1477.6 | 1311.6 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1268.0 | 1441.0 | 1474.6 | 1309.2 | 5 |
| web.widget.session_init.ms | 1268.0 | 1441.0 | 1474.6 | 1309.4 | 5 |
| web.ws.connect.ms | 2.0 | 3.0 | 3.0 | 2.2 | 5 |
| session.connection.setup.ms | 1271.0 | 1443.8 | 1477.6 | 1311.6 | 5 |
