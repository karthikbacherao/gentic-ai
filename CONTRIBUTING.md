# Contributing

Thank you for contributing to Gentic AI. This repository is a Turbo monorepo
(`apps/*`, `packages/*`). Please read [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
and [SECURITY.md](./SECURITY.md) before you start.

## Prerequisites

- Node.js 20 or newer
- npm 9 or newer
- PostgreSQL for apps that use Prisma (see `packages/database/.env.example`)
- Redis only if you run features that require it

Do not use production Gentic or Askable credentials. Copy each app's
`.env.example` to a local env file and fill placeholders yourself.

## Setup

```bash
git clone <your-fork-or-clone-url>
cd gentic-app-base-2
npm install
# copy packages/database/.env.example -> packages/database/.env.development
# copy apps/<app>/.env.example -> apps/<app>/.env.development (or .env.local)
npm run db:migrate:dev
npm run db:seed:dev
npm run dev
```

The extractable starter (`apps/gentic-starter`) can run with
`STARTER_DB_MODE=memory` and does not need Postgres for a first run.

## Branching and pull requests

1. Fork the repository (external contributors) or create a branch from `main`.
2. Keep changes focused. Prefer small pull requests.
3. Do not commit secrets, `.env*` files with real values, dumps, or keys.
4. Open a pull request against `main` using the PR template.
5. CI must pass: secret scan, typecheck, and the unit tests listed in
   `.github/workflows/ci.yml`.

## Code expectations

- Next.js App Router and MUI for UI.
- Shared UI belongs in `packages/ui`; shared logic in `packages/lib`.
- Visible product copy should come from CMS files where the app already
  uses CMS.
- New database tables should be multi-tenant (`tenantId`, and `userId`
  when the row is user-scoped).
- Follow existing patterns in the package or app you touch.

## Tests

Run the suite that matches your change:

```bash
npm test --workspace=gentic-starter
npm test --workspace=@repo/integrations
npm test --workspace=workflow-manager
npm run test --workspace=@repo/lib -- --run src/gentic/wm/
npm run test --workspace=@repo/lib -- --run src/gemini/
```

Askable unit tests: `npm run test:unit`. Integration tests need a local
database and are not required for every documentation-only change.

## Reporting bugs and security issues

- Bugs and features: GitHub issues, using the issue templates.
- Security vulnerabilities: [SECURITY.md](./SECURITY.md). Do not file a
  public issue for a suspected vulnerability.
