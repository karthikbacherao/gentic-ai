# Staging load run staging-1774948116226

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **1**
- Turns/session: **5**
- Concurrency: **2**
- Success sessions: **1/1**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5368.0 | 5368.0 | 5368.0 | 5368.0 | 1 |
| ws.connect.ms | 11.0 | 11.0 | 11.0 | 11.0 | 1 |
| turn.first_response.ms | 6582.0 | 7290.6 | 7418.1 | 6168.8 | 5 |
| turn.end_to_end.ms | 11636.0 | 13249.2 | 13441.0 | 11469.6 | 5 |
