# Perf run perf-1774939972832-13bcdece

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:53:21.259Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2632 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1346.0 | 4845.2 | 5156.2 | 2632.3 | 3 |
| turn.end_to_end.ms | 1346.0 | 4845.2 | 5156.2 | 2632.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1346.0 | 4845.2 | 5156.2 | 2632.3 | 3 |
| turn.end_to_end.ms | 1346.0 | 4845.2 | 5156.2 | 2632.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1346.0 | 4845.2 | 5156.2 | 2632.3 | 3 |
| l1.api.entry_to_session_ready.ms | 1346.0 | 4843.4 | 5154.3 | 2631.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conn-02-ws-connect (website)

- Status: **ok**

- Connection mean (samples): **6 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2.0 | 12.8 | 13.8 | 6.0 | 3 |
| turn.end_to_end.ms | 2.0 | 12.8 | 13.8 | 6.0 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2.0 | 12.8 | 13.8 | 6.0 | 3 |
| turn.end_to_end.ms | 2.0 | 12.8 | 13.8 | 6.0 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 2.0 | 12.8 | 13.8 | 6.0 | 3 |
| session.connection.setup.ms | 1390.0 | 1463.8 | 1470.4 | 1391.3 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1331.0 | 1375.1 | 1379.0 | 1340.0 | 3 |
| turn.end_to_end.ms | 1333.0 | 1377.1 | 1381.0 | 1342.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1331.0 | 1375.1 | 1379.0 | 1340.0 | 3 |
| turn.end_to_end.ms | 1333.0 | 1377.1 | 1381.0 | 1342.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1331.0 | 1375.1 | 1379.0 | 1340.0 | 3 |
| web.widget.session_init.ms | 1331.0 | 1375.1 | 1379.0 | 1340.3 | 3 |
| web.ws.connect.ms | 2.0 | 2.9 | 3.0 | 2.3 | 3 |
| session.connection.setup.ms | 1333.0 | 1377.1 | 1381.0 | 1342.7 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1392.5 | 1585.0 | 1604.2 | 1424.3 | 4 |
| turn.end_to_end.ms | 1394.5 | 1587.0 | 1606.2 | 1426.3 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1392.5 | 1585.0 | 1604.2 | 1424.3 | 4 |
| turn.end_to_end.ms | 1394.5 | 1587.0 | 1606.2 | 1426.3 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1392.5 | 1585.0 | 1604.2 | 1424.3 | 4 |
| web.widget.session_init.ms | 1392.5 | 1585.0 | 1604.2 | 1424.3 | 4 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 4 |
| session.connection.setup.ms | 1394.5 | 1587.0 | 1606.2 | 1426.3 | 4 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1314.0 | 1318.0 | 1318.8 | 1312.8 | 5 |
| turn.end_to_end.ms | 1316.0 | 1320.2 | 1320.8 | 1315.0 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1314.0 | 1318.0 | 1318.8 | 1312.8 | 5 |
| turn.end_to_end.ms | 1316.0 | 1320.2 | 1320.8 | 1315.0 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1314.0 | 1318.0 | 1318.8 | 1312.8 | 5 |
| web.widget.session_init.ms | 1314.0 | 1318.2 | 1318.8 | 1313.0 | 5 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 5 |
| session.connection.setup.ms | 1316.0 | 1320.2 | 1320.8 | 1315.0 | 5 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
