# Gentic Studio Architecture

| Version | Status |
|---------|--------|
| 0.1.0 | Current |

## Purpose

Gentic Studio is an orchestrator that turns an app idea into an **agent-native** product repo:

agents ↔ knowledge ↔ tools ↔ workflows, scaffolded from `gentic-starter`, built by Cursor Cloud Agents.

## Pipeline

intake → scaffold → research → architecture → db_contract → build_plan → design_docs → test_specs → implement → publish (manual)

## Integrations

- GitHub: create `gentic-ai/<slug>` from `gentic-starter` template
- Cursor SDK: cloud agents with env injection (`GENTIC_PLATFORM_*`, schema, tenant)
- Askable Platform: mint `gpt_*` tokens with agent/knowledge/workflow/db services

## Experiment Landing API (LaunchOS Painted Door)

Thin side path — **not** the full product pipeline:

- Base: `/api/experiments-landing`
- Scaffold: materialize `packages/mvp-app-template` → `scaffoldGithubRepoFromFiles`
- Build: `launchCloudAgent` with experiment prompt pack
- Publish: `triggerExperimentLandingPublish` (Vercel + ingest env)
- Dry-run default; live when `STUDIO_EXPERIMENT_LANDING_DRY_RUN=0` + `GITHUB_TOKEN` (+ `CURSOR_API_KEY` / `VERCEL_TOKEN`)
- Spec: [Experiment-Landing-API.md](../design-docs/Experiment-Landing-API.md)
