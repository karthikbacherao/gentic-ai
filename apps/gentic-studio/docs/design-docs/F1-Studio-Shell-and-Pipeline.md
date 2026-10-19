# F1 — Studio shell, intake, and agent-native pipeline

## A) Introduction and scope

Gentic Studio orchestrates agent-native app creation: intake → GitHub scaffold under `gentic-ai` → Cloud Agents → live build plan.

### Scope

- Memory-backed Studio project model
- Tiered intake with agent/knowledge/tools/workflows questions
- Dry-run GitHub + Cursor SDK wrappers
- Platform token minting + env injection
- Pipeline through test_specs with agent-native artifacts

## B) Dependencies

| Dependency | Purpose |
|------------|---------|
| gentic-starter | Template repo |
| Askable platform APIs | Tenant token + agent/knowledge/workflow/db |
| Cursor Cloud Agents SDK | Stage execution |

## C) Core design

Generated apps always emit `agents.spec.json`, `knowledge.spec.json`, `tools.spec.json`, `workflows.spec.json`.
