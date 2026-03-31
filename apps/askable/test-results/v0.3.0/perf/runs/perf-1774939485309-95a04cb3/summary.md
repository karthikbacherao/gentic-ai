# Perf run perf-1774939485309-95a04cb3

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:45:13.649Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2800 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |
| turn.end_to_end.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |
| turn.end_to_end.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1401.0 | 5253.9 | 5596.4 | 2799.7 | 3 |
| l1.api.entry_to_session_ready.ms | 1401.0 | 5253.0 | 5595.4 | 2799.3 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **5 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2.0 | 9.2 | 9.8 | 4.7 | 3 |
| turn.end_to_end.ms | 2.0 | 9.2 | 9.8 | 4.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2.0 | 9.2 | 9.8 | 4.7 | 3 |
| turn.end_to_end.ms | 2.0 | 9.2 | 9.8 | 4.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 2.0 | 9.2 | 9.8 | 4.7 | 3 |
| session.connection.setup.ms | 1353.0 | 1425.0 | 1431.4 | 1357.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1289.0 | 1357.4 | 1363.5 | 1314.3 | 3 |
| turn.end_to_end.ms | 1291.0 | 1359.4 | 1365.5 | 1316.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1289.0 | 1357.4 | 1363.5 | 1314.3 | 3 |
| turn.end_to_end.ms | 1291.0 | 1359.4 | 1365.5 | 1316.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1289.0 | 1357.4 | 1363.5 | 1314.3 | 3 |
| web.widget.session_init.ms | 1289.0 | 1357.4 | 1363.5 | 1314.3 | 3 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 3 |
| session.connection.setup.ms | 1291.0 | 1359.4 | 1365.5 | 1316.3 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1302.0 | 1485.8 | 1511.5 | 1352.8 | 4 |
| turn.end_to_end.ms | 1304.0 | 1489.4 | 1515.5 | 1355.5 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1302.0 | 1485.8 | 1511.5 | 1352.8 | 4 |
| turn.end_to_end.ms | 1304.0 | 1489.4 | 1515.5 | 1355.5 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1302.0 | 1485.8 | 1511.5 | 1352.8 | 4 |
| web.widget.session_init.ms | 1302.0 | 1486.6 | 1512.5 | 1353.0 | 4 |
| web.ws.connect.ms | 2.5 | 3.0 | 3.0 | 2.5 | 4 |
| session.connection.setup.ms | 1304.0 | 1489.4 | 1515.5 | 1355.5 | 4 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1286.0 | 1294.2 | 1295.6 | 1287.2 | 5 |
| turn.end_to_end.ms | 1288.0 | 1296.2 | 1297.6 | 1289.2 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1286.0 | 1294.2 | 1295.6 | 1287.2 | 5 |
| turn.end_to_end.ms | 1288.0 | 1296.2 | 1297.6 | 1289.2 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1286.0 | 1294.2 | 1295.6 | 1287.2 | 5 |
| web.widget.session_init.ms | 1286.0 | 1294.2 | 1295.6 | 1287.2 | 5 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 5 |
| session.connection.setup.ms | 1288.0 | 1296.2 | 1297.6 | 1289.2 | 5 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
