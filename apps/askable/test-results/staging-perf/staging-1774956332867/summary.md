# Staging load run staging-1774956332867

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 3445.0 | 3446.8 | 3447.0 | 3445.3 | 3 |
| ws.connect.ms | 18.0 | 18.0 | 18.0 | 17.3 | 3 |
| turn.first_response.ms | 6604.0 | 7591.6 | 7794.3 | 5920.7 | 15 |
| turn.end_to_end.ms | 11359.0 | 12672.3 | 13372.9 | 10840.5 | 15 |
