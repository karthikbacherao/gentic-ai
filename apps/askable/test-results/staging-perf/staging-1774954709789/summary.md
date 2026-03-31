# Staging load run staging-1774954709789

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5369.0 | 5378.0 | 5378.8 | 5370.7 | 3 |
| ws.connect.ms | 45.0 | 45.9 | 46.0 | 34.7 | 3 |
| turn.first_response.ms | 6676.0 | 8067.7 | 8274.3 | 6404.9 | 15 |
| turn.end_to_end.ms | 12068.0 | 13346.0 | 13346.0 | 11583.5 | 15 |
