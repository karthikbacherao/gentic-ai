# Regression Tests for Askable v0.1

This directory contains regression tests implemented using Vitest to ensure API compatibility and critical paths continue to work after code changes.

## Test Organization

- **`api/`** - API compatibility regression tests (REG-API-001 through REG-API-010)
- **`critical/`** - Critical path regression tests (REG-CRIT-001 through REG-CRIT-008)
- **`features/`** - Feature regression tests (to be implemented)

## Running Tests

```bash
# Run all regression tests (API + E2E)
npm run test:regression

# Run API compatibility regression tests only
npm run test:regression:api

# Run critical path regression tests only (API + E2E)
npm run test:regression:critical

# Run feature regression tests only
npm run test:regression:features
```

## Test Framework

- **API Tests:** Vitest with `vitest.regression.config.mts`
- **E2E Tests:** Playwright (see `e2e/regression/` directory)

## Test Coverage

### API Compatibility Regression (10 tests)
- ✅ REG-API-001: Waitlist API Contract Stability
- ✅ REG-API-002: Widget Session API Contract Stability
- ✅ REG-API-003: Voice Proxy API Contract Stability
- ✅ REG-API-004: Knowledge Search API Contract Stability
- ✅ REG-API-005: Knowledge Indexing API Contract Stability
- ✅ REG-API-006: Exotel VAPI URL API Contract Stability
- ✅ REG-API-007: Exotel Passthru API Contract Stability
- ✅ REG-API-008: Dashboard Authentication API Contract Stability
- ✅ REG-API-009: Conversation Summarization API Contract Stability
- ✅ REG-API-010: Customer Demo Creation API Contract Stability

### Critical Path Regression (8 tests)
- ✅ REG-CRIT-001: Homepage → Voice Demo → Waitlist Signup Flow
- ✅ REG-CRIT-002: Widget Load → WebSocket Connection → Session Creation
- ✅ REG-CRIT-003: Dashboard Login → Agent List → Agent Detail View
- ✅ REG-CRIT-004: Knowledge Search → Results Display → Tenant Isolation
- ✅ REG-CRIT-005: Exotel Call → VAPI URL → Session Creation → Passthru Completion
- ✅ REG-CRIT-006: Waitlist API → Database Persistence → Duplicate Handling
- ✅ REG-CRIT-007: WebSocket Authentication → JWT Validation → Connection Rejection
- ✅ REG-CRIT-008: Multi-Tenant Data Isolation Across All Services

## Implementation Notes

- Tests use the same test setup utilities as integration tests (`setup-integration-tests.ts`)
- Test data is automatically cleaned up after each test run
- Tests verify API contract stability (request/response formats, status codes)
- Critical path tests verify end-to-end flows work correctly

## Related Documentation

- [`docs/v0.1/regression-test-plan-v0.1.md`](../../../../docs/v0.1/regression-test-plan-v0.1.md) - Complete regression test plan
- [`docs/v0.1/test-spec-doc-v0.1.md`](../../../../docs/v0.1/test-spec-doc-v0.1.md) - Overall test specification
