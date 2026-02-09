# Regression Test Plan for Askable v0.1

**Version:** 0.1.0  
**Document Version:** 1.3  
**Last Updated:** February 9, 2026  
**Author:** Askable QA (AI Assistant)  
**Status:** Active - 18/24 Tests Implemented (75%), 21/21 Tests Passing (100%)

---

## Latest test run results (v0.1)

| Run date       | Command              | Result   | Notes |
|----------------|----------------------|----------|--------|
| February 9, 2026 | `npm run test:regression` | **21/21 passed** | Vitest regression only (no Playwright E2E). |

**Intermittent fixes applied (Feb 9, 2026):**
- **File parallelism:** Regression config now uses `fileParallelism: false` so test files run sequentially. This prevents cross-file `afterEach` cleanup from deleting another file’s test data (e.g. agent for REG-CRIT-003, waitlist for REG-CRIT-006) before assertions run.
- **REG-CRIT-003:** "Dashboard Login → Agent List" test now ensures the test agent exists at the start of the test (create if missing), so it is resilient if cleanup had run earlier.

---

## Executive Summary

This document defines the **regression test plan for Askable v0.1.0**, covering critical user paths, API compatibility, bug fixes, and key features that must continue to work after code changes. Regression tests ensure that existing functionality remains stable as new features are added or bugs are fixed.

**Related Documents:**
- `test-spec-doc-v0.1.md` - Overall test specification (unit, integration, E2E)
- `integration-test-plan-v0.1.md` - Integration test specifications
- `askable-testing-testability.md` - Testing strategy and infrastructure

---

## Regression Test Strategy

### Objectives

1. **Prevent regressions** in critical user-facing features
2. **Maintain API compatibility** for external integrations
3. **Verify bug fixes** remain fixed across releases
4. **Validate core workflows** continue to function after changes

### Test Categories

1. **Critical Path Regression** - Core user journeys that must always work
2. **API Compatibility Regression** - API contracts that external systems depend on
3. **Bug Fix Regression** - Tests that prevent reoccurrence of fixed bugs
4. **Feature Regression** - Key features specific to v0.1 that must remain functional

---

## Regression Test Implementation Status (v0.1)

| Category | Test Count | Priority | Status | Coverage | Test Results |
|----------|-----------|----------|--------|----------|--------------|
| **Critical Path Regression** | 8 | Critical | ✅ Implemented | Core user journeys - See `src/__tests__/regression/critical/` and `e2e/regression/critical/` | ✅ **9/9 tests passing (100%)** |
| **API Compatibility Regression** | 10 | Critical/High | ✅ Implemented | API contracts - See `src/__tests__/regression/api/` | ✅ **12/12 tests passing (100%)** |
| **Bug Fix Regression** | 0 | High | ⏳ Not Started | Fixed bugs (to be added as bugs are fixed) | - |
| **Feature Regression** | 6 | High/Medium | ⏳ Not Started | v0.1-specific features | - |
| **Total** | **24** | - | **✅ 18/24 Implemented (75%)** | - | **✅ 21/21 tests passing (100%)** |

---

## Critical Path Regression Tests

These tests verify that core user journeys continue to work after any code changes.

### REG-CRIT-001: Homepage → Voice Demo → Waitlist Signup Flow

**Test ID:** REG-CRIT-001  
**Feature:** Website – Complete User Journey  
**Priority:** Critical  
**Type:** E2E

**Description:** Verify the complete flow from homepage load → voice demo drawer → waitlist signup works end-to-end.

**Test Steps:**
1. Navigate to homepage (`/`)
2. Verify hero section loads with correct messaging
3. Click "Hear It In Action" CTA
4. Verify voice demo drawer opens
5. Verify demo initializes (mic button visible, status indicators render)
6. Close demo drawer
7. Scroll to waitlist form
8. Enter valid email address
9. Submit waitlist form
10. Verify success message appears

