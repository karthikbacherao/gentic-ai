# E2E test plan — v0.2.0

Framework: Playwright (`playwright.config.ts`). Chromium. Dev server on port 3020 with `STARTER_DB_MODE=memory`.

Selectors must use CMS ids from `src/cms/starter.ts` (same pattern as Dashboard `#gentic-auth-*`).

| ID | Path | Assertion |
|----|------|-----------|
| ST-E2E-001 | `/` | After demo login, overview heading visible; health card visible |
| ST-E2E-002 | `/items` | Submit a unique title; row appears in `#starter-items-table` |
| ST-E2E-003 | `/api/health` | `request.get` returns `ok` |
| ST-E2E-004 | `/settings` | Switch dashboard → modern → classic → grayscale |
| ST-E2E-005 | `/`, `/app`, `/login` | Public `/` shows marketing; unauthenticated `/app` redirects to login |

Run: `npm run test:e2e`.

Do not add Stagehand/voice scenarios here; those belong to Askable.
