# Staging load run staging-1774954974852

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5147.0 | 5158.7 | 5159.7 | 5149.7 | 3 |
| ws.connect.ms | 45.0 | 45.9 | 46.0 | 34.7 | 3 |
| turn.first_response.ms | 6528.0 | 7620.8 | 7904.2 | 6248.5 | 15 |
| turn.end_to_end.ms | 11534.0 | 13526.5 | 14750.1 | 11690.9 | 15 |
