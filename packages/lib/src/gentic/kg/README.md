# Knowledge Graph Module Guide

This README documents the shared Knowledge Graph (KG) module in `packages/lib/src/gentic/kg`.

It is for developers wiring ingestion, retrieval, authorization, and reconstruction across apps.

## Scope

The KG package provides:

- graph schema + policy helpers
- repository contracts and implementations (in-memory + Redis)
- query authz and profile resolution helpers
- hybrid retrieval primitives
- reconstruction verification utilities

Primary entrypoint:

- `packages/lib/src/gentic/kg/index.ts`

## Key Files

- `schema.ts`, `knowledge-graph-schema.ts`: schema defaults and resolution
- `policy.ts`, `quality-gate-policy.ts`: policy gates and quality controls
- `repository.ts`: repository contract
- `in-memory-repository.ts`, `redis-repository.ts`: repository implementations
- `query-authz.ts`: query authorization scope helpers
- `query-classification.ts`, `query-profile-resolution.ts`: query intent/profile mapping
- `retrieval/hybrid-retrieval.ts`, `retrieval/graph-activation.ts`: hybrid retrieval and graph activation
- `graph-reconstruct-verify.ts`: graph reconstruction verification checks

## How It Connects To Knowledge Source App

Runtime usage lives in `apps/knowledge-source/src/lib`:

- Query path: `kaas/kaas-query-service.ts` + retrieval services
- Reconstruct path: `kg/graph-reconstruct-service.ts`
- Post-ingest processors: `kg/processors/*`

Ingestion handoff writes source documents/chunks, then processor and reconstruct flows use this KG module to project and query graph state.

## Typical End-to-End Flow

1. Ingestion pipeline creates `source_document` + `source_chunk` records.
2. Post-ingest processors produce graph projections/relations.
3. Reconstruct service validates and replays graph state if needed.
4. KaaS query uses:
   - authz scope filtering
   - query classification/profile selection
   - vector + graph activation hybrid retrieval
   - optional trace capture

## Adding A New KG Capability

Use this checklist:

1. Add shared type/logic in `packages/lib/src/gentic/kg/*`.
2. Export via `index.ts`.
3. Add unit tests in the same package folder (`*.test.ts`).
4. Wire behavior in knowledge-source service layer (usually under `apps/knowledge-source/src/lib/kg` or `kaas`).
5. Add/extend integration tests in `apps/knowledge-source/src/__tests__/integration`.

## Repository Selection Notes

- In-memory repository is best for deterministic tests.
- Redis repository is used for runtime graph state where configured.
- Keep logic repository-agnostic by depending on `repository.ts` interfaces.

## Authz and Tenant Safety

All query and reconstruction paths must remain tenant-scoped:

- include `tenantId` in all projections/queries
- do not leak source chunks/documents across collection boundaries
- enforce authz filters before returning retrieval results

`query-authz.ts` and app-level authz services are expected to be used together.

## Testing Strategy

In this module:

- pure unit tests for policy, schema resolution, authz, retrieval math, id stability

In app integration tests:

- crawl fan-out and page/file WM step chains
- hybrid KaaS query + trace behavior
- reconstruct smoke flow

## Troubleshooting

- Missing exports used by apps:
  - add/re-export from `index.ts`.
- Query returns unauthorized chunks:
  - verify authz post-filter is applied in app KaaS service.
- Reconstruct verification mismatch:
  - inspect counts/ids in `graph-reconstruct-verify.ts` expectations.
- Redis/in-memory divergence in tests:
  - pin tests to in-memory repository and mock repository selector at boundary.

## Related Docs

- `apps/knowledge-source/README-INGESTION-KG-RUNBOOK.md`
- `apps/askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md`
