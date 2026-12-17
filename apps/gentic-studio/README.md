# Gentic Studio

Orchestrator dashboard for **agent-native** apps built with Cursor Cloud Agents.

## Agent-native contract

Every generated app must define:

1. **Agents** — `docs/agents/agents.spec.json`
2. **Knowledge sources** — `docs/knowledge/knowledge.spec.json`
3. **Tools** — `docs/tools/tools.spec.json`
4. **Workflows** — `docs/workflows/workflows.spec.json`

Pipeline stages: intake → GitHub scaffold from `gentic-starter` → research PRD → architecture → DB contract → build plan → design docs → test specs → **implement** (Cloud Agent builds the app) → **publish** (manual: create/update Vercel project + required platform env via `@vercel/sdk`).

After questionnaire submit, the project dashboard **auto-advances** through scaffold → test specs. **Build app** and **Publish** stay manual. After each Cloud Agent stage, Studio can **auto-merge** the opened PR (`STUDIO_PR_MERGE_MODE=always|ci_success|off`, default `always`). Conflicting PRs (usually shared `docs/progress/*` / README edits) are **auto-resolved** by merging the base branch into the PR head (`git merge -X ours`, with explicit conflict checkout fallback) before merge — requires `git` on the Studio runtime image and a configured commit identity in the resolver. For RSI and implement PRs that must pass `npm run build`, prefer **`ci_success`** once the repo has a GitHub Actions build check (or Vercel commit status); `always` merges as soon as the agent finishes without verifying build.

Publish requires `VERCEL_TOKEN` (optional `VERCEL_TEAM_ID`). It upserts only:

- `NEXT_PUBLIC_APP_TENANT_ID`
- `STARTER_PG_SCHEMA`
- `STARTER_DB_MODE=platform`
- `GENTIC_PLATFORM_BASE_URL`
- `GENTIC_PLATFORM_ACCESS_TOKEN`

The **Build app** (implement) Cloud Agent must run `npm run db:migrate`, seed platform demo login (`demo@gentic.in` / `demo-password` via `starter-users`), then `npm run build` before operators publish. Keep platform db/ops table names as `starter-users` | `starter-sessions` | `starter-items` — never product-prefixed names like `crm-users`. Studio forwards its `DATABASE_URL` and `DIRECT_URL` (DIRECT falls back to DATABASE_URL) into that agent’s env — set them in Studio `.env` / `.env.local` or Launch Build app fails.

### Recursive Self Improvement (RSI)

Opt-in at intake (or toggle on the project page after publish). When enabled, Studio improves the published app **daily at 08:00** (`STUDIO_RSI_TIMEZONE`, default `UTC`):

1. Load the feature backlog (or generate one if empty)
2. Select **3–5** pending features
3. Write a release doc under `docs/releases/vN-release.md`
4. Run a Cloud Agent through design → test specs → implement → quality gates
5. Merge the PR and re-publish to Vercel

Schedule Cloud Scheduler (or equivalent) against `POST /api/cron/rsi` with `Authorization: Bearer $STUDIO_CRON_SECRET`. **Run the job every 10–15 minutes** so background work completes without the dashboard open: each tick syncs in-flight RSI cycles, polls Vercel for projects stuck in `publishing`, and starts due daily RSI releases. Apply migration `20260826100000_studio_rsi` (`npm run db:migrate`).

**Vercel commit authors:** production deploys from Git are blocked unless the commit author is a contributing member of the Vercel team with GitHub linked ([Account Settings → Authentication](https://vercel.com/account/settings/authentication)). Merges/pushes as a personal GitHub user who is not on the team fail with “does not have a Vercel account linked” / “does not have contributing access”. Studio auto-merge / conflict-resolve commits default to `gentic-ai <karthik.bacherao@gentic.in>` (override with `STUDIO_GIT_AUTHOR_NAME` / `STUDIO_GIT_AUTHOR_EMAIL`). Do not use `studio@gentic.in` — Vercel cannot match that email to a GitHub account.


## Local

```bash
cd apps/gentic-studio
cp .env.example .env.local
npm install
npm run dev   # http://localhost:3030
```

`STUDIO_DRY_RUN=true` (default) simulates GitHub + Cursor when credentials are missing.

## Cloud Run deploy

From the **repo root**:

```bash
# Load secrets into the shell (DATABASE_URL, CURSOR_API_KEY, GITHUB_TOKEN, …)
set -a && source apps/gentic-studio/.env && set +a

./scripts/deploy/gentic-studio-cloud-run.sh
# or: ./scripts/deploy/cloud-run.sh gentic-studio
# or: source scripts/deploy/gcdep.sh && gcdep-studio
```

Dockerfile: `apps/gentic-studio/Dockerfile` (dashboard-style: full monorepo `npm install` → build → `npm start --workspace`).  
Cloud Run service: **`gentic-studio`** — `1Gi` memory / `1` CPU, listens on `PORT` (8080).

**Persistence:** Cloud Run must use `STUDIO_DB_MODE=prisma` and `DATABASE_URL` (deploy script defaults to prisma when `DATABASE_URL` is set). Apply schema once:

```bash
cd apps/gentic-studio
DATABASE_URL=... DIRECT_URL=... npm run db:migrate
```

In-memory mode does not survive multi-instance / restarts — project pages will 404 after load balancing.

## Optional integration: `@cursor/sdk`

`@cursor/sdk` is an **optional**, proprietary Cursor package used only for **Cursor Cloud Agents** (implement / RSI stages).

- **Not required** to install, run, or develop gentic-studio core (dashboard, intake, GitHub scaffold, Vercel publish).
- Without the SDK or `CURSOR_API_KEY`, Cloud Agent launches fail soft (or use `STUDIO_DRY_RUN=true` to simulate). Other Studio flows keep working.
- To enable Cloud Agents: install `@cursor/sdk` (already listed in this app’s `package.json` when using the full monorepo install), set `CURSOR_API_KEY`, and turn off dry-run as needed. See `src/lib/cursor/client.ts`.
- OSS consumers who do not use Cursor can ignore this package and the Cloud Agent features.

## Env

See `.env.example` for `CURSOR_API_KEY`, `GITHUB_TOKEN`, `GENTIC_PLATFORM_BASE_URL`, `PLATFORM_PROVISION_SECRET`.
