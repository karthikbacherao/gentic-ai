# Extract Gentic Starter as a standalone Cloud Agents repo

This app is self-contained. Copy **`apps/gentic-starter/`** to the new repo root. You do **not** need `packages/ui`, `packages/themes`, or `packages/database`.

## After copy

1. `git init` (if needed), commit, push to GitHub or Origin.
2. Connect the repo in [Cursor Integrations](https://cursor.com/dashboard/integrations).
3. Confirm `.cursor/environment.json`, `AGENTS.md`, and `.cursor/rules/` are at the **repo root**.
4. `npm install && npm run db:migrate` (postinstall runs `db:generate`; migrate needs `DATABASE_URL`) and `npm run test:unit`.
5. Keep `STARTER_DB_MODE=memory` unless the new repo has its own Postgres. If you enable Prisma, migrate **only** schema `gentic_starter`.
6. Launch Cloud Agents from the IDE **Cloud** dropdown.

If the folder stays nested as `apps/gentic-starter` inside another monorepo, you can remove `outputFileTracingRoot` from `next.config.mjs` or point it at that monorepo root.

Do not promise public visibility for Origin-hosted repos; access is managed on the codebase page.
