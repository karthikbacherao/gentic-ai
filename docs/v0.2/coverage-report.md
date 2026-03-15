# Test Coverage Report — v0.2.0

**Release version:** v0.2.0  
**Source:** `apps/askable/test-results/v0.2.0/coverage/`  
**Generated:** 2026-03-12 (from coverage run in test-results)  
**Test Framework:** Vitest with v8 coverage provider (Istanbul)  
**Coverage threshold (v0.2.0):** 60% combined integration + regression line coverage

---

## Summary

| Metric      | Coverage | Raw        | Status                          |
|------------|----------|------------|---------------------------------|
| Statements | 60.95%   | 1758/2884  | Meets v0.2.0 target             |
| Branches   | 47.05%   | 1303/2769  | Below 60%; branch coverage gap   |
| Functions  | 56.4%    | 185/328    | Close to target                 |
| **Lines**  | **61.34%** | 1712/2791 | Meets v0.2.0 60% target         |

**v0.2.0 target:** 60% combined integration + regression line coverage. **Line coverage 61.34%** meets the target.

For a full interactive report, open `apps/askable/test-results/v0.2.0/coverage/index.html` in a browser.

---

## Coverage by API Route

| Route | Statements | Branches | Functions | Lines |
|-------|------------|----------|-----------|-------|
| `app/api/askable/widget-session` | 94.2% | 68.24% | 100% | 94.16% |
| `app/api/exotel/trigger-call-summary` | 100% | 96% | 100% | 100% |
| `app/api/knowledge/v2/index` | 94.44% | 78.26% | 100% | 94.44% |
| `app/api/exotel/passthru` | 91.3% | 66.66% | 60% | 93.33% |
| `app/api/widget/analytics` | 86.36% | 85.71% | 66.66% | 86.36% |
| `app/api/waitlist` | 83.33% | 97.22% | 100% | 83.33% |
| `app/api/create-customer-demo` | 82% | 83.67% | 66.66% | 82.97% |
| `app/api/voice/proxy` | 78.94% | 66.93% | 83.33% | 78.94% |
| `app/api/auth/session` | 75.75% | 68.18% | 100% | 75.75% |
| `app/api/create-agent` | 73.86% | 63.9% | 85.71% | 74.41% |
| `app/api/exotel/get-vapi-url` | 70.24% | 53.52% | 66.66% | 70.24% |
| `app/api/conversations/summarize` | 66.19% | 55.05% | 100% | 66.19% |
| `app/api/agents/[agentId]` | 66.66% | 33.33% | 100% | 66.66% |
| `app/api/agents/[agentId]/leads` | 100% | 83.33% | 100% | 100% |
| `app/api/knowledge/v2` | 59.37% | 70.58% | 66.66% | 62.06% |
| `app/api/knowledge/v2/reindex` | 56.52% | 41.17% | 100% | 57.14% |
| `app/api/auth/logout` | 100% | 100% | 100% | 100% |
| `app/api/auth/login` | 45.45% | 33.33% | 100% | 45.45% |

---

## Coverage by Library Module

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `lib/analytics` | 100% | 100% | 100% | 100% |
| `lib/config` | 100% | 100% | 100% | 100% |
| `lib/prompts` | 83.33% | 50% | 100% | 83.33% |
| `lib/utils` | 71.62% | 49.61% | 93.75% | 71.83% |
| `lib/voice` | 71.42% | 51.51% | 100% | 70.37% |
| `lib/demo` | 57.97% | 45.45% | 60% | 65% |
| `lib/db` | 56.97% | 33.94% | 30.76% | 61.25% |
| `lib` (aggregate) | 50.83% | 39.14% | 48.88% | 50.62% |
| `lib/websocket` | 34.78% | 26.04% | 43.07% | 34.32% |

---

## Other Modules (app, components, prompts)

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `app/demo/[slug]` | 76.92% | 40.62% | 100% | 78.37% |
| `components/demo` | 55.26% | 44.11% | 100% | 55.26% |
| `prompts/system` | 91.37% | 72.13% | 100% | 91.66% |
| `prompts/compliance/industry/bfsi` | 90% | 100% | 75% | 90% |
| `prompts/compliance/industry/indian-real-estate` | 85.71% | 100% | 66.66% | 85.71% |
| `prompts/compliance/industry/shared` | 100% | 100% | 100% | 100% |
| `prompts/compliance/role/customer-support` | 100% | 100% | 100% | 100% |
| `prompts/compliance/role/sales` | 100% | 100% | 100% | 100% |
| `test-utils` | 100% | 83.33% | 100% | 100% |

---

## Coverage Threshold Status

**v0.2.0 target:** 60% line coverage (combined integration + regression).

| Metric    | Result  | Target | Status   |
|-----------|---------|--------|----------|
| Lines     | 61.34%  | 60%    | Meets   |
| Statements| 60.95%  | 60%    | Meets   |
| Functions | 56.4%   | —      | Below 60% |
| Branches  | 47.05%  | —      | Lowest metric |

Branches remain the main gap; consider adding tests for edge cases and error paths in future releases.

---

## How to Regenerate

Coverage artifacts live under `apps/askable/test-results/v0.2.0/coverage/`. To regenerate combined coverage from the Askable app:

```bash
# From repo root
cd apps/askable

# Combined integration + regression coverage (recommended for release metric)
npx vitest run --coverage --config vitest.combined.config.mts

# Unit only
npx vitest run --coverage src/__tests__/unit

# Integration only
npx vitest run --coverage --config vitest.integration.config.mts

# Regression only
npx vitest run --coverage --config vitest.regression.config.mts
```

Configure coverage output directory in the Vitest config if you want to write again to `test-results/v0.2.0/coverage/`.

---

## Related

- **Release doc:** [rlse/v0.2.0/rlse-doc.md](../../rlse/v0.2.0/rlse-doc.md)  
- **v0.1 coverage report:** [docs/v0.1/coverage-report.md](../v0.1/coverage-report.md)  
- **Test results:** `apps/askable/test-results/v0.2.0/` (unit.log, integration.log, regression.log, test-run.log)
