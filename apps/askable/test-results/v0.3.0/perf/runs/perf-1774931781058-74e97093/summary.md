# Perf run perf-1774931781058-74e97093

- Suite: `website`
- Release: `v0.3.0`
- Created: 2026-03-31T04:36:21.061Z

- Tool overhead delta (mean tool turn e2e - mean normal): **323.40 ms**

## stub-website-multi-turn (website)

- Connection sample (stub): **387 ms**

### all_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 187.7 | 338.0 | 347.0 | 208.4 | 12 |
| turn.end_to_end.ms | 432.1 | 724.3 | 757.3 | 458.6 | 12 |

### normal_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 183.7 | 209.5 | 210.4 | 182.3 | 10 |
| turn.end_to_end.ms | 418.0 | 455.1 | 458.5 | 404.7 | 10 |

### tool_involved_turns

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| response.first_byte.ms | 339.0 | 348.2 | 349.0 | 339.0 | 2 |
| turn.end_to_end.ms | 728.1 | 761.8 | 764.8 | 728.1 | 2 |
