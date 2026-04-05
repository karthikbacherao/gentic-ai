# Staging load run staging-1775372590805

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 3304.0 | 3790.9 | 3834.2 | 3481.7 | 3 |
| ws.connect.ms | 15.0 | 39.3 | 41.5 | 19.3 | 3 |
| turn.first_response.ms | 6505.0 | 7794.1 | 7915.6 | 6438.3 | 15 |
| turn.end_to_end.ms | 11773.0 | 14853.5 | 16373.9 | 12198.9 | 15 |
