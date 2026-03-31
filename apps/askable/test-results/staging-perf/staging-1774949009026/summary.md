# Staging load run staging-1774949009026

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **1**
- Turns/session: **5**
- Concurrency: **2**
- Success sessions: **1/1**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5101.0 | 5101.0 | 5101.0 | 5101.0 | 1 |
| ws.connect.ms | 16.0 | 16.0 | 16.0 | 16.0 | 1 |
| turn.first_response.ms | 6852.0 | 7485.6 | 7543.5 | 6475.4 | 5 |
| turn.end_to_end.ms | 11456.0 | 12510.2 | 12522.0 | 10829.0 | 5 |
