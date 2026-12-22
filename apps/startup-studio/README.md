# Startup Studio — LaunchOS

LaunchOS is the Gentic AI founder workspace. The dashboard guides a founder from Founder Fit through a locked Day 0 → MVP journey.

**Live product:** [launchos.gentic.in](https://launchos.gentic.in/)

Local app: [http://localhost:3040](http://localhost:3040)

## What LaunchOS does

Founders use LaunchOS to validate buyer demand before writing production code. Programs use it to track cohort discovery and stage-gate progress. Copy lives in `src/cms/*`. Every dashboard row is keyed by `tenantId` and `userId`.

The journey is a side-nav of stage gates. A tab unlocks only after the previous stage is complete and its artifact is locked.

| Order | Stage | Route | Output |
|------:|-------|-------|--------|
| 0 | Founder Fit | `/founder-fit` | `Phase_1_Master_Artifact` |
| 1 | Ideation | `/ideation` | `Phase_2_Master_Memory_Artifact` |
| 2 | Market Research | `/market-research` | `Phase_3_Market_Sizing_Artifact` |
| 3 | Problem Validation | `/validation` | `Phase_4_Problem_Validation_Master_Artifact` |
| 4 | Prob/Solution Hypothesis | `/hypothesis` | `Phase_5_Hypothesis_Business_Model_Artifact` |
| 5 | Customer Validation | `/pretotyping` | `Phase_6_Pretotyping_Master_Artifact` |
| 6 | MVP Scoping & PRD | `/mvp` | `Phase_7_1_Mvp_Scoping_Artifact` |
| 7 | MVP Launch | `/mvp-launch` | Soft-launch MVP + retention baseline |

### Current state

The public landing page is live. Tabs 0–5 are MVP-complete through Customer Validation. MVP Scoping is in the app with stub-first generate. MVP Launch has homepage and dry-run build paths; live publish, retention, and the Phase 7.2 lock are still open. Later tabs stay locked until the prior stage unlocks.

| Area | Status | Current state |
|------|--------|---------------|
| Live product | Complete | Public site and login are live at [launchos.gentic.in](https://launchos.gentic.in/). |
| Landing + waitlist | Complete | ICP landing variants, waitlist capture, funnel events, SEO/JSON-LD, `llms.txt`, and sitemap. |
| Auth + shell | Complete | Tenant login, session cookie, dashboard chrome, and locked-stage nav. |
| Founder Fit | Complete | Profile, Mindset, Capability, and FMF synthesis with diagnosis and Phase 1 lock. |
| Ideation | Complete | Boundary, pathway, problem backlog, triage, and hypothesis convergence. |
| Market Research | Complete | Constrained research, sufficiency gate, and TAM/SAM/SOM report. |
| Problem Validation | Complete | ICP experiments, interview board, and JTBD exit gate. |
| Hypothesis | Complete | Pain-to-feature, Lean Canvas, moats, and RAT top 3. |
| Customer Validation | Complete | Pretotype playbook, painted-door measure, and Phase 6 lock. |
| MVP Scoping & PRD | Partial | Four-section scope cut and PRD lock are in the app. Default generate is stub-first; Gemini is optional. |
| MVP Launch | Partial | Homepage approve and dry-run build exist. Live Studio pipeline, measure charts, Day-14/30 retention, and Phase 7.2 lock are unfinished. |
| Workspace memory | Complete | Drafts and locked artifacts persist in Postgres schema `gentic_startup_studio`. |
| At-rest encryption | Partial | Crypto and stores are implemented. Prod key mount, rotation, and full log redaction remain ops work. |

### Related docs

- [Dashboard scope](./docs/dashboard/LaunchOS-Dashboard-Scope.md)
- [Dashboard MVP design](./docs/dashboard/LaunchOS-Dashboard-MVP-Design.md)
- [Founder Fit build plan](./docs/dashboard/Founder-Fit-Assessment-Scope-Build-Plan.md)
- [MVP Scoping build plan](./docs/dashboard/Mvp-Scoping-Scope-Build-Plan.md)
- [MVP Launch build plan](./docs/dashboard/Mvp-Launch-Scope-Build-Plan.md)
- [At-rest encryption](./docs/dashboard/At-Rest-Encryption-README.md)

## Stack

- Next.js App Router + TypeScript + MUI
- Dedicated Postgres schema `gentic_startup_studio` (app-owned Prisma)
- CMS copy in `src/cms/launchos.ts` (landing) and `src/cms/dashboard.ts` / `src/cms/founder-fit.ts` (dashboard)
- Waitlist + anonymous funnel analytics APIs
- Tenant-scoped dashboard auth and an 8-stage locked journey from Founder Fit through MVP Launch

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

Key dashboard env knobs (see `env/development.env.sample`):

| Variable | Purpose |
| --- | --- |
| `STARTUP_STUDIO_DB_MODE` | `prisma` (default) or `memory` (local dev/tests only) |
| `STARTUP_STUDIO_DEMO_PASSWORD` | Demo login password (`demo-password-15234`) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` | Resume uploads (falls back to in-memory blobs) |
| `GOOGLE_AI_API_KEY` or Vertex (`GOOGLE_GENAI_USE_VERTEXAI`) | Resume quick-extract / structured parse |
| `LAUNCHOS_EXTRACT_MODEL` | Gemini model override (default `gemini-3.5-flash`) |

## Commands

```bash
cd apps/startup-studio
npm run env:init
npm install
npm run db:generate
# optional when DATABASE_URL is set in .env.development:
# npm run db:migrate && npm run db:seed
npm run dev   # http://localhost:3040
npm run test:unit
```

Default DB mode is `prisma`, which requires `DATABASE_URL` / `DIRECT_URL` to persist waitlist/events and Founder Fit artifacts. Set `STARTUP_STUDIO_DB_MODE=memory` explicitly for local dev without a database (data is not persisted).

## Dashboard — login → complete Founder Fit (Tab 0)

1. Start the app: `npm run dev` → [http://localhost:3040](http://localhost:3040)
2. Open `/login` (or click through from a protected route redirect).
3. Sign in with demo credentials:
   - **Tenant:** `gentic-startup-studio` (or `NEXT_PUBLIC_APP_TENANT_ID`)
   - **Email:** `demo@gentic.in`
   - **Password:** `demo-password-15234` (or `STARTUP_STUDIO_DEMO_PASSWORD`)
4. You land on `/founder-fit`. Complete each section in order:
   - **Profile & Ambition** — resume/links + baselines + Rich vs King → diagnosis → lock Stage 1
   - **Mindset & Archetype** — 5 anchors + 5 dynamic probes → diagnosis → lock Stage 2
   - **Capability & Passion** — 6 self-evals + Ikigai → diagnosis → lock Stage 3
   - **FMF Synthesis** — 3 domain anchors → NFX/2×2 diagnosis → **Lock Phase 1**
5. On Green/Yellow gate, **Ideation** unlocks in the side nav (`/ideation`). Red light keeps Ideation locked and shows a remediation callout. Later stages unlock in order through Market Research, Problem Validation, Hypothesis, Customer Validation, MVP Scoping, and MVP Launch.

Design / build tracker: [`docs/dashboard/Founder-Fit-Assessment-Scope-Build-Plan.md`](./docs/dashboard/Founder-Fit-Assessment-Scope-Build-Plan.md).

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
