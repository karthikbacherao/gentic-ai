# Cloud Agents setup

You do **not** build a launcher dashboard. Use Cursor Desktop (agent input dropdown → **Cloud**) or [cursor.com/agents](https://cursor.com/agents).

## Prerequisites

- Paid Cursor plan
- This app pushed as its own GitHub (or Origin) repo, or the parent monorepo connected with this path in scope
- Cursor GitHub app granted to that repo: [Integrations](https://cursor.com/dashboard/integrations)
- Optional environment + secrets: [Cloud Agents dashboard](https://cursor.com/dashboard/cloud-agents)

## After the repo is connected

1. Commit `.cursor/environment.json` and `AGENTS.md` (already in this app).
2. Create an environment if you want a saved Build (install script is `npm install && npm run db:migrate`). Postinstall runs `db:generate`; migrate applies schema when `DATABASE_URL` is present (`DIRECT_URL` defaults to `DATABASE_URL`).
3. Add secrets in the Secrets tab — never commit `.env`. Include at least `DATABASE_URL` so migrate can run before build/deploy.
4. Launch a Cloud Agent, pick this repo/branch, and describe the task.
5. The agent must follow `AGENTS.md`: design doc for major features, CMS, tenancy, tests.
6. Review the branch/PR. Move to local in the IDE if you want to finish by hand.

## Commands the agent should run

```bash
npm install && npm run db:migrate
npm run test:unit
npm run test:integration
# user-facing changes:
npm run test:e2e
```

If this folder is still inside the Gentic monorepo, `cd apps/gentic-starter` first (or use `npm run … --workspace=gentic-starter` from the repo root after `npm install` at the root).

## Docs

- [Cursor Cloud Agents](https://cursor.com/docs/cloud-agent)
- [Environment setup](https://cursor.com/docs/cloud-agent/setup)
- [Extraction to a standalone repo](./extraction.md)