**Expected Result:**
- All steps complete without errors
- UI transitions smoothly
- API calls succeed (waitlist submission)
- No JavaScript errors in console

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts` (API) + `e2e/regression/critical/homepage-demo-waitlist.spec.ts` (E2E)  
**Related Test Cases:** TC-WEB-001, TC-WEB-002, TC-WEB-003

---

### REG-CRIT-002: Widget Load → WebSocket Connection → Session Creation

**Test ID:** REG-CRIT-002  
**Feature:** Widget – Connection Flow  
**Priority:** Critical  
**Type:** E2E

**Description:** Verify widget loads, creates WebSocket session, and establishes connection.

**Test Steps:**
1. Load page with `askable-ws.js` widget embedded
2. Verify widget script loads with correct SRI hash
3. Verify widget UI renders (mic button visible)
4. Click mic button to initiate connection
5. Verify connection status transitions: Idle → Connecting → Listening
6. Verify WebSocket connection established (check network tab)
7. Verify session created in Redis (via API check)

**Expected Result:**
- Widget loads without SRI errors
- Connection succeeds within 30s timeout
- Session stored in Redis with correct TTL
- No connection errors

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts` (API) + `e2e/regression/critical/widget-connection.spec.ts` (E2E)  
**Related Test Cases:** TC-WID-001, TC-WID-002, IT-WS-001, IT-WS-003

---

### REG-CRIT-003: Dashboard Login → Agent List → Agent Detail View

**Test ID:** REG-CRIT-003  
**Feature:** Dashboard – Navigation Flow  
**Priority:** Critical  
**Type:** E2E

**Description:** Verify dashboard authentication and navigation to agent management.

**Test Steps:**
1. Navigate to dashboard login (`/login`)
2. Enter valid credentials
3. Submit login form
4. Verify redirect to dashboard home
5. Navigate to "Agents" section
6. Verify agent list loads
7. Click on an agent
8. Verify agent detail page loads with configuration

**Expected Result:**
- Login succeeds
- Navigation works correctly
- Agent data displays correctly
- No authentication errors

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** TC-DASH-001, TC-DASH-002, IT-DASH-001, IT-DASH-002

---

### REG-CRIT-004: Knowledge Search → Results Display → Tenant Isolation

**Test ID:** REG-CRIT-004  
**Feature:** Knowledge Service – Search Flow  
**Priority:** Critical  
**Type:** Integration/E2E

**Description:** Verify knowledge search returns results and maintains tenant isolation.

**Test Steps:**
1. Call `POST /api/knowledge/v2` with valid query
2. Verify response contains results
3. Verify results are relevant to query
4. Verify no results from other tenants appear
5. Verify authenticated tenantId is used when provided

**Expected Result:**
- Search returns relevant results
- Tenant isolation maintained
- No cross-tenant data leakage

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** TC-KS-001, IT-KS-001, IT-KS-003, IT-KS-004

---

### REG-CRIT-005: Exotel Call → VAPI URL → Session Creation → Passthru Completion

**Test ID:** REG-CRIT-005  
**Feature:** Exotel Telephony – Complete Call Flow  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify complete Exotel phone call flow from VAPI URL creation to call completion.

**Test Steps:**
1. Call `GET /api/exotel/get-vapi-url` with valid params (From, To, CallSid, siteId)
2. Verify WebSocket URL returned
3. Verify session created in Redis with fingerprint
4. Simulate call completion via `POST /api/exotel/passthru`
5. Verify completion data stored in Redis

**Expected Result:**
- VAPI URL created successfully
- Session stored correctly
- Completion data persisted
- No errors in flow

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** IT-EXO-001, IT-EXO-002, IT-EXO-003

---

### REG-CRIT-006: Waitlist API → Database Persistence → Duplicate Handling

**Test ID:** REG-CRIT-006  
**Feature:** Waitlist – Data Integrity  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify waitlist API correctly persists data and handles duplicates.

**Test Steps:**
1. Submit valid email via `POST /api/waitlist`
2. Verify record created in database with correct tenantId
3. Submit same email again
4. Verify duplicate returns 200 with existing message
5. Verify only one record exists in database

**Expected Result:**
- Data persists correctly
- Duplicates handled gracefully
- No duplicate records created

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** IT-WAIT-001, IT-WAIT-003, IT-WAIT-004

---

### REG-CRIT-007: WebSocket Authentication → JWT Validation → Connection Rejection

**Test ID:** REG-CRIT-007  
**Feature:** WebSocket – Security Flow  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify WebSocket authentication rejects invalid tokens and accepts valid ones.

**Test Steps:**
1. Generate valid JWT token
2. Attempt WebSocket connection with valid token
3. Verify connection accepted
4. Attempt connection with expired token
5. Verify connection rejected
6. Attempt connection with tampered token
7. Verify connection rejected

