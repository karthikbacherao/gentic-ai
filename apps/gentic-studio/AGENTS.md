# AGENTS.md — Gentic Studio

Studio builds **agent-native** product repos under `gentic-ai/*` from `gentic-starter`.

## Non-negotiables for generated apps

- Agents, knowledge sources, tools, and workflow specs are first-class artifacts.
- Dedicated Prisma schema per app on shared Gentic Postgres (never `public` / `gentic_starter`).
- Prefer platform thin client (`GENTIC_PLATFORM_*`) for db/memory/agent/workflow/knowledge.
- Design docs before major feature code; tests for agent/tool/workflow behavior.

## Studio codebase rules

- CMS copy in `src/cms`
- Domain in `src/lib` (pipeline, github, cursor, platform, db)
- Thin App Router routes
- Tenant-scoped Studio records (`tenantId` + `userId`)
