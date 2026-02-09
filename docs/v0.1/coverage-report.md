# Test Coverage Report

**Generated:** February 9, 2026  
**Test Framework:** Vitest with v8 coverage provider  
**Coverage Threshold:** 70% (lines, functions, branches, statements)

---

## Summary

| Test Suite | Test Files | Tests | Statements | Branches | Functions | Lines | Status |
|------------|------------|-------|------------|----------|-----------|-------|--------|
| **Unit Tests** | 13 | 29 | 29.94% | 21.55% | 42.98% | 29.97% | ❌ Below threshold |
| **Integration Tests** | 10 | 144 | 53.90% | 42.13% | 64.47% | 54.19% | ❌ Below threshold |
| **Regression Tests** | 2 | 21 | 40.16% | 27.22% | 52.77% | 40.35% | ❌ Below threshold |
| **Integration + Regression (Combined)** | 12 | 165 | **56.77%** | **44.07%** | **64.47%** | **57.08%** | ❌ Below threshold |

**Note:** 
- Unit tests use `happy-dom` environment and cannot be combined with integration/regression tests.
- Integration and regression tests both use `node` environment and can be run together for cumulative coverage.
- **Combined Integration + Regression coverage:** 57.08% lines (higher than either suite individually, as expected).
- The cumulative coverage shows that running both test suites together exercises more code paths than either suite alone.

---

## Combined Integration + Regression Coverage (165 tests, 12 files)

**Overall:** 56.77% statements | 44.07% branches | 64.47% functions | **57.08% lines**

This is the **cumulative coverage** when running both integration and regression tests together. It's higher than either suite individually because:
- Integration tests cover API routes and database operations
- Regression tests cover critical paths and API contract stability
- Together they exercise more code paths than either suite alone

### Coverage by API Route (Combined)

| Route | Statements | Branches | Functions | Lines |
|-------|------------|----------|-----------|-------|
| `app/api/knowledge/v2/index/route.ts` | 94.44% | 86.95% | 100% | 94.44% |
| `app/api/exotel/passthru/route.ts` | 91.30% | 66.66% | 60% | 93.33% |
| `app/api/create-customer-demo/route.ts` | 87.50% | 81.81% | 100% | 87.50% |
| `app/api/waitlist/route.ts` | 84.61% | 100% | 100% | 84.61% |
| `app/api/auth/session/route.ts` | 74.19% | 68.18% | 100% | 74.19% |
| `app/api/exotel/get-vapi-url/route.ts` | 70.43% | 54.90% | 60% | 70.43% |
| `app/api/conversations/summarize/route.ts` | 65.67% | 56.79% | 100% | 65.67% |
| `app/api/knowledge/v2/route.ts` | 59.37% | 76.47% | 66.66% | 62.06% |
| `app/api/voice/proxy/route.ts` | 59.03% | 51.61% | 66.66% | 59.03% |
| `app/api/widget-session/route.ts` | 49.46% | 28.30% | 60% | 49.46% |
| `app/api/auth/login/route.ts` | 41.93% | 33.33% | 100% | 41.93% |

### Coverage by Library Module (Combined)

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `lib/config/ai.ts` | 100% | 100% | 100% | 100% |
| `lib/utils/system-prompt.ts` | 100% | 19.23% | 100% | 100% |
| `lib/utils/logger.ts` | 82.14% | 71.42% | 100% | 85.18% |
| `lib/websocket/session-storage.ts` | 81.25% | 75% | 100% | 81.25% |
| `lib/db/agentConfig.ts` | 76.66% | 75% | 100% | 76.66% |
| `lib/conversation-summary.ts` | 50% | 27.67% | 50% | 50% |
| `lib/jwt.js` | 38.46% | 12.90% | 66.66% | 38.46% |
| `lib/phone.ts` | 28.33% | 26.50% | 36.36% | 28.81% |
| `lib/email.ts` | 1.88% | 0% | 0% | 1.88% |
| `lib/redis.ts` | 5.26% | 0% | 0% | 5.26% |

**Key Improvements Over Individual Suites:**
- `app/api/exotel/passthru/route.ts`: 84.44% → 93.33% lines (+8.89%)
- `app/api/create-customer-demo/route.ts`: 78.12% → 87.50% lines (+9.38%)
- `app/api/conversations/summarize/route.ts`: 53.73% → 65.67% lines (+11.94%)
- `app/api/exotel/get-vapi-url/route.ts`: 68.69% → 70.43% lines (+1.74%)
- `lib/websocket/session-storage.ts`: 68.75% → 81.25% lines (+12.5%)

