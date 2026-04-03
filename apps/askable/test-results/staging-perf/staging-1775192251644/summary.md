# Staging load run staging-1775192251644

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 2283.0 | 2285.7 | 2285.9 | 2284.0 | 3 |
| ws.connect.ms | 279.0 | 282.6 | 282.9 | 244.0 | 3 |
| turn.first_response.ms | 6113.0 | 7398.7 | 7582.9 | 6065.7 | 15 |
| turn.end_to_end.ms | 10785.0 | 15450.6 | 15479.7 | 11677.3 | 15 |
