# Staging load run staging-1774954268255

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 7239.0 | 7248.0 | 7248.8 | 7240.7 | 3 |
| ws.connect.ms | 51.0 | 51.9 | 52.0 | 39.0 | 3 |
| turn.first_response.ms | 6061.0 | 7707.4 | 7751.1 | 5489.1 | 15 |
| turn.end_to_end.ms | 10963.0 | 14488.8 | 15186.6 | 10919.9 | 15 |