**Expected Result:**
- Valid tokens accepted
- Invalid tokens rejected
- Security maintained

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** TC-WS-001, TC-WS-002, IT-WS-AUTH-001, IT-WS-AUTH-002, IT-WS-AUTH-003

---

### REG-CRIT-008: Multi-Tenant Data Isolation Across All Services

**Test ID:** REG-CRIT-008  
**Feature:** Security – Tenant Isolation  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify tenant isolation maintained across database, Redis, and API calls.

**Test Steps:**
1. Create test data for tenant A and tenant B
2. Query database with tenant A context
3. Verify only tenant A data returned
4. Query knowledge service with tenant A context
5. Verify only tenant A results returned
6. Verify Redis sessions isolated by tenant
7. Verify API responses filtered by tenant

**Expected Result:**
- No cross-tenant data access
- Isolation maintained across all services
- Security boundaries enforced

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/critical/critical-paths.regression.test.ts`  
**Related Test Cases:** IT-DB-002, IT-KS-003, IT-WS-AUTH-005

---

## API Compatibility Regression Tests

These tests ensure API contracts remain stable for external integrations.

### REG-API-001: Waitlist API Contract Stability

**Test ID:** REG-API-001  
**Feature:** API – Waitlist Endpoint  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify `/api/waitlist` API contract remains stable (request/response format, status codes).

**Test Steps:**
1. Call `POST /api/waitlist` with valid payload
2. Verify response status code (201 for new, 200 for duplicate)
3. Verify response structure matches expected format
4. Verify error responses (400) maintain consistent format
5. Verify required fields validation unchanged

**Expected Result:**
- API contract unchanged
- Status codes consistent
- Response format stable

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-WAIT-001, IT-WAIT-002

---

### REG-API-002: Widget Session API Contract Stability

**Test ID:** REG-API-002  
**Feature:** API – Widget Session Endpoint  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify `/api/askable/widget-session` API contract remains stable.

**Test Steps:**
1. Call `POST /api/askable/widget-session` with valid payload
2. Verify response contains `token` and `systemPrompt` fields
3. Verify response structure matches expected format
4. Verify error responses (400, 403, 404) maintain format
5. Verify required fields validation unchanged

**Expected Result:**
- API contract unchanged
- Response fields stable
- Error handling consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-WS-001, IT-WS-002

---

### REG-API-003: Voice Proxy API Contract Stability

**Test ID:** REG-API-003  
**Feature:** API – Voice Proxy Endpoint  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify `/api/voice/proxy` API contract remains stable.

**Test Steps:**
1. Call `POST /api/voice/proxy` with valid payload
2. Verify response contains `wsUrl`, `sessionId`, `token` fields
3. Verify response structure matches expected format
4. Verify error responses maintain format
5. Verify CORS headers present

**Expected Result:**
- API contract unchanged
- Response fields stable
- CORS headers maintained

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-WS-003

---

### REG-API-004: Knowledge Search API Contract Stability

**Test ID:** REG-API-004  
**Feature:** API – Knowledge Search Endpoint  
**Priority:** High  
**Type:** Integration

**Description:** Verify `/api/knowledge/v2` API contract remains stable.

**Test Steps:**
1. Call `POST /api/knowledge/v2` with valid query
2. Verify response structure matches expected format
3. Verify results array format consistent
4. Verify error responses maintain format
5. Verify tenantId handling unchanged

**Expected Result:**
- API contract unchanged
- Response format stable
- Tenant isolation maintained

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-KS-001, IT-KS-003, IT-KS-004

---

### REG-API-005: Knowledge Indexing API Contract Stability

**Test ID:** REG-API-005  
**Feature:** API – Knowledge Indexing Endpoint  
**Priority:** High  
**Type:** Integration

**Description:** Verify `/api/knowledge/v2/index` API contract remains stable.

**Test Steps:**
1. Call `POST /api/knowledge/v2/index` with valid URL
2. Verify response structure matches expected format
3. Verify job creation response consistent
4. Verify error responses maintain format
5. Verify tenantId handling unchanged

**Expected Result:**
- API contract unchanged
- Response format stable
- Job creation consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-KS-IDX-001, IT-KS-IDX-002

---

### REG-API-006: Exotel VAPI URL API Contract Stability

**Test ID:** REG-API-006  
**Feature:** API – Exotel VAPI URL Endpoint  
**Priority:** Critical  
**Type:** Integration

**Description:** Verify `/api/exotel/get-vapi-url` API contract remains stable.

**Test Steps:**
1. Call `GET /api/exotel/get-vapi-url` with valid params
2. Verify response contains WebSocket URL
3. Verify response structure matches expected format
4. Verify error responses maintain format
5. Verify required params validation unchanged

**Expected Result:**
- API contract unchanged
- Response format stable
- Parameter validation consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-EXO-001, IT-EXO-004

---

### REG-API-007: Exotel Passthru API Contract Stability

**Test ID:** REG-API-007  
**Feature:** API – Exotel Passthru Endpoint  
**Priority:** High  
**Type:** Integration

**Description:** Verify `/api/exotel/passthru` API contract remains stable.

**Test Steps:**
1. Call `POST /api/exotel/passthru` with valid payload
2. Verify response structure matches expected format
3. Verify completion data stored correctly
4. Verify error responses maintain format

**Expected Result:**
- API contract unchanged
- Response format stable
- Data persistence consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-EXO-002

---

### REG-API-008: Dashboard Authentication API Contract Stability

**Test ID:** REG-API-008  
**Feature:** API – Dashboard Auth Endpoints  
**Priority:** High  
**Type:** Integration

**Description:** Verify dashboard authentication APIs (`/api/auth/login`, `/api/auth/session`, `/api/auth/logout`) maintain stable contracts.

**Test Steps:**
1. Call `POST /api/auth/login` with valid credentials
2. Verify response structure matches expected format
3. Call `GET /api/auth/session` with valid session
4. Verify response structure matches expected format
5. Call `POST /api/auth/logout`
6. Verify response format consistent

**Expected Result:**
- API contracts unchanged
- Response formats stable
- Session handling consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-DASH-003, IT-DASH-004, IT-DASH-005

---

### REG-API-009: Conversation Summarization API Contract Stability

**Test ID:** REG-API-009  
**Feature:** API – Conversation Summarization Endpoint  
**Priority:** Medium  
**Type:** Integration

**Description:** Verify `/api/conversations/summarize` API contract remains stable.

**Test Steps:**
1. Call `POST /api/conversations/summarize` with valid transcript
2. Verify response structure matches expected format
3. Verify summary fields present
4. Verify error responses maintain format

**Expected Result:**
- API contract unchanged
- Response format stable
- Summary generation consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-CONV-001, IT-CONV-002

---

### REG-API-010: Customer Demo Creation API Contract Stability

**Test ID:** REG-API-010  
**Feature:** API – Customer Demo Creation Endpoint  
**Priority:** Medium  
**Type:** Integration

**Description:** Verify `/api/create-customer-demo` API contract remains stable.

**Test Steps:**
1. Call `POST /api/create-customer-demo` with valid URL
2. Verify response structure matches expected format
3. Verify error responses maintain format
4. Verify external API integration unchanged

**Expected Result:**
- API contract unchanged
- Response format stable
- External integration consistent

**Status:** ✅ Implemented  
**Implementation:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`  
**Related Test Cases:** IT-DEMO-001, IT-DEMO-002

