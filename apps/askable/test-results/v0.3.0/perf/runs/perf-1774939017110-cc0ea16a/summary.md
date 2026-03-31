# Perf run perf-1774939017110-cc0ea16a

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:37:23.933Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2388 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1328.0 | 4221.5 | 4478.7 | 2387.7 | 3 |
| turn.end_to_end.ms | 1328.0 | 4221.5 | 4478.7 | 2387.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1328.0 | 4221.5 | 4478.7 | 2387.7 | 3 |
| turn.end_to_end.ms | 1328.0 | 4221.5 | 4478.7 | 2387.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1328.0 | 4221.5 | 4478.7 | 2387.7 | 3 |
| l1.api.entry_to_session_ready.ms | 1328.0 | 4219.7 | 4476.7 | 2387.0 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **7 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 14.7 | 15.7 | 7.0 | 3 |
| turn.end_to_end.ms | 3.0 | 14.7 | 15.7 | 7.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 14.7 | 15.7 | 7.0 | 3 |
| turn.end_to_end.ms | 3.0 | 14.7 | 15.7 | 7.0 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 3.0 | 14.7 | 15.7 | 7.0 | 3 |
| session.connection.setup.ms | 1291.0 | 1298.2 | 1298.8 | 1289.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1289.0 | 1302.5 | 1303.7 | 1293.3 | 3 |
| turn.end_to_end.ms | 1292.0 | 1305.5 | 1306.7 | 1296.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1289.0 | 1302.5 | 1303.7 | 1293.3 | 3 |
| turn.end_to_end.ms | 1292.0 | 1305.5 | 1306.7 | 1296.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1289.0 | 1302.5 | 1303.7 | 1293.3 | 3 |
| web.widget.session_init.ms | 1290.0 | 1302.6 | 1303.7 | 1293.7 | 3 |
| web.ws.connect.ms | 3.0 | 3.9 | 4.0 | 3.0 | 3 |
| session.connection.setup.ms | 1292.0 | 1305.5 | 1306.7 | 1296.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1285.0 | 1484.8 | 1512.9 | 1341.8 | 4 |
| turn.end_to_end.ms | 1287.5 | 1487.8 | 1515.9 | 1344.5 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1285.0 | 1484.8 | 1512.9 | 1341.8 | 4 |
| turn.end_to_end.ms | 1287.5 | 1487.8 | 1515.9 | 1344.5 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1285.0 | 1484.8 | 1512.9 | 1341.8 | 4 |
| web.widget.session_init.ms | 1285.0 | 1484.8 | 1512.9 | 1341.8 | 4 |
| web.ws.connect.ms | 3.0 | 3.0 | 3.0 | 2.8 | 4 |
| session.connection.setup.ms | 1287.5 | 1487.8 | 1515.9 | 1344.5 | 4 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 1298.0 | 1298.0 | 1291.6 | 5 |
| turn.end_to_end.ms | 1295.0 | 1300.8 | 1301.0 | 1293.8 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 1298.0 | 1298.0 | 1291.6 | 5 |
| turn.end_to_end.ms | 1295.0 | 1300.8 | 1301.0 | 1293.8 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1293.0 | 1298.0 | 1298.0 | 1291.6 | 5 |
| web.widget.session_init.ms | 1293.0 | 1298.8 | 1299.0 | 1291.8 | 5 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 5 |
| session.connection.setup.ms | 1295.0 | 1300.8 | 1301.0 | 1293.8 | 5 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
