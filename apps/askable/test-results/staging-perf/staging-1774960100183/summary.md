# Staging load run staging-1774960100183

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 6566.0 | 6576.8 | 6577.8 | 6568.7 | 3 |
| ws.connect.ms | 48.0 | 48.0 | 48.0 | 36.0 | 3 |
| turn.first_response.ms | 6524.0 | 7842.3 | 7859.7 | 6365.3 | 15 |
| turn.end_to_end.ms | 12055.0 | 14203.6 | 14495.9 | 11964.3 | 15 |
