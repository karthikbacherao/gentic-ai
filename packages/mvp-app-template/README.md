# mvp-app-template

Minimal Next.js 15 App Router scaffold for **painted-door** experiment landings (multi-section waitlist, concierge disclosure, 3-question survey, event ingest).

Self-contained — no `@repo/ui` dependency so Gentic Studio / LaunchOS can copy or scaffold this package as a standalone repo.

## Stack

- **MUI** (`@mui/material`) for UI
- Root layout uses **`AppRouterCacheProvider`** from `@mui/material-nextjs/v15-appRouter` (same pattern as `gentic-starter`) + `ThemeProvider` + `CssBaseline`
- Forms use **visible labels** (`InputLabel` + `OutlinedInput` / helper text) — placeholders are hints only

## Structure

| Path | Purpose |
| --- | --- |
| `src/app/layout.tsx` | App Router root + MUI providers |
| `src/components/AppProviders.tsx` | `AppRouterCacheProvider` + theme |
| `src/app/page.tsx` | Lists arms or redirects when there is only one |
| `src/app/e/[armId]/page.tsx` | Per-arm landing |
| `src/components/ArmLandingClient.tsx` | AppBar + gradient hero/visual + flexible middle sections + waitlist CTA + FAQ + footer |
| `src/components/LandingChrome.tsx` | Sticky AppBar (primary CTA) + footer with Build with Gentic AI |
| `src/components/HeroVisual.tsx` | Deterministic abstract visual from product name / copy |
| `src/lib/config.ts` | Loads brief from env or `public/brief.json` |
| `src/lib/sections.ts` | Resolves `copy.sections` or derives them from brief fields |
| `src/lib/events.ts` | Client helper POSTs measurement events |
| `src/app/robots.ts` / `sitemap.ts` | SEO stubs driven by brief arms |

Copy `public/brief.example.json` → `public/brief.json` for local dev, or inject config at deploy time.

Optional brief fields:

- `productContext` — product name, problem, audience, value props (fed to the Cloud Agent prompt)
- `arms[].copy.sections` — up to 5 `{ key, title, body?, bullets? }` blocks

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

Canonical ingest body (LaunchOS `/api/pretotyping/events`):

```json
{
  "event": "email_submit",
  "expId": "EXP-…",
  "icpId": "ICP-…",
  "hypId": "HYP-…",
  "anonId": "<localStorage uuid>",
  "path": "/e/…",
  "utm": { "campaign": "exp-…" },
  "email": "you@company.com"
}
```

The client also sends `armPath` / `utmCampaign` aliases; LaunchOS normalizes them.

## Scripts

```bash
npm install
npm run dev      # http://localhost:3040
npm run build
npm run start
npm run typecheck
```

## Agent rules

Expand into a full multi-section landing using MUI + App Router cache. Keep the AppBar primary CTA, gradient hero + `HeroVisual`, a single waitlist CTA block, and the **Build with Gentic AI** footer. Do **not** add product features beyond waitlist / concierge / survey. Use approved copy + `productContext` from the brief. Persist expanded copy in `copy.sections` (hero / problem / solution / features / audience / waitlist / faq as needed).
