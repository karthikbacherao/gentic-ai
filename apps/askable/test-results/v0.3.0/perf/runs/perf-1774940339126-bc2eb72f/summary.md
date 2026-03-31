# Perf run perf-1774940339126-bc2eb72f

- Suite: `website-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T06:59:24.422Z

## web-conn-01-voice-proxy-session-init (website)

- Status: **ok**

- Connection mean (samples): **2016 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1401.0 | 3067.8 | 3216.0 | 2016.3 | 3 |
| turn.end_to_end.ms | 1401.0 | 3067.8 | 3216.0 | 2016.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1401.0 | 3067.8 | 3216.0 | 2016.3 | 3 |
| turn.end_to_end.ms | 1401.0 | 3067.8 | 3216.0 | 2016.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.widget.session_init.ms | 1401.0 | 3067.8 | 3216.0 | 2016.3 | 3 |
| l1.api.entry_to_session_ready.ms | 1401.0 | 3066.9 | 3215.0 | 2016.0 | 3 |
| upstream.model.connect.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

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

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| web.ws.connect.ms | 3.0 | 8.4 | 8.9 | 5.0 | 3 |
| session.connection.setup.ms | 1268.0 | 1350.8 | 1358.2 | 1294.7 | 3 |
| upstream.model.connect.ms | 105.0 | 106.8 | 107.0 | 105.0 | 2 |

## web-conv-01-first-response-ttfb (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1257.0 | 1265.1 | 1265.8 | 1259.3 | 3 |
| turn.end_to_end.ms | 1259.0 | 1267.1 | 1267.8 | 1261.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1257.0 | 1265.1 | 1265.8 | 1259.3 | 3 |
| turn.end_to_end.ms | 1259.0 | 1267.1 | 1267.8 | 1261.3 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1257.0 | 1265.1 | 1265.8 | 1259.3 | 3 |
| web.widget.session_init.ms | 1257.0 | 1265.1 | 1265.8 | 1259.3 | 3 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 3 |
| session.connection.setup.ms | 1259.0 | 1267.1 | 1267.8 | 1261.3 | 3 |
| upstream.model.connect.ms | 113.5 | 121.2 | 121.8 | 113.5 | 2 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-02-turn-e2e-latency (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1256.5 | 1440.2 | 1465.6 | 1308.5 | 4 |
| turn.end_to_end.ms | 1259.0 | 1443.0 | 1468.6 | 1311.5 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1256.5 | 1440.2 | 1465.6 | 1308.5 | 4 |
| turn.end_to_end.ms | 1259.0 | 1443.0 | 1468.6 | 1311.5 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1256.5 | 1440.2 | 1465.6 | 1308.5 | 4 |
| web.widget.session_init.ms | 1257.0 | 1440.2 | 1465.6 | 1309.0 | 4 |
| web.ws.connect.ms | 2.5 | 3.0 | 3.0 | 2.5 | 4 |
| session.connection.setup.ms | 1259.0 | 1443.0 | 1468.6 | 1311.5 | 4 |
| upstream.model.connect.ms | 108.0 | 109.8 | 110.0 | 107.7 | 3 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## web-conv-03-tool-heavy-turns (website)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1256.0 | 1260.4 | 1260.9 | 1255.2 | 5 |
| turn.end_to_end.ms | 1258.0 | 1262.4 | 1262.9 | 1257.2 | 5 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1256.0 | 1260.4 | 1260.9 | 1255.2 | 5 |
| turn.end_to_end.ms | 1258.0 | 1262.4 | 1262.9 | 1257.2 | 5 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

### layer_metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| l1.api.entry_to_session_ready.ms | 1256.0 | 1260.4 | 1260.9 | 1255.2 | 5 |
| web.widget.session_init.ms | 1256.0 | 1260.4 | 1260.9 | 1255.2 | 5 |
| web.ws.connect.ms | 2.0 | 2.0 | 2.0 | 2.0 | 5 |
| session.connection.setup.ms | 1258.0 | 1262.4 | 1262.9 | 1257.2 | 5 |
| upstream.model.connect.ms | 114.5 | 117.5 | 117.9 | 115.0 | 4 |
| upstream.model.first_response.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
