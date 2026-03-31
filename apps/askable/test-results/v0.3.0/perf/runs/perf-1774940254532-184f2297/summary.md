# Perf run perf-1774940254532-184f2297

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:58:01.259Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **1652 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1340.0 | 2204.0 | 2280.8 | 1651.7 | 3 |
| turn.end_to_end.ms | 1340.0 | 2204.0 | 2280.8 | 1651.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1340.0 | 2204.0 | 2280.8 | 1651.7 | 3 |
| turn.end_to_end.ms | 1340.0 | 2204.0 | 2280.8 | 1651.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1340.0 | 2204.0 | 2280.8 | 1651.7 | 3 |
| l1.api.entry_to_session_ready.ms | 1339.0 | 2203.0 | 2279.8 | 1650.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **6 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 4.0 | 9.4 | 9.9 | 5.7 | 3 |
| turn.end_to_end.ms | 4.0 | 9.4 | 9.9 | 5.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 4.0 | 9.4 | 9.9 | 5.7 | 3 |
| turn.end_to_end.ms | 4.0 | 9.4 | 9.9 | 5.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 4.0 | 9.4 | 9.9 | 5.7 | 3 |
| session.connection.setup.ms | 1256.0 | 1306.4 | 1310.9 | 1273.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1259.0 | 1278.8 | 1280.6 | 1262.0 | 3 |
| turn.end_to_end.ms | 1262.0 | 1281.8 | 1283.6 | 1264.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1259.0 | 1278.8 | 1280.6 | 1262.0 | 3 |
| turn.end_to_end.ms | 1262.0 | 1281.8 | 1283.6 | 1264.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1259.0 | 1278.8 | 1280.6 | 1262.0 | 3 |
| web.widget.session_init.ms | 1260.0 | 1278.9 | 1280.6 | 1262.3 | 3 |
| web.ws.connect.ms | 2.0 | 2.9 | 3.0 | 2.3 | 3 |
| session.connection.setup.ms | 1262.0 | 1281.8 | 1283.6 | 1264.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1249.5 | 1451.8 | 1479.9 | 1307.8 | 4 |
| turn.end_to_end.ms | 1252.5 | 1454.6 | 1482.9 | 1310.8 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1249.5 | 1451.8 | 1479.9 | 1307.8 | 4 |
| turn.end_to_end.ms | 1252.5 | 1454.6 | 1482.9 | 1310.8 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1249.5 | 1451.8 | 1479.9 | 1307.8 | 4 |
| web.widget.session_init.ms | 1250.0 | 1452.6 | 1480.9 | 1308.3 | 4 |
| web.ws.connect.ms | 2.5 | 3.0 | 3.0 | 2.5 | 4 |
| session.connection.setup.ms | 1252.5 | 1454.6 | 1482.9 | 1310.8 | 4 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1259.0 | 2893.6 | 3082.7 | 1769.6 | 5 |
| turn.end_to_end.ms | 1262.0 | 2895.4 | 3084.7 | 1771.6 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1259.0 | 2893.6 | 3082.7 | 1769.6 | 5 |
| turn.end_to_end.ms | 1262.0 | 2895.4 | 3084.7 | 1771.6 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1259.0 | 2893.6 | 3082.7 | 1769.6 | 5 |
| web.widget.session_init.ms | 1259.0 | 2893.6 | 3082.7 | 1769.6 | 5 |
| web.ws.connect.ms | 2.0 | 2.8 | 3.0 | 2.0 | 5 |
| session.connection.setup.ms | 1262.0 | 2895.4 | 3084.7 | 1771.6 | 5 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
