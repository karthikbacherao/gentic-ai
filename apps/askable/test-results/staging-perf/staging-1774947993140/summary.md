# Staging load run staging-1774947993140

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **1**
- Turns/session: **5**
- Concurrency: **2**
- Success sessions: **1/1**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5238.0 | 5238.0 | 5238.0 | 5238.0 | 1 |
| ws.connect.ms | 7.0 | 7.0 | 7.0 | 7.0 | 1 |
| turn.first_response.ms | 6398.0 | 7037.6 | 7141.9 | 6226.2 | 5 |
| turn.end_to_end.ms | 11485.0 | 13254.6 | 13292.5 | 11478.4 | 5 |
