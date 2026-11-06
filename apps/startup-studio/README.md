# Startup Studio — LaunchOS landing page

Experimentation landing page for **LaunchOS by Gentic AI**, used to validate founder demand before building the full product.

## Stack

- Next.js App Router + TypeScript + MUI
- Dedicated Postgres schema `gentic_startup_studio` (app-owned Prisma)
- CMS copy in `src/cms/launchos.ts`
- Waitlist + anonymous funnel analytics APIs

## Environment files

Use the Askable-style cascade (Next.js loads these automatically):

| File | Used by |
| --- | --- |
| `.env.development` | `npm run dev`, local `db:*` (default `APP_ENV`) |
| `.env.production` | `next build` / Cloud Run / `npm run deploy` / `env:update` |
| `.env.test` | tests (`NODE_ENV=test`) |
| `env/*.env.sample` | committed templates |

```bash
cd apps/startup-studio
npm run env:init          # copies samples → .env.development|production|test
# edit .env.development / .env.production with real DATABASE_URL values
```

Scripts load via `scripts/load-env.mjs`: `.env` → `.env.{APP_ENV}` → `.env.local` → `.env.{APP_ENV}.local`.

## Commands

```bash
cd apps/startup-studio
npm run env:init
npm install
npm run db:generate
# optional when DATABASE_URL is set in .env.development:
# npm run db:migrate && npm run db:seed
npm run dev   # http://localhost:3040
```

Default DB mode is `memory`. Set `STARTUP_STUDIO_DB_MODE=prisma` plus `DATABASE_URL` / `DIRECT_URL` to persist waitlist/events.

If `db:migrate` is blocked by an unrelated failed migration in the shared `_prisma_migrations` table:

```bash
npm run db:push && npm run db:seed
```

## Deploy + update env (Cloud Run)

```bash
# From apps/startup-studio — pushes .env.production to Cloud Run, then builds/deploys
npm run env:update:dry    # preview keys (node allowlist)
npm run env:update        # gcloud --flags-file YAML from .env.production (same as askable-dash-update-env)
npm run deploy            # env:update + cloud-run build/deploy
npm run deploy:skip-env   # image only (reuse existing Cloud Run env)

# From repo root / shell (source once in ~/.zshrc)
source scripts/deploy/gcdep.sh
startup-studio-update-env   # alias: launchos-update-env
askable-dash-update-env     # dashboard-app (same flags-file pattern)
gcdep-startup-studio        # build+deploy alias: gcdep-launchos

./scripts/deploy/cloud-run.sh startup-studio
./scripts/deploy/startup-studio-cloud-run.sh
```

Required production keys (also audited via `npm run env:audit -- --app startup-studio`):

- `DATABASE_URL`, `DIRECT_URL`
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_TENANT_ID`
- `STARTUP_STUDIO_DB_MODE=prisma`, `STARTUP_STUDIO_PG_SCHEMA=gentic_startup_studio`

## Measurable signals

| Signal | Source |
| --- | --- |
| Landing views | `POST /api/events` `page_view` |
| CTA clicks | `cta_click` events |
| Email captures | `waitlist` rows + `email_submit` |
| Qualifier completion | survey fields on `waitlist` + `survey_complete` |
| ICP mix | `background` / `stage` / `bottleneck` distribution |

## SEO + agent discovery

| Surface | Path |
| --- | --- |
| Metadata + Open Graph | root `layout.tsx` via `createLaunchOsMetadata()` |
| JSON-LD | Organization, SoftwareApplication, WebSite, FAQPage |
| SSR agent footer copy | `LandingSsrContent` (FAQ + glossary) |
| `llms.txt` / `llms-full.txt` | `/llms.txt`, `/llms-full.txt` |
| robots / sitemap | `/robots.txt`, `/sitemap.xml` |
| Agent allowlist | `/.well-known/agent-allowlist` |
| Markdown mirror | `/index.md` |

Set `NEXT_PUBLIC_SITE_URL` for canonical host (default `https://launchos.gentic.in`).
