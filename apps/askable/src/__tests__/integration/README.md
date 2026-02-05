# Integration Tests for Askable v0.1

This directory contains integration tests for the Askable application, covering API routes, service boundaries (database, Redis, external services), and multi-component interactions.

## Test Organization

Tests are organized by feature area:

- `waitlist/` - Waitlist API integration tests (IT-1)
- `websocket/` - WebSocket session creation and authentication tests (IT-2, IT-3)
- `exotel/` - Exotel telephony integration tests (IT-4)
- `knowledge/` - Knowledge service search and indexing tests (IT-5, IT-6)
- `database/` - Database operations and multi-tenant isolation tests (IT-7)
- `dashboard/` - Dashboard API integration tests (IT-8)
- `demo/` - Customer demo creation tests (IT-9)
- `conversations/` - Conversation summarization tests (IT-10)

## Running Integration Tests

```bash
# Run all integration tests
npm run test:integration

# Run integration tests in watch mode
npm run test:integration:watch

# Run specific test file
npm run test:integration -- waitlist
```

## Test Environment Setup

Integration tests require:

1. **Test Database**: Set `TEST_DATABASE_URL` environment variable (or uses `DATABASE_URL` as fallback)
2. **Test Redis** (for WebSocket tests): Set `TEST_REDIS_URL` environment variable
3. **Test Data**: Tests use test-specific tenantIds (see `setup-integration-tests.ts`)

## Test Naming Convention

- File names: `*.integration.test.ts`
- Test descriptions: Use test IDs from the integration test plan (e.g., `IT-WAIT-001`)

## Test Data Cleanup

Tests automatically clean up test data after execution using test-specific tenantIds. See `src/test-utils/setup-integration-tests.ts` for details.

## Related Documentation

- [Integration Test Plan](../../../../docs/v0.1/integration-test-plan-v0.1.md) - Complete test specification
- [Test Specification Document](../../../../docs/v0.1/test-spec-doc-v0.1.md) - Overall test strategy
