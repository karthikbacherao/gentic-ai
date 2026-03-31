# Staging load run staging-1774959260737

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 6123.0 | 6128.4 | 6128.9 | 6124.3 | 3 |
| ws.connect.ms | 70.0 | 70.0 | 70.0 | 55.0 | 3 |
| turn.first_response.ms | 6482.0 | 8177.4 | 8355.5 | 6577.6 | 15 |
| turn.end_to_end.ms | 11155.0 | 16602.0 | 17374.8 | 11948.3 | 15 |