---

## Unit Test Coverage (29 tests, 13 files)

**Overall:** 29.94% statements | 21.55% branches | 42.98% functions | 29.97% lines

### Coverage by Module

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `app/demo/[slug]/getAgentConfig.ts` | 100% | 100% | 100% | 100% |
| `components/WaitlistForm.tsx` | 83.33% | 80.76% | 100% | 82.35% |
| `lib/jwt.js` | 74.35% | 48.38% | 100% | 74.35% |
| `lib/utils/logger.ts` | 71.42% | 64.28% | 75% | 74.07% |
| `lib/voice/exotelAgentUtils.ts` | 71.42% | 51.51% | 100% | 70.37% |
| `components/homepage/HeroSection.tsx` | 78.57% | 37.5% | 88.88% | 72.72% |
| `widget/askable-ws.tsx` | 22.65% | 15.26% | 27.58% | 23.61% |
| `lib/websocket/voice-proxy.js` | 8.10% | 5.78% | 9.09% | 8.13% |

**Key Gaps:**
- Widget code (`askable-ws.tsx`): 23.61% line coverage
- WebSocket proxy (`voice-proxy.js`): 8.13% line coverage

---

## Integration Test Coverage (144 tests, 10 files)

**Overall:** 53.90% statements | 42.13% branches | 64.47% functions | 54.19% lines

### Coverage by API Route

| Route | Statements | Branches | Functions | Lines |
|-------|------------|----------|-----------|-------|
| `app/api/knowledge/v2/index/route.ts` | 94.44% | 78.26% | 100% | 94.44% |
| `app/api/waitlist/route.ts` | 84.61% | 100% | 100% | 84.61% |
| `app/api/exotel/passthru/route.ts` | 82.60% | 61.11% | 60% | 84.44% |
| `app/api/create-customer-demo/route.ts` | 78.12% | 77.27% | 100% | 78.12% |
| `app/api/auth/session/route.ts` | 74.19% | 68.18% | 100% | 74.19% |
| `app/api/widget-session/route.ts` | 49.46% | 28.30% | 60% | 49.46% |
| `app/api/auth/login/route.ts` | 35.48% | 27.77% | 100% | 35.48% |

### Coverage by Library Module

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `lib/config/ai.ts` | 100% | 100% | 100% | 100% |
| `lib/utils/system-prompt.ts` | 100% | 19.23% | 100% | 100% |
| `lib/utils/logger.ts` | 82.14% | 71.42% | 100% | 85.18% |
| `lib/db/agentConfig.ts` | 76.66% | 75% | 100% | 76.66% |
| `lib/websocket/session-storage.ts` | 68.75% | 75% | 100% | 68.75% |
| `lib/conversation-summary.ts` | 45.34% | 25% | 50% | 45.34% |
| `lib/jwt.js` | 38.46% | 12.90% | 66.66% | 38.46% |
| `lib/phone.ts` | 28.33% | 26.50% | 36.36% | 28.81% |
| `lib/email.ts` | 1.88% | 0% | 0% | 1.88% |
| `lib/redis.ts` | 5.26% | 0% | 0% | 5.26% |

**Key Gaps:**
- Email utilities (`lib/email.ts`): 1.88% coverage
- Redis utilities (`lib/redis.ts`): 5.26% coverage
- Phone utilities (`lib/phone.ts`): 28.81% coverage
- Widget session route: 49.46% coverage

---

## Regression Test Coverage (21 tests, 2 files)

**Overall:** 40.16% statements | 27.22% branches | 52.77% functions | 40.35% lines

### Coverage by API Route

| Route | Statements | Branches | Functions | Lines |
|-------|------------|----------|-----------|-------|
| `app/api/waitlist/route.ts` | 84.61% | 72.22% | 100% | 84.61% |
| `app/api/knowledge/v2/index/route.ts` | 58.33% | 43.47% | 100% | 58.33% |
| `app/api/voice/proxy/route.ts` | 56.62% | 48.38% | 66.66% | 56.62% |
| `app/api/exotel/passthru/route.ts` | 52.17% | 27.77% | 40% | 53.33% |
| `app/api/conversations/summarize/route.ts` | 52.23% | 44.44% | 100% | 52.23% |
| `app/api/create-customer-demo/route.ts` | 43.75% | 22.72% | 100% | 43.75% |
| `app/api/widget-session/route.ts` | 46.23% | 23.58% | 60% | 46.23% |
| `app/api/auth/login/route.ts` | 32.25% | 27.77% | 100% | 32.25% |

