# Perf run perf-1774939747102-e35783fa

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:49:34.071Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2539 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1357.0 | 4618.6 | 4908.5 | 2538.7 | 3 |
| turn.end_to_end.ms | 1357.0 | 4618.6 | 4908.5 | 2538.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1357.0 | 4618.6 | 4908.5 | 2538.7 | 3 |
| turn.end_to_end.ms | 1357.0 | 4618.6 | 4908.5 | 2538.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1357.0 | 4618.6 | 4908.5 | 2538.7 | 3 |
| l1.api.entry_to_session_ready.ms | 1357.0 | 4616.8 | 4906.6 | 2538.0 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **9 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 7.0 | 15.1 | 15.8 | 8.7 | 3 |
| turn.end_to_end.ms | 7.0 | 15.1 | 15.8 | 8.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 7.0 | 15.1 | 15.8 | 8.7 | 3 |
| turn.end_to_end.ms | 7.0 | 15.1 | 15.8 | 8.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 7.0 | 15.1 | 15.8 | 8.7 | 3 |
| session.connection.setup.ms | 1300.0 | 1318.9 | 1320.6 | 1304.0 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1264.0 | 1267.6 | 1267.9 | 1265.3 | 3 |
| turn.end_to_end.ms | 1266.0 | 1270.5 | 1270.9 | 1267.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1264.0 | 1267.6 | 1267.9 | 1265.3 | 3 |
| turn.end_to_end.ms | 1266.0 | 1270.5 | 1270.9 | 1267.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1264.0 | 1267.6 | 1267.9 | 1265.3 | 3 |
| web.widget.session_init.ms | 1264.0 | 1267.6 | 1267.9 | 1265.3 | 3 |
| web.ws.connect.ms | 2.0 | 2.9 | 3.0 | 2.3 | 3 |
| session.connection.setup.ms | 1266.0 | 1270.5 | 1270.9 | 1267.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1254.0 | 1455.6 | 1483.9 | 1311.5 | 4 |
| turn.end_to_end.ms | 1255.5 | 1458.4 | 1486.9 | 1313.5 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1254.0 | 1455.6 | 1483.9 | 1311.5 | 4 |
| turn.end_to_end.ms | 1255.5 | 1458.4 | 1486.9 | 1313.5 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1254.0 | 1455.6 | 1483.9 | 1311.5 | 4 |
| web.widget.session_init.ms | 1254.0 | 1455.6 | 1483.9 | 1311.8 | 4 |
| web.ws.connect.ms | 1.5 | 2.8 | 3.0 | 1.8 | 4 |
| session.connection.setup.ms | 1255.5 | 1458.4 | 1486.9 | 1313.5 | 4 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1263.0 | 1271.2 | 1272.6 | 1262.0 | 5 |
| turn.end_to_end.ms | 1265.0 | 1273.4 | 1274.7 | 1264.4 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1263.0 | 1271.2 | 1272.6 | 1262.0 | 5 |
| turn.end_to_end.ms | 1265.0 | 1273.4 | 1274.7 | 1264.4 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1263.0 | 1271.2 | 1272.6 | 1262.0 | 5 |
| web.widget.session_init.ms | 1263.0 | 1271.2 | 1272.6 | 1262.0 | 5 |
| web.ws.connect.ms | 2.0 | 3.0 | 3.0 | 2.4 | 5 |
| session.connection.setup.ms | 1265.0 | 1273.4 | 1274.7 | 1264.4 | 5 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
