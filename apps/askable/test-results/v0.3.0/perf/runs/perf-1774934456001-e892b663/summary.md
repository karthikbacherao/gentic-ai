# Perf run perf-1774934456001-e892b663

- Suite: `telephony-regression-suite`
- Release: `v0.3.0`
- Created: 2026-03-31T05:21:01.427Z

- Tool overhead delta (mean tool turn e2e - mean normal): **323.29 ms**

## tel-conn-01-get-vapi-url (telephony)

- Status: **ok**

- Connection mean (samples): **1806 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 2682.6 | 2806.1 | 1806.3 | 3 |
| turn.end_to_end.ms | 1293.0 | 2682.6 | 2806.1 | 1806.3 | 3 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 1293.0 | 2682.6 | 2806.1 | 1806.3 | 3 |
| turn.end_to_end.ms | 1293.0 | 2682.6 | 2806.1 | 1806.3 | 3 |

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

- Connection mean (samples): **2034 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 215.3 | 360.9 | 386.6 | 236.3 | 12 |
| turn.end_to_end.ms | 486.2 | 885.0 | 886.8 | 543.3 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 213.7 | 223.7 | 226.1 | 210.8 | 10 |
| turn.end_to_end.ms | 469.1 | 538.7 | 541.3 | 474.9 | 10 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 363.8 | 390.0 | 392.4 | 363.8 | 2 |
| turn.end_to_end.ms | 885.2 | 887.0 | 887.2 | 885.2 | 2 |

## tel-conv-02-turn-e2e-latency (telephony)

- Status: **ok**

- Connection mean (samples): **2177 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 219.7 | 331.6 | 335.1 | 235.5 | 12 |
| turn.end_to_end.ms | 456.6 | 840.2 | 853.6 | 524.6 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 214.1 | 247.4 | 253.8 | 216.2 | 10 |
| turn.end_to_end.ms | 451.4 | 540.3 | 551.4 | 461.2 | 10 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 332.0 | 335.5 | 335.8 | 332.0 | 2 |
| turn.end_to_end.ms | 841.7 | 855.4 | 856.7 | 841.7 | 2 |

## tel-conv-03-extended-call-stability (telephony)

- Status: **ok**

- Connection mean (samples): **2186 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 241.8 | 386.0 | 394.8 | 255.2 | 24 |
| turn.end_to_end.ms | 535.5 | 866.7 | 900.8 | 559.8 | 24 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 237.3 | 259.3 | 259.6 | 229.7 | 20 |
| turn.end_to_end.ms | 533.8 | 557.1 | 557.6 | 505.9 | 20 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 385.9 | 395.7 | 397.1 | 382.5 | 4 |
| turn.end_to_end.ms | 828.8 | 902.6 | 905.4 | 829.2 | 4 |
