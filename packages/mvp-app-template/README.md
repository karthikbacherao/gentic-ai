# mvp-app-template

Minimal Next.js 15 App Router scaffold for **painted-door** experiment landings (waitlist, concierge disclosure, 3-question survey, event ingest).

Self-contained — no `@repo/ui` dependency so Gentic Studio / LaunchOS can copy or scaffold this package as a standalone repo.

## Structure

| Path | Purpose |
| --- | --- |
| `src/app/page.tsx` | Lists arms or redirects when there is only one |
| `src/app/e/[armId]/page.tsx` | Per-arm landing (hero, proof, CTA, waitlist, survey, FAQ) |
| `src/lib/config.ts` | Loads brief from env or `public/brief.json` |
| `src/lib/events.ts` | Client helper POSTs measurement events |
| `src/app/robots.ts` / `sitemap.ts` | SEO stubs driven by brief arms |

Copy `public/brief.example.json` → `public/brief.json` for local dev, or inject config at deploy time.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `EXPERIMENT_BRIEF_JSON` | One of brief sources | Full brief JSON string (typical in Vercel / agent build) |
| `EVENT_INGEST_URL` | Recommended | LaunchOS pretotyping events URL (server) |
| `NEXT_PUBLIC_EVENT_INGEST_URL` | Optional | Same URL for client-side `fetch` when not passed from server |
| `EXPERIMENT_INGEST_TOKEN` | Recommended | Bearer token for ingest (server) |
| `NEXT_PUBLIC_EXPERIMENT_INGEST_TOKEN` | Optional | Token available to client tracker |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base for sitemap (defaults to `VERCEL_URL` or `http://localhost:3040`) |

Brief precedence: `EXPERIMENT_BRIEF_JSON` → `public/brief.json` → `public/brief.example.json` (dev fallback only).

## Events (CR_High contract)

Client sends `POST` to `EVENT_INGEST_URL` with `Authorization: Bearer <EXPERIMENT_INGEST_TOKEN>`:

- `page_view`
- `cta_click`
- `email_submit`
- `survey_start`
- `survey_complete`

Payload includes `expId`, `icpId`, `hypId`, `armPath`, `utmCampaign`.

## Scripts

```bash
npm install
npm run dev      # http://localhost:3040
npm run build
npm run start
npm run typecheck
```

## Agent rules

Do **not** add product features beyond waitlist / concierge / survey. Use approved copy from the brief only.