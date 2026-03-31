# Staging load run staging-1774959645333

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5668.0 | 5677.9 | 5678.8 | 5669.3 | 3 |
| ws.connect.ms | 60.0 | 60.9 | 61.0 | 49.0 | 3 |
| turn.first_response.ms | 6223.0 | 7921.3 | 8000.3 | 6375.9 | 15 |
| turn.end_to_end.ms | 10970.0 | 13958.7 | 14674.9 | 11285.2 | 15 |
