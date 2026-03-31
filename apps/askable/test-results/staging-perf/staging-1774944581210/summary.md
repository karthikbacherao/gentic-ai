# Staging load run staging-1774944581210

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **10**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **0/10**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 1818.0 | 5514.0 | 5514.0 | 2950.0 | 10 |
| ws.connect.ms | 3.0 | 54.5 | 54.9 | 15.2 | 10 |
| turn.first_response.ms | 3233.0 | 6261.4 | 6320.3 | 4013.5 | 17 |
| turn.end_to_end.ms | 10254.0 | 12706.4 | 12957.3 | 9933.4 | 17 |
