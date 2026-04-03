# Staging load run staging-1775210245073

- Base URL: `https://askable.gentic.in`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **2/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 1700.0 | 1863.8 | 1878.4 | 1754.7 | 3 |
| ws.connect.ms | 379.0 | 388.0 | 388.8 | 377.7 | 3 |
| turn.first_response.ms | 5238.0 | 6020.3 | 6218.5 | 4965.2 | 14 |
| turn.end_to_end.ms | 10019.0 | 12753.4 | 12984.3 | 10175.8 | 14 |
