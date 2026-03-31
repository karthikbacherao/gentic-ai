# Staging load run staging-1774956033769

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 2561.0 | 2570.9 | 2571.8 | 2562.7 | 3 |
| ws.connect.ms | 16.0 | 17.8 | 18.0 | 16.3 | 3 |
| turn.first_response.ms | 5834.0 | 7626.5 | 7819.7 | 6063.8 | 15 |
| turn.end_to_end.ms | 11644.0 | 13101.8 | 13435.6 | 11219.4 | 15 |