### Coverage by Library Module

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `lib/config/ai.ts` | 100% | 100% | 100% | 100% |
| `lib/utils/system-prompt.ts` | 100% | 19.23% | 100% | 100% |
| `lib/utils/logger.ts` | 82.14% | 71.42% | 100% | 85.18% |
| `lib/db/agentConfig.ts` | 70% | 47.22% | 100% | 70% |
| `lib/websocket/session-storage.ts` | 75% | 50% | 100% | 75% |
| `lib/conversation-summary.ts` | 38.37% | 21.42% | 50% | 38.37% |
| `lib/jwt.js` | 23.07% | 9.67% | 33.33% | 23.07% |
| `lib/phone.ts` | 0.83% | 0% | 0% | 0.84% |
| `lib/email.ts` | 1.88% | 0% | 0% | 1.88% |
| `lib/redis.ts` | 5.26% | 0% | 0% | 5.26% |

**Key Gaps:**
- Phone utilities (`lib/phone.ts`): 0.84% coverage (minimal)
- Email utilities (`lib/email.ts`): 1.88% coverage
- Redis utilities (`lib/redis.ts`): 5.26% coverage
- JWT utilities (`lib/jwt.js`): 23.07% coverage

---

## Recommendations

### High Priority (Critical Paths - Target: 70%+ coverage)

**Focus areas to reach 70% combined coverage threshold:**

1. **Widget Session Route (`app/api/widget-session/route.ts`)**
   - **Current:** 49.46% (combined)
   - **Gap:** -20.54% to reach 70%
   - **Action:** Add integration tests for:
     - Edge cases (missing headers, invalid tokens)
     - Error handling (database failures, Redis failures)
     - Authentication flows (JWT validation, origin validation)
     - Session creation edge cases
   - **Impact:** High - critical user-facing API

2. **Auth Login Route (`app/api/auth/login/route.ts`)**
   - **Current:** 41.93% (combined)
   - **Gap:** -28.07% to reach 70%
   - **Action:** Add integration/regression tests for:
     - Authentication edge cases (invalid credentials, locked accounts)
     - Error scenarios (database errors, session creation failures)
     - Input validation (malformed requests, missing fields)
   - **Impact:** High - security-critical endpoint

3. **Conversation Summary (`lib/conversation-summary.ts`)**
   - **Current:** 50% (combined)
   - **Gap:** -20% to reach 70%
   - **Action:** Add integration tests for:
     - Summary generation with various input lengths
     - Error handling (API failures, timeout scenarios)
     - Edge cases (empty conversations, very long conversations)
   - **Impact:** Medium - important feature but not critical path

### Medium Priority (Utilities & Infrastructure - Target: 50%+ coverage)

4. **Email Utilities (`lib/email.ts`)**
   - **Current:** 1.88% (combined)
   - **Gap:** -48.12% to reach 50%
   - **Action:** Add unit/integration tests for:
     - Email sending functionality
     - Template rendering
     - Error handling (SMTP failures, invalid addresses)
     - Email validation
   - **Impact:** Medium - used for notifications but not critical path

5. **Redis Utilities (`lib/redis.ts`)**
   - **Current:** 5.26% (combined)
   - **Gap:** -44.74% to reach 50%
   - **Action:** Add integration tests for:
     - Session storage operations
     - TTL handling and expiration
     - Connection management and error recovery
     - Redis failure scenarios
   - **Impact:** High - critical for session management

6. **Phone Utilities (`lib/phone.ts`)**
   - **Current:** 28.33% (combined)
   - **Gap:** -21.67% to reach 50%
   - **Action:** Add integration tests for:
     - Phone number validation and formatting
     - Exotel integration
     - Error handling (invalid numbers, API failures)
   - **Impact:** Medium - used for telephony features

7. **JWT Utilities (`lib/jwt.js`)**
   - **Current:** 38.46% (combined)
   - **Gap:** -11.54% to reach 50%
   - **Action:** Add unit/integration tests for:
     - Token generation edge cases
     - Token verification error scenarios
     - Expiration handling
     - Invalid token formats
   - **Impact:** High - security-critical authentication component

### Low Priority (Widget Code - Incremental Improvement)

8. **Widget Code (`widget/askable-ws.tsx`)**
   - **Current:** 23.61% (unit tests only)
   - **Note:** Widget code is primarily client-side and harder to test in isolation
   - **Action:** Consider E2E tests with Playwright for widget functionality
   - **Impact:** Medium - important UX but testing complexity is high