---

## Bug Fix Regression Tests

These tests prevent reoccurrence of fixed bugs. As bugs are fixed in v0.1, corresponding regression tests should be added here.

### REG-BUG-001: [To be added when bugs are fixed]

**Note:** Bug regression tests will be added as bugs are identified and fixed. Each test should:
- Reproduce the original bug scenario
- Verify the fix prevents the bug
- Include bug ID and description

**Status:** ⏳ Not Started  
**Process:** When a bug is fixed, add a regression test here to prevent reoccurrence.

---

## Feature Regression Tests

These tests verify v0.1-specific features continue to work.

### REG-FEAT-001: Widget SRI Integrity Verification

**Test ID:** REG-FEAT-001  
**Feature:** Widget – SRI Security  
**Priority:** High  
**Type:** E2E/Security

**Description:** Verify widget scripts maintain SRI integrity checks.

**Test Steps:**
1. Load page with widget script including SRI hash
2. Verify script loads without integrity errors
3. Verify SRI hash matches current script version
4. Attempt to load script with incorrect hash
5. Verify browser blocks script load

**Expected Result:**
- SRI integrity maintained
- Scripts load correctly with valid hash
- Invalid hashes rejected

**Status:** ⏳ Not Started  
**Related Test Cases:** TC-WID-001, SEC-WID-001

---

### REG-FEAT-002: Redis Session TTL and Expiration

