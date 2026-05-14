# example-phase1-skeleton

Phase 1 **sequential** workflow sketch (managed Markdown). Replace with real compiler output binding.

## Meta

- `definitionKey`: `example-phase1-skeleton`
- `definitionVersion`: bump on every material edit (see WM spec §1.6 D11)
- `workflowClass`: `system` | `tenant`

## Steps (sequential)

1. **validate_input** — executor: system; retries: 3
2. **crawl_pages** — `parallelMap` (see WM spec §8); fan out URL shards; join
3. **optional_human_approval** — HITL step type (`human_approval`); email + wait
4. **complete** — terminal

## Notes

- Completion messages: Redis → persisted to Supabase before next step (WM spec §12.3).
