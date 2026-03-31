# Perf run perf-1774934916535-ab4e535a

- Suite: `telephony-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:28:41.401Z

## tel-conn-01-get-vapi-url (telephony)

- Status: **ok**

- Connection mean (samples): **2470 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2470.0 | 2470.0 | 2470.0 | 2470.0 | 1 |
| turn.end_to_end.ms | 2470.0 | 2470.0 | 2470.0 | 2470.0 | 1 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 2470.0 | 2470.0 | 2470.0 | 2470.0 | 1 |
| turn.end_to_end.ms | 2470.0 | 2470.0 | 2470.0 | 2470.0 | 1 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## tel-conn-02-ws-upgrade-and-ready (telephony)

- Status: **ok**

- Note: SKIPPED: set ASKABLE_PERF_EXOTEL_WS_URL to measure telephony WS connect (e.g. wss URL from get-vapi-url response in a real integration).

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_normal_turns_

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## tel-conv-01-first-agent-audio (telephony)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 156.0 | 233.4 | 240.3 | 177.3 | 3 |
| turn.end_to_end.ms | 156.0 | 234.3 | 241.3 | 177.7 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 156.0 | 233.4 | 240.3 | 177.3 | 3 |
| turn.end_to_end.ms | 156.0 | 234.3 | 241.3 | 177.7 | 3 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## tel-conv-02-turn-e2e-latency (telephony)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 169.0 | 184.4 | 186.5 | 162.3 | 4 |
| turn.end_to_end.ms | 169.0 | 184.4 | 186.5 | 162.3 | 4 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 169.0 | 184.4 | 186.5 | 162.3 | 4 |
| turn.end_to_end.ms | 169.0 | 184.4 | 186.5 | 162.3 | 4 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_

## tel-conv-03-extended-call-stability (telephony)

- Status: **ok**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 150.5 | 179.6 | 185.5 | 150.9 | 8 |
| turn.end_to_end.ms | 151.0 | 179.6 | 185.5 | 151.0 | 8 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 150.5 | 179.6 | 185.5 | 150.9 | 8 |
| turn.end_to_end.ms | 151.0 | 179.6 | 185.5 | 151.0 | 8 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| turn.end_to_end.ms | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

_Note: no_tool_turns_