**Test ID:** REG-FEAT-002  
**Feature:** Session Management – Redis TTL  
**Priority:** High  
**Type:** Integration

**Description:** Verify Redis sessions maintain correct TTL and expire as expected.

**Test Steps:**
1. Create WebSocket session
2. Verify session stored in Redis with TTL (3600 seconds)
3. Verify session retrievable immediately
4. Verify TTL countdown working
5. Verify expired sessions cleaned up

**Expected Result:**
- TTL set correctly (1 hour)
- Sessions expire as expected
- Cleanup works correctly

**Status:** ⏳ Not Started  
**Related Test Cases:** IT-WS-004, IT-WS-005

---

### REG-FEAT-003: Multi-Language Support in Widget

**Test ID:** REG-FEAT-003  
**Feature:** Widget – Language Support  
**Priority:** Medium  
**Type:** E2E

**Description:** Verify widget supports multiple languages (en, hi, ta, etc.) correctly.

**Test Steps:**
1. Load widget with language='hi'
2. Verify system prompt includes Hindi language instructions
3. Load widget with language='ta'
4. Verify system prompt includes Tamil language instructions
5. Verify language changes reflected in session creation

**Expected Result:**
- Language support works correctly
- System prompts include language instructions
- Session creation respects language setting

**Status:** ⏳ Not Started  
**Related Test Cases:** IT-WS-001 (language parameter)

---

### REG-FEAT-004: Origin Validation and CORS Headers

**Test ID:** REG-FEAT-004  
**Feature:** Security – Origin Validation  
**Priority:** High  
**Type:** Integration/Security

**Description:** Verify origin validation and CORS headers work correctly.

**Test Steps:**
1. Call API with allowed origin
2. Verify request succeeds
3. Call API with disallowed origin
4. Verify request rejected (403)
5. Verify CORS headers present in responses
6. Verify allowedDomains configuration respected

**Expected Result:**
- Origin validation works
- CORS headers correct
- Security maintained

**Status:** ⏳ Not Started  
**Related Test Cases:** IT-WS-002, SEC-API-001

---

### REG-FEAT-005: Knowledge Service Reranking Functionality

**Test ID:** REG-FEAT-005  
**Feature:** Knowledge Service – Reranking  
**Priority:** Medium  
**Type:** Integration

**Description:** Verify knowledge service reranking continues to work correctly.

**Test Steps:**
1. Perform search query
2. Verify results returned
3. Verify reranking applied (if configured)
4. Verify result order consistent
5. Verify scoring logic unchanged

**Expected Result:**
- Reranking works correctly
- Result ordering consistent
- Scoring logic stable

**Status:** ⏳ Not Started  
**Related Test Cases:** TC-KS-002, IT-KS-002

---

### REG-FEAT-006: Test Data Cleanup After Tests

**Test ID:** REG-FEAT-006  
**Feature:** Testing Infrastructure – Cleanup  
**Priority:** Medium  
**Type:** Integration

**Description:** Verify test data cleanup function works correctly and prevents data pollution.

**Test Steps:**
1. Run integration tests
2. Verify test data created during tests
3. Verify cleanup function runs after tests
4. Verify test data removed (waitlist, agents, sessions)
5. Verify no test data remains in database/Redis

**Expected Result:**
- Cleanup function works
- Test data removed correctly
- No data pollution between test runs

**Status:** ⏳ Not Started  
**Related Test Cases:** Test infrastructure (setup-integration-tests.ts)

---

## Test Implementation Plan

### Phase 1: Critical Path Regression (Priority 1) ✅ **COMPLETED**
- REG-CRIT-001 through REG-CRIT-008
- **Status:** ✅ Implemented and Passing
- **Test Results:** ✅ 9/9 tests passing (100%)
- **Framework:** Playwright for E2E, Vitest for Integration
- **Location:** `src/__tests__/regression/critical/critical-paths.regression.test.ts` and `e2e/regression/critical/`
- **Last Verified:** February 5, 2026

### Phase 2: API Compatibility Regression (Priority 2) ✅ **COMPLETED**
- REG-API-001 through REG-API-010
- **Status:** ✅ Implemented and Passing
- **Test Results:** ✅ 12/12 tests passing (100%)
- **Framework:** Vitest with API testing utilities
- **Location:** `src/__tests__/regression/api/api-compatibility.regression.test.ts`
- **Last Verified:** February 5, 2026

