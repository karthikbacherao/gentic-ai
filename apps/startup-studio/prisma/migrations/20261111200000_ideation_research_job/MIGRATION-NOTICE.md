# Migration Notice: 20261111200000_ideation_research_job

## Summary
- Adds `ideation_research_job` for long-running Ideation Stage 3 research jobs.
- Provider-agnostic storage (default live adapter: Gemini Deep Research).

## Details
- Affected schema: `gentic_startup_studio`
- New table: `ideation_research_job`
- Multi-tenancy: every row includes `tenantId` + `userId`

## Data Considerations
- Backfill: none — greenfield table
- Seed: none required (jobs created at runtime)

## Risk & Rollback
- Risk level: low (additive)
- Rollback: `DROP TABLE "gentic_startup_studio"."ideation_research_job";`