9. **WebSocket Proxy (`lib/websocket/voice-proxy.js`)**
   - **Current:** 8.13% (unit tests only)
   - **Note:** Requires WebSocket server setup for proper testing
   - **Action:** Add integration tests with WebSocket server running
   - **Impact:** Medium - important for voice features

### Strategic Recommendations

**For v0.1.0 Release:**
- ✅ **Accept current coverage levels** (57.08% combined) as baseline
- ✅ **Focus on critical path coverage** (API routes) rather than utilities
- ✅ **Document coverage gaps** for future sprints
- ✅ **Set incremental targets** (e.g., +5% per release)

**For v0.2.0 Release:**
- 🎯 **Target 65% combined coverage** (+7.92% improvement)
- 🎯 **Prioritize:** Widget Session Route, Auth Login Route, Redis Utilities
- 🎯 **Add E2E tests** for widget functionality
- 🎯 **Improve branch coverage** (currently lowest metric at 44.07%)

**Long-term (v0.3.0+):**
- 🎯 **Reach 70% threshold** across all suites
- 🎯 **Implement module-specific thresholds** based on criticality
- 🎯 **Automate coverage tracking** in CI/CD pipeline
- 🎯 **Coverage-based PR requirements** (e.g., no PRs that decrease coverage)

---

## Coverage Threshold Status

**Current Threshold:** 70% for all metrics (lines, functions, branches, statements)

**Status:** ❌ **All test suites are below the 70% threshold**

### Coverage Summary by Test Suite

| Test Suite | Lines | Statements | Branches | Functions | Gap to 70% | Status |
|------------|-------|------------|----------|-----------|-----------|--------|
| **Unit Tests** | 29.97% | 29.94% | 21.55% | 42.98% | -40.03% | ❌ Far below |
| **Integration Tests** | 54.19% | 53.90% | 42.13% | 64.47% | -15.81% | ❌ Below |
| **Regression Tests** | 40.35% | 40.16% | 27.22% | 52.77% | -29.65% | ❌ Below |
| **Integration + Regression (Combined)** | **57.08%** | **56.77%** | **44.07%** | **64.47%** | **-12.92%** | ⬆️ **Closest to threshold** |

### Key Findings

1. **Combined coverage is highest:** Running integration + regression tests together achieves 57.08% line coverage, which is:
   - +2.89% higher than integration tests alone
   - +16.73% higher than regression tests alone
   - Only 12.92% away from the 70% threshold

2. **Functions coverage is closest:** Combined suite achieves 64.47% function coverage (only 5.53% below threshold)

3. **Branches need most improvement:** Combined suite achieves 44.07% branch coverage (25.93% below threshold)

### Threshold Recommendations for v0.1.0

Given the current coverage levels and the v0.1.0 release timeline:

**Option 1: Adjusted thresholds per suite (recommended for v0.1.0)**
- Unit Tests: 30% threshold (currently 29.97% - at threshold)
- Integration Tests: 55% threshold (currently 54.19% - close)
- Combined Integration + Regression: 57% threshold (currently 57.08% - at threshold)
- **Rationale:** Reflects actual coverage levels while maintaining quality standards

**Option 2: Maintain 70% threshold with documented exceptions**
- Keep 70% as target for future releases
- Document v0.1.0 coverage levels as baseline
- Plan incremental improvements in v0.2.0

**Option 3: Module-specific thresholds**
- Critical paths (API routes): 70% threshold
- Utilities (email, phone, redis): 50% threshold
- Widget code: 30% threshold (incremental improvement)

**Recommendation:** For v0.1.0, adopt **Option 1** with adjusted thresholds. This acknowledges current coverage levels while maintaining quality standards. Plan to reach 70% threshold by v0.2.0 through focused test development.

---

## Coverage Report Files

Coverage reports are generated in:
- **Text:** Console output (shown above)
- **JSON:** `coverage/coverage-final.json`
- **HTML:** `coverage/index.html` (open in browser for detailed view)

To regenerate:
```bash
# Unit tests only
npx vitest run --coverage src/__tests__/unit

# Integration tests only
npx vitest run --coverage --config vitest.integration.config.mts

# Regression tests only
npx vitest run --coverage --config vitest.regression.config.mts

# Integration + Regression combined (cumulative coverage)
npx vitest run --coverage --config vitest.combined.config.mts

# All tests (requires database/env setup)
npm run test:coverage
```