### Phase 3: Feature Regression (Priority 3)
- REG-FEAT-001 through REG-FEAT-006
- **Timeline:** v0.1.3 release
- **Framework:** Mix of E2E and Integration tests

### Phase 4: Bug Fix Regression (Ongoing)
- REG-BUG-001+ (added as bugs are fixed)
- **Timeline:** Ongoing
- **Framework:** Appropriate test type per bug

---

## Test Execution

### Running Regression Tests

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

### CI/CD Integration

Regression tests should run:
- **Before every release** (manual trigger)
- **On pull requests** targeting main branch (automated)
- **After critical bug fixes** (automated)

---

## Test Maintenance

### When to Add New Regression Tests

1. **After fixing a bug** - Add test to REG-BUG-* section
2. **After adding critical feature** - Add test to REG-FEAT-* section
3. **After API changes** - Update relevant REG-API-* test
4. **After critical path changes** - Update relevant REG-CRIT-* test

### When to Remove Regression Tests

- Never remove regression tests unless the feature is deprecated
- If a feature is deprecated, mark test as "Deprecated" but keep for historical reference

---

## Success Criteria

Regression tests are considered successful when:
- ✅ All critical path tests pass (100%)
- ✅ All API compatibility tests pass (100%)
- ✅ All bug fix regression tests pass (100%)
- ✅ Feature regression tests pass (>90%)
- ✅ Tests run reliably in CI/CD
- ✅ Test execution time < 10 minutes for full suite

---

## Notes

- Regression tests should be **fast** and **reliable**
- Use **stable selectors** (data-testid, role, label) for E2E tests
- **Mock external services** where possible to reduce flakiness
- **Isolate test data** using test tenant IDs and cleanup functions
- **Document test failures** with screenshots/videos for debugging

---

**Last Updated:** February 5, 2026  
**Next Review:** After v0.1.1 release

---

## Implementation Summary

### Completed (18/24 tests - 75%)

✅ **Critical Path Regression (8/8 tests implemented, 9/9 tests passing)**
- All critical path tests implemented in `src/__tests__/regression/critical/critical-paths.regression.test.ts`
- E2E tests for homepage and widget flows in `e2e/regression/critical/`
- **Test Results:** ✅ 9/9 tests passing (100%)
- **Last Run:** February 5, 2026

✅ **API Compatibility Regression (10/10 tests implemented, 12/12 tests passing)**
- All API compatibility tests implemented in `src/__tests__/regression/api/api-compatibility.regression.test.ts`
- Tests verify request/response formats, status codes, and error handling remain stable
- **Test Results:** ✅ 12/12 tests passing (100%)
- **Last Run:** February 5, 2026

### Pending (6/24 tests - 25%)

⏳ **Feature Regression (0/6 tests)**
- REG-FEAT-001: Widget SRI Integrity Verification
- REG-FEAT-002: Redis Session TTL and Expiration
- REG-FEAT-003: Multi-Language Support in Widget
- REG-FEAT-004: Origin Validation and CORS Headers
- REG-FEAT-005: Knowledge Service Reranking Functionality
- REG-FEAT-006: Test Data Cleanup After Tests

⏳ **Bug Fix Regression (0+ tests)**
- To be added as bugs are fixed

### Test Infrastructure

✅ **Playwright Configuration**
- `playwright.config.ts` created
- Configured for E2E regression tests
- Supports Chromium, Firefox, and WebKit

✅ **Vitest Configuration**
- `vitest.regression.config.mts` created
- Configured for API regression tests
- Uses same setup as integration tests

✅ **Test Scripts**
- `test:regression` - Run all regression tests
- `test:regression:api` - Run API compatibility tests only
- `test:regression:critical` - Run critical path tests only
- `test:regression:features` - Run feature regression tests only
- `test:e2e` - Run Playwright E2E tests
- `test:e2e:ui` - Run Playwright with UI mode

### Next Steps

1. **Implement Feature Regression Tests** (Phase 3)
   - Add tests for SRI integrity, Redis TTL, multi-language support, etc.
   - Timeline: v0.1.3 release

2. **Add Bug Fix Regression Tests** (Phase 4 - Ongoing)
   - Add tests as bugs are fixed
   - Prevent reoccurrence of fixed issues

3. **Enhance E2E Tests**
   - Complete browser-based E2E tests for critical paths
   - Add visual regression testing if needed
   - Improve test reliability and stability
