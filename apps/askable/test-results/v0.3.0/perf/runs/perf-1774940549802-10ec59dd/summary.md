# Perf run perf-1774940549802-10ec59dd

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T07:02:53.728Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **1579 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 2099.4 | 2171.1 | 1579.3 | 3 |
| turn.end_to_end.ms | 1293.0 | 2099.4 | 2171.1 | 1579.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 2099.4 | 2171.1 | 1579.3 | 3 |
| turn.end_to_end.ms | 1293.0 | 2099.4 | 2171.1 | 1579.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1293.0 | 2099.4 | 2171.1 | 1579.3 | 3 |
| l1.api.entry_to_session_ready.ms | 1293.0 | 2098.5 | 2170.1 | 1579.0 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **5 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 11.1 | 11.8 | 5.3 | 3 |
| turn.end_to_end.ms | 3.0 | 11.1 | 11.8 | 5.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 3.0 | 11.1 | 11.8 | 5.3 | 3 |
| turn.end_to_end.ms | 3.0 | 11.1 | 11.8 | 5.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 3.0 | 11.1 | 11.8 | 5.3 | 3 |
| session.connection.setup.ms | 1236.0 | 1262.1 | 1264.4 | 1245.0 | 3 |
| upstream.model.connect.ms | 121.5 | 125.5 | 125.9 | 121.5 | 2 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1236.0 | 1253.1 | 1254.6 | 1241.3 | 3 |
| turn.end_to_end.ms | 1240.0 | 1255.3 | 1256.7 | 1244.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1236.0 | 1253.1 | 1254.6 | 1241.3 | 3 |
| turn.end_to_end.ms | 1240.0 | 1255.3 | 1256.7 | 1244.0 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1236.0 | 1253.1 | 1254.6 | 1241.3 | 3 |
| web.widget.session_init.ms | 1237.0 | 1253.2 | 1254.6 | 1241.7 | 3 |
| web.ws.connect.ms | 2.0 | 2.9 | 3.0 | 2.3 | 3 |
| session.connection.setup.ms | 1240.0 | 1255.3 | 1256.7 | 1244.0 | 3 |
| upstream.model.connect.ms | 115.0 | 119.5 | 119.9 | 115.0 | 2 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1235.0 | 1413.1 | 1437.8 | 1285.5 | 4 |
| turn.end_to_end.ms | 1237.5 | 1415.3 | 1439.8 | 1287.8 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1235.0 | 1413.1 | 1437.8 | 1285.5 | 4 |
| turn.end_to_end.ms | 1237.5 | 1415.3 | 1439.8 | 1287.8 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1235.0 | 1413.1 | 1437.8 | 1285.5 | 4 |
| web.widget.session_init.ms | 1235.0 | 1413.1 | 1437.8 | 1285.5 | 4 |
| web.ws.connect.ms | 2.0 | 2.8 | 3.0 | 2.3 | 4 |
| session.connection.setup.ms | 1237.5 | 1415.3 | 1439.8 | 1287.8 | 4 |
| upstream.model.connect.ms | 112.0 | 125.5 | 126.7 | 115.0 | 3 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1253.0 | 1468.2 | 1508.8 | 1300.8 | 5 |
| turn.end_to_end.ms | 1255.0 | 1471.0 | 1511.8 | 1303.0 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1253.0 | 1468.2 | 1508.8 | 1300.8 | 5 |
| turn.end_to_end.ms | 1255.0 | 1471.0 | 1511.8 | 1303.0 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1253.0 | 1468.2 | 1508.8 | 1300.8 | 5 |
| web.widget.session_init.ms | 1253.0 | 1469.0 | 1509.8 | 1301.0 | 5 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 5 |
| session.connection.setup.ms | 1255.0 | 1471.0 | 1511.8 | 1303.0 | 5 |
| upstream.model.connect.ms | 116.5 | 118.8 | 119.0 | 115.3 | 4 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
