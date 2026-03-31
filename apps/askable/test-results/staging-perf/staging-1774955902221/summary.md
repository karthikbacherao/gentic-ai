# Staging load run staging-1774955902221

- Base URL: `http://localhost:3000`
- Site ID: `askable-homepage`
- Sessions: **3**
- Turns/session: **5**
- Concurrency: **3**
- Success sessions: **3/3**

## Metrics

| Metric | p50 | p95 | p99 | mean | count |
|--------|-----|-----|-----|------|-------|
| session.init.ms | 5394.0 | 5394.0 | 5394.0 | 5393.3 | 3 |
| ws.connect.ms | 57.0 | 57.0 | 57.0 | 43.0 | 3 |
| turn.first_response.ms | 6692.0 | 7681.7 | 7714.7 | 6324.3 | 15 |
| turn.end_to_end.ms | 11306.0 | 12855.2 | 13081.4 | 11184.1 | 15 |
