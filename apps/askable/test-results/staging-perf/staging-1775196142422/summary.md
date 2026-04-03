# Staging load run staging-1775196142422

- Base URL: `https://askable.gentic.in`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **2/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 9793.0 | 9856.0 | 9861.6 | 9801.7 | 3 |
| ws.connect.ms | 446.0 | 503.6 | 508.7 | 449.3 | 3 |
| turn.first_response.ms | 5273.5 | 6032.4 | 6108.9 | 5018.8 | 14 |
| turn.end_to_end.ms | 10197.5 | 11775.5 | 11914.3 | 10160.7 | 14 |
