# Regression Tests for Askable v0.1

This directory contains regression tests to ensure that critical user paths, API compatibility, bug fixes, and key features continue to work after code changes.

## Test Organization

- **`api/`** - API compatibility regression tests (using Vitest)
- **`critical/`** - Critical path regression tests (E2E with Playwright)
- **`features/`** - Feature regression tests (mix of E2E and Integration)

## Running Tests

```bash
# Run all regression tests
npm run test:regression

# Run critical path regression tests only
npm run test:regression:critical

# Run API compatibility regression tests only
npm run test:regression:api

# Run feature regression tests only
npm run test:regression:features
```

## Test Categories

### Critical Path Regression
Tests that verify core user journeys continue to work:
- Homepage → Voice Demo → Waitlist Signup Flow
- Widget Load → WebSocket Connection → Session Creation
- Dashboard Login → Agent List → Agent Detail View
- Knowledge Search → Results Display → Tenant Isolation
- Exotel Call → VAPI URL → Session Creation → Passthru Completion
- Waitlist API → Database Persistence → Duplicate Handling
- WebSocket Authentication → JWT Validation → Connection Rejection
- Multi-Tenant Data Isolation Across All Services

### API Compatibility Regression
Tests that ensure API contracts remain stable:
- Waitlist API Contract Stability
- Widget Session API Contract Stability
- Voice Proxy API Contract Stability
- Knowledge Search API Contract Stability
- Knowledge Indexing API Contract Stability
- Exotel VAPI URL API Contract Stability
- Exotel Passthru API Contract Stability
- Dashboard Authentication API Contract Stability
- Conversation Summarization API Contract Stability
- Customer Demo Creation API Contract Stability

### Feature Regression
Tests that verify v0.1-specific features continue to work:
- Widget SRI Integrity Verification
- Redis Session TTL and Expiration
- Multi-Language Support in Widget
- Origin Validation and CORS Headers
- Knowledge Service Reranking Functionality
- Test Data Cleanup After Tests

## Test Implementation Status

See [`docs/v0.1/regression-test-plan-v0.1.md`](../../../docs/v0.1/regression-test-plan-v0.1.md) for detailed test specifications and implementation status.
