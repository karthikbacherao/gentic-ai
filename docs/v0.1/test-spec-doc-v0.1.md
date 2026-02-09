# Test Specification Document - Askable Version 0.1

**Version:** 0.1.0  
**Document Version:** 1.3  
**Last Updated:** February 9, 2026  
**Author:** Askable QA (AI Assistant)  
**Status:** Active - Integration Tests (97.6%) and Regression Tests (75%) Implemented; fixes applied Feb 9, 2026

---

## Executive Summary

This document describes the **test specifications for Askable v0.1.0** across the website messaging, production widgets, WebSocket server, knowledge service, and the partially implemented dashboard, as documented in `apps/askable/Askable.md` and related feature docs.

The goals for v0.1 testing are:
- Validate that **customer-facing experiences** (website demo, widgets, waitlist flows) function reliably and match the documented behavior.
- Ensure **core backend services** (WebSocket server and knowledge service) are stable under typical loads and correctly enforce tenant isolation and security assumptions.
- Establish a **baseline automated test suite design** (even if not fully implemented yet) that can grow in v0.2+.

The test plan emphasizes:
- **Happy-path and critical negative-path coverage** for production features.
- **Security and reliability scenarios** called out in `SECURITY_TEST_PLANS.md` and `askable-testing-testability.md`.
- Clear separation of **unit, integration, and E2E** responsibilities for future automation.

---

## Test Strategy

### Testing Levels

1. **Unit Tests**
   - Focus on pure logic in:
     - Widget UI state machines and helpers.
     - Knowledge service search/reranking logic.
     - Utility functions (e.g. configuration, validation, analytics helpers).

2. **Integration Tests**
   - API routes:
     - Waitlist (`/api/waitlist`).
     - Voice proxy / WebSocket session creation.
     - Knowledge service search and indexing.
   - Service boundaries:
     - Prisma + Supabase (DB + vector store).
     - Redis sessions.
     - Trigger.dev jobs for indexing.

3. **End-to-End (E2E) Tests**
   - Browser-driven flows:
     - Homepage → voice demo drawer → waitlist signup.
     - Widget load → connection → simple conversation.
     - Dashboard login → basic agent/knowledge views.

4. **Security Tests**
   - Draw from `SECURITY_TEST_PLANS.md` and `SECURITY.md`:
     - JWT authentication for WS.
     - SRI integrity of widget scripts.
     - CSP headers enforcement.
     - Basic origin validation and rate limiting behavior.

5. **Performance Tests**
   - Limited to validating:
     - WebSocket connection time and timeouts (30s).
     - Basic concurrency for WS and knowledge service.
     - Widget bundle loading under typical network conditions.

### Testing Approach

- **Automated-first design**: Even where tests are currently manual (per `askable-testing-testability.md`), define them to be automatable with Jest/Vitest, Supertest, and Playwright.
- **Manual confirmation for gaps**: Use documented manual test plans (widget testing page, WS manual tests) to cover areas without automation in v0.1.
- **Continuous execution**: All automated tests (when implemented) should run in CI (GitHub Actions) as part of `ci` and `turbo-ci` workflows.

---

## Test Scope

### In Scope (v0.1.0)

- **Website – Messaging**
  - Homepage hero, demo drawer, waitlist form, industry pages, CTAs.

- **Askable Widget (all production variants)**
  - `askable-ws.js` (primary, WS-based secure widget).
  - `askable.js` (React widget).
  - `askable-native.js` and `askable-live.js` (vanilla JS variants).
  - Shadow DOM isolation, SRI, CSP, JWT usage, basic connection handling.

- **Askable WS Server**
  - JWT-based WS authentication.
  - Session creation and Redis-backed session lifecycle.
  - Connection timeout and error handling.

- **Knowledge Service**
  - Vector and BM25 search.
  - Reranking modes and multi-tenant isolation.
  - Website indexing and background jobs (Trigger.dev) at a functional level.

- **Askable Dashboard (v0.1.0)**
  - Authentication and navigation.
  - Agent and knowledge management basic flows (UI + simple data path checks).

- **Security & Testing Infrastructure**
  - Security headers and SRI on widgets.
  - Basic alignment with `SECURITY_TEST_PLANS.md`.
  - Manual and planned automated tests from `askable-testing-testability.md`.

### Out of Scope (v0.1.0)

- Future features explicitly tagged for v0.2/v0.3 (e.g.:
  - Advanced analytics dashboards and workflow builder in `askable-dashboard.md`.
  - Extensive widget analytics and configuration UI in `askable-widget.md`.
  - Full performance/load testing suite and chaos engineering from `askable-testing-testability.md`).
- Billing integrations, complex integrations (CRM/marketing/ticketing), and advanced analytics dashboards (roadmapped features).
- Full GDPR/DPDP/CCPA compliance workflows (data export/delete) beyond basic checks.

---

## Test Cases

Below are representative, high-value test cases that should be implemented as a mix of **unit, integration, and E2E** tests. IDs are grouped by feature area.

### 1. Website – Messaging & Demo

#### TC-WEB-001: Homepage hero loads with correct messaging

**Test ID:** TC-WEB-001  
**Feature:** Website – Homepage Messaging  
**Priority:** High  
**Type:** E2E

**Description:** Verify homepage renders hero section with core Askable value propositions and primary CTAs.

**Preconditions:**
- Askable website running in the target environment.

**Test Steps:**
1. Navigate to `/` (homepage).
2. Assert that the hero headline text about giving the website a voice / voice AI is visible.
3. Verify presence of primary CTA (e.g. "Hear It In Action").
4. Verify value proposition bullets (multilingual support, instant setup, etc.) are visible.

**Expected Result:**
- Hero section renders without layout errors.
- Headline and CTAs match the doc copy (within acceptable variations).

**Status:** ⏳ Not Executed  
**Notes:** Source of truth: `Askable.md` – Website – Messaging section.

---

#### TC-WEB-002: Voice demo drawer opens and initializes

**Test ID:** TC-WEB-002  
**Feature:** Website – Interactive Voice Demo  
**Priority:** High  
**Type:** E2E

**Description:** Verify that clicking "Hear It In Action" opens the voice demo drawer and initializes the Askable voice agent UI.

**Preconditions:**
- Homepage is loaded.

**Test Steps:**
1. Click the "Hear It In Action" button.
2. Wait for the demo drawer to appear.
3. Verify that the agent introduction text is visible.
4. Verify that mic controls and status indicators are rendered.

**Expected Result:**
- Demo drawer opens smoothly.
- Agent intro and controls are visible and interactive (no JS errors).

**Status:** ⏳ Not Executed  
**Notes:** Can be implemented via Playwright.

---

#### TC-WEB-003: Waitlist signup success flow

**Test ID:** TC-WEB-003  
**Feature:** Waitlist – Email Capture  
**Priority:** Critical  
**Type:** Integration + E2E

**Description:** Verify users can submit email via the waitlist form and see a success message.

**Preconditions:**
- `/api/waitlist` backend is running.

**Test Steps (E2E):**
1. Navigate to homepage.
2. Scroll to waitlist form.
3. Enter a valid email address.
4. Submit the form.

**Expected Result:**
- Form sends POST request to `/api/waitlist`.
- API returns HTTP 200.
- UI displays “Successfully joined the waitlist! We'll be in touch soon.” (or equivalent).

**Additional Integration Steps:**
- Use Supertest (or similar) to send POST requests with:
  - Valid email → 200 + success payload.
  - Invalid email → 400 with validation error.

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Based on `Askable.md` Website – Messaging / Waitlist section. Integration test implemented in `waitlist.integration.test.ts` (IT-WAIT-001).

---

### 2. Widget – askable-ws.js & Variants

#### TC-WID-001: Widget script loads with valid SRI and CSP

**Test ID:** TC-WID-001  
**Feature:** Widget – Security (SRI, CSP)  
**Priority:** Critical  
**Type:** E2E + Security

**Description:** Ensure widget script (`askable-ws.js`) loads with correct SRI hash and under enforced CSP headers.

**Preconditions:**
- Widget script hosted with SRI and CSP configured as described in `askable-widget.md` and `SECURITY.md`.

**Test Steps:**
1. Open a page integrating `askable-ws.js` with `<script src=... integrity=... crossorigin="anonymous">`.
2. Inspect network request to confirm:
   - SRI attribute present and matches generated hash.
   - Response headers include CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy.
3. Confirm script executes and initializes widget without integrity violation.

**Expected Result:**
- Browser does not report SRI errors.
- CSP does not block required assets.
- Widget initializes successfully.

**Status:** ⏳ Not Executed  
**Notes:** Scenarios and checks should align with `SECURITY_TEST_PLANS.md`.

---

#### TC-WID-002: Widget connection happy path (askable-ws)

**Test ID:** TC-WID-002  
**Feature:** Widget – WebSocket Connection  
**Priority:** Critical  
**Type:** E2E

**Description:** Validate that clicking the mic button in the widget leads to a successful WebSocket connection and listening state.

**Preconditions:**
- Widget embedded on test page.
- WS server running and reachable.

**Test Steps:**
1. Load the widget testing page.
2. Wait for widget to render (shadow DOM or host container).
3. Click mic button.
4. Observe connection status indicator.
5. Speak a short utterance or simulate audio input.

**Expected Result:**
- Status transitions: Idle → Connecting → Listening (and then Speaking/Processing as configured).
- No connection timeout within nominal period.
- No visible JS errors.

**Status:** ⏳ Not Executed  
**Notes:** Mirrors example in `askable-testing-testability.md` widget section and E2E snippet.

---

#### TC-WID-003: Widget handles connection timeout

**Test ID:** TC-WID-003  
**Feature:** Widget – Timeout & Error Handling  
**Priority:** High  
**Type:** E2E / Negative

**Description:** Verify widget displays appropriate error state when WS connection cannot be established within the 30s timeout.

**Preconditions:**
- Test environment where WS server is intentionally unreachable or delayed.

**Test Steps:**
1. Load widget test page.
2. Click mic button to initiate connection.
3. Observe status indicator over time.

**Expected Result:**
- After configured timeout (~30s), widget transitions to an error or retry state.
- User-facing message indicates temporary issue / unable to connect.
- No infinite loading spinner without feedback.

**Status:** ⏳ Not Executed  
**Notes:** Negative-path test emphasized in `askable-widget.md` and `askable-testing-testability.md`.

---

### 3. WebSocket Server – Authentication & Sessions

#### TC-WS-001: Valid JWT-authenticated WebSocket connection

**Test ID:** TC-WS-001  
**Feature:** WS Server – JWT Auth  
**Priority:** Critical  
**Type:** Integration

**Description:** Ensure that a valid JWT is required to establish WS connection and that valid tokens succeed.

**Preconditions:**
- WS server running with JWT auth enabled.
- Known valid token generation mechanism.

**Test Steps:**
1. Call HTTP API (e.g. voice proxy route) to create a session and obtain a WS URL with token.
2. Use WS client (test harness) to connect using that URL.
3. Send a simple initialization message.

**Expected Result:**
- Server accepts connection.
- Session is stored in Redis (per `Askable.md` WS Server section).
- No authentication error is logged for valid token.

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Corresponds to JWT tests in `SECURITY_TEST_PLANS.md`. Integration test implemented in `authentication.integration.test.ts` (IT-WS-AUTH-001).

---

#### TC-WS-002: Rejected connection with invalid or tampered JWT

**Test ID:** TC-WS-002  
**Feature:** WS Server – JWT Auth (Negative)  
**Priority:** Critical  
**Type:** Security / Integration

**Description:** Confirm tampered, expired, or malformed JWT tokens are rejected.

**Preconditions:**
- WS server running with security settings from `SECURITY.md`.

**Test Steps:**
1. Attempt WS connection with:
   - Expired token.
   - Token with invalid signature.
   - Random string instead of JWT.
2. Observe server behavior and client error.

**Expected Result:**
- Connections are rejected.
- No session is created.
- Error messages do not leak sensitive info (only generic auth error).

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Map directly to SEC-001-02/03/04 from the test-spec template / `SECURITY_TEST_PLANS.md`. Integration tests implemented in `authentication.integration.test.ts` (IT-WS-AUTH-002, IT-WS-AUTH-003).

---

### 4. Knowledge Service – Search & Indexing

#### TC-KS-001: Vector search returns relevant results for indexed website

**Test ID:** TC-KS-001  
**Feature:** Knowledge Service – Vector Search  
**Priority:** High  
**Type:** Integration

**Description:** Validate vector search over an indexed website returns relevant chunks.

**Preconditions:**
- At least one website has been indexed via Firecrawl + Trigger.dev.
- Test tenantId configured.

**Test Steps:**
1. Seed test website content (known phrases) and run indexing job.
2. Call search API for that tenant with query matching seeded content.
3. Inspect returned results.

**Expected Result:**
- Results contain chunks from the seeded website.
- No results from other tenants.

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Based on capabilities in `askable-knowledge-service.md`. Integration test implemented in `search.integration.test.ts` (IT-KS-001).

---

#### TC-KS-002: Hybrid search with BM25 + vector reranking

**Test ID:** TC-KS-002  
**Feature:** Knowledge Service – Hybrid Search  
**Priority:** Medium  
**Type:** Integration

**Description:** Ensure hybrid search mode (BM25 + vector) is respected and reorders results appropriately.

**Preconditions:**
- Knowledge service configured with BM25 and vector.

**Test Steps:**
1. Configure tenant search mode to hybrid per `askable-knowledge-service.md`.
2. Run search for ambiguous query where BM25 and vector differ.
3. Compare ranking between pure BM25 and hybrid.

**Expected Result:**
- Reranked results reflect hybrid scoring rules (e.g. BM25 boost).

**Status:** ⏳ Pending Implementation  
**Notes:** Deep logic can be backed by unit tests on the scoring function. Integration test IT-KS-002 pending - requires knowledge-source hybrid mode configuration.

---

### 5. Dashboard – Authentication & Core Views

#### TC-DASH-001: Dashboard login and navigation to overview

**Test ID:** TC-DASH-001  
**Feature:** Dashboard – Authentication  
**Priority:** High  
**Type:** E2E

**Description:** Verify login flow and navigation to the dashboard overview page.

**Preconditions:**
- Test user account exists.

**Test Steps:**
1. Navigate to dashboard login (`/login`).
2. Enter valid credentials and submit.
3. Verify redirect to dashboard home/overview.
4. Check that basic stats cards or onboarding steps render (per `askable-dashboard.md`).

**Expected Result:**
- Successful login.
- Protected routes not accessible without session.

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Basic path only; advanced analytics views are out of scope for v0.1 testing. Integration test implemented in `dashboard.integration.test.ts` (IT-DASH-001, IT-DASH-003).

---

#### TC-DASH-002: Agent list and detail page render

**Test ID:** TC-DASH-002  
**Feature:** Dashboard – Agent Management (Basic UI)  
**Priority:** Medium  
**Type:** E2E / Integration

**Description:** Confirm agents list and a selected agent detail page load successfully.

**Preconditions:**
- At least one agent exists in DB for the tenant.

**Test Steps:**
1. From dashboard home, navigate to “Agents” list.
2. Verify list is populated.
3. Click any agent to open detail view.
4. Confirm configuration fields render correctly.

**Expected Result:**
- No runtime errors.
- Agent information matches DB seed data.

**Status:** ✅ Implemented (Integration Test)  
**Notes:** Derived from `askable-dashboard.md` agent management description. Integration test implemented in `dashboard.integration.test.ts` (IT-DASH-002).

---

## Integration Test Plan for v0.1

This section references the **integration test plan for Askable v0.1**, which covers API routes, service boundaries (database, Redis, external services), and multi-component interactions.

**See:** [`integration-test-plan-v0.1.md`](./integration-test-plan-v0.1.md) for the complete integration test specification with detailed test cases, implementation status, and setup instructions.

---

## Regression Test Plan for v0.1

This section references the **regression test plan for Askable v0.1**, which ensures that critical user paths, API compatibility, bug fixes, and key features continue to work after code changes.

**See:** [`regression-test-plan-v0.1.md`](./regression-test-plan-v0.1.md) for the complete regression test specification with detailed test cases, implementation status, and execution guidelines.

### Regression Test Summary (v0.1)

| Category | Test Count | Priority | Status | Coverage |
|----------|-----------|----------|--------|----------|
| **Critical Path Regression** | 8 | Critical | ✅ Implemented | Core user journeys - See `src/__tests__/regression/critical/` and `e2e/regression/critical/` - **9/9 tests passing** |
| **API Compatibility Regression** | 10 | Critical/High | ✅ Implemented | API contracts - See `src/__tests__/regression/api/` - **12/12 tests passing** |
| **Bug Fix Regression** | 0 | High | ⏳ Not Started | Fixed bugs (to be added as bugs are fixed) |
| **Feature Regression** | 6 | High/Medium | ⏳ Not Started | v0.1-specific features (SRI integrity, Redis TTL, multi-language, origin validation, reranking, test cleanup) |
| **Total** | **24** | - | **✅ 18/24 Implemented (75%)** | **21 tests passing** (12 API + 9 critical path) |

**Key Regression Test Areas:**
- **Critical Paths:** Homepage → voice demo → waitlist signup, widget load → WebSocket connection, dashboard login → agent management, knowledge search flow, Exotel call flow, waitlist data integrity, WebSocket authentication, multi-tenant isolation
- **API Compatibility:** All major API endpoints (waitlist, widget session, voice proxy, knowledge search/indexing, Exotel, dashboard auth, conversation summarization, customer demo)
- **Bug Fixes:** Tests to be added as bugs are fixed to prevent reoccurrence
- **Features:** SRI integrity, Redis session management, multi-language support, origin validation, knowledge reranking, test data cleanup

**Implementation Priority:**
1. **Phase 1 (v0.1.1):** Critical Path Regression (8 tests)
2. **Phase 2 (v0.1.2):** API Compatibility Regression (10 tests)
3. **Phase 3 (v0.1.3):** Feature Regression (6 tests)
4. **Phase 4 (Ongoing):** Bug Fix Regression (added as bugs are fixed)

**Test Framework:**
- **E2E Tests:** Playwright (for browser-driven flows) - `playwright.config.ts` configured
- **API Tests:** Vitest (for API and service boundary tests) - `vitest.regression.config.mts` configured
- **Test Location:** 
  - API Tests: `apps/askable/src/__tests__/regression/api/` and `apps/askable/src/__tests__/regression/critical/`
  - E2E Tests: `apps/askable/e2e/regression/critical/`
- **Test Scripts:** ✅ All scripts added to `package.json`
  - `test:regression` - Run all regression tests (Vitest)
  - `test:regression:api` - Run API compatibility tests only
  - `test:regression:critical` - Run critical path tests only
  - `test:regression:features` - Run feature regression tests only
  - `test:e2e` - Run Playwright E2E tests
  - `test:e2e:ui` - Run Playwright with UI mode

### Integration Test Summary (v0.1)

| IT Group | Test Count | Priority | Status | Coverage | Implementation Notes |
|---------|-----------|----------|--------|----------|---------------------|
| **IT-1: Waitlist API** | 4 | Critical/High | ✅ Implemented | `/api/waitlist` endpoint, DB persistence | See `waitlist.integration.test.ts` - All 4 tests implemented |
| **IT-2: WebSocket Session Creation** | 5 | Critical/High | ✅ Implemented | Session APIs, Redis storage | See `session-creation.integration.test.ts` - All 5 tests implemented |
| **IT-3: WebSocket Authentication** | 5 | Critical/High | ✅ Implemented | JWT validation, tenant isolation | See `authentication.integration.test.ts` - All 5 tests implemented |
| **IT-4: Exotel Telephony Integration** | 4 | Critical/High | ✅ Implemented | VAPI URL, passthru, session creation | See `exotel.integration.test.ts` - All 4 tests implemented |
| **IT-5: Knowledge Service - Search** | 5 | High/Medium | 🟡 Mostly Complete | Vector/hybrid search, tenant isolation | See `search.integration.test.ts` - 4/5 tests implemented (IT-KS-002 hybrid search pending) |
| **IT-6: Knowledge Service - Indexing** | 5 | High/Medium | ✅ Implemented | Indexing APIs, Trigger.dev integration | See `indexing.integration.test.ts` - All 5 tests implemented |
| **IT-7: Database Operations** | 4 | Critical/High | ✅ Implemented | Prisma queries, multi-tenant isolation | See `database.integration.test.ts` - All 4 tests implemented |
| **IT-8: Dashboard API Integration** | 5 | High/Medium | ✅ Implemented | Agent APIs, authentication | See `dashboard.integration.test.ts` - All 5 tests implemented |
| **IT-9: Customer Demo Creation** | 2 | Medium | ✅ Implemented | Demo creation API | See `customer-demo.integration.test.ts` - All 2 tests implemented |
| **IT-10: Conversation Summarization** | 2 | Medium/Low | ✅ Implemented | Summary API | See `summarize.integration.test.ts` - All 2 tests implemented |
| **Total** | **41** | - | **✅ 40/41 Implemented (97.6%)** | - | 1 test pending: IT-KS-002 (Hybrid search) |

**Key Integration Test Areas:**
- API routes: Waitlist, WebSocket session creation, Knowledge search/indexing, Exotel telephony, Dashboard APIs
- Service boundaries: Prisma + Supabase (DB), Redis (sessions), Trigger.dev (background jobs)
- Authentication & Authorization: JWT validation, tenant isolation, session management
- External integrations: Exotel webhooks, knowledge-source service, Trigger.dev jobs

**Implementation Status (as of February 9, 2026):**
- ✅ **40 out of 41 integration tests implemented (97.6%)**
- 🟡 **1 test pending:** IT-KS-002 (Hybrid search with BM25 + vector reranking) - Requires knowledge-source hybrid mode configuration
- **Test Framework:** Vitest with `vitest.integration.config.mts`
- **Test Location:** `apps/askable/src/__tests__/integration/**/*.integration.test.ts`
- **Test Setup:** `apps/askable/src/test-utils/setup-integration-tests.ts` - Handles database connection, test tenant IDs, and cleanup
- **Current Test Results:** ✅ **144/144 tests passing (100%)** — All integration tests verified passing as of Feb 9, 2026. Duration ~255s. See `docs/v0.1/integration-test-plan-v0.1.md` for detailed results.

**Fixes applied (Feb 9, 2026):**
- File parallelism disabled (`fileParallelism: false`) to prevent cross-file cleanup issues
- Origin validation updated to match hostname with port
- Database, Dashboard, and Exotel tests recreate agents in `beforeEach` after cleanup
- JWT tests updated to read secret/expiration at call time
- Waitlist, session-creation, and knowledge search tests updated for resilience

**Test Data Cleanup:**
- Test cleanup function (`setup-integration-tests.ts`) automatically removes test data after each test
- Cleanup patterns include: `test-*`, `test-db-*`, `duplicate-*`, `metadata-*`, `CaseTest-*` email patterns
- Test tenant IDs are isolated using `TEST_TENANT_IDS` constants
- Database cleanup ensures no test data pollution between test runs

---

## Unit Test Plan for v0.1

This section defines the **unit test plan for Askable v0.1**, scoped to the highest‑value areas where we can add automated coverage quickly without heavy integration or E2E setup.

### Unit Test Implementation Status (v0.1)

| UT Group | Representative IDs | Status | Notes |
|---------|--------------------|--------|-------|
| **UT-1: Website Homepage & Industries Pages** | UT-WEB-001 – UT-WEB-004 | ✅ Implemented | `HeroSection.test.tsx` covers homepage hero + primary CTA (UT-WEB-001); header CTA covered via `askableWsState.test.tsx`; `IndustriesSection.test.tsx` validates industry tiles and `/industries/[slug]` links (UT-WEB-002/004). |
| **UT-2: askable-ws Widget** | UT-WID-WS-001 – UT-WID-WS-004 | ✅ Implemented | Entry CTA covered (`askableWsState.test.tsx` via `AskableHeader`), and internal widget state machine tested in `AskableWSWidgetComponent.test.tsx` (mic click transitions into “Connecting…” with mocked WebSocket/audio). |
| **UT-3: Knowledge Service (Search & Reranking)** | UT-KS-001 – UT-KS-004 | 🟡 Partially Implemented | `reranker.test.ts` covers hybrid-score behaviour, recency/content-length boosts, and deterministic ordering for equal scores using `rerankResults`. Tenant-scoping and query-normalization specific tests still pending. |
| **UT-4: `/askable/create-demo` Flow** | UT-DEMO-001 – UT-DEMO-003 | ✅ Implemented | `CreateDemoPage.test.tsx` covers disabled submit on empty URL, happy-path submit + success alert, and disabled button while request is in flight (UT-DEMO-001/003); `createDemoPayload.test.ts` verifies `buildCreateDemoPayload` maps form state → API DTO without leaking UI-only fields (UT-DEMO-002). |
| **UT-5: Exotel Phone Call Agent** | UT-EXO-001 – UT-EXO-003 | ✅ Implemented | `exotelAgentUtils.test.ts` (in `voice/exotel`) covers webhook validation errors for missing fields (UT-EXO-001), mapping `connected`/`start`/`stop` into internal call events (UT-EXO-002), and a closure decision helper `isConversationClosureMessage` to detect agent messages that should end the call (UT-EXO-003). |
| **UT-6: Voice-Proxy Backend** | UT-VP-001 – UT-VP-003 | 🟢 Mostly Implemented | Protocol detection (`detectProtocol.test.ts`) plus JWT token utilities (`jwtUtils.test.ts`) covering claims, invalid tokens, and token extraction. WS URL construction is indirectly exercised via route logic and can be expanded later if needed. |
| **UT-7: Website Waitlist Functionality** | UT-WAIT-001 – UT-WAIT-003 | ✅ Implemented | `WaitlistForm.test.tsx` covers valid submit, disabled state on empty email, and generic error handling on simulated API failure. |
| **UT-8: `/demo/[customer]` Pages** | UT-DEMO-CUST-001 – UT-DEMO-CUST-003 | ✅ Implemented | `customerDemoConfig.test.ts` verifies `getDemoConfigForCustomer` derives title, hero copy, and CTA URLs from agent config and returns null for unknown/absent config (UT-DEMO-CUST-001/002); `DemoHero.test.tsx` (lightweight mock) asserts that customer demo pages render a per-customer hero title and a “Start Voice Demo” CTA button (UT-DEMO-CUST-003). |

### Overview & Conventions

- **Framework:** Vitest (per `vitest.config.ts` for `apps/askable`).
- **Test location (Askable app):**
  - `apps/askable/src/__tests__/unit/**` for unit tests.
  - Coarse grouping by domain: `web/`, `widget/`, `api/`, `voice/`, `demo/`.
- **Test location (Knowledge Service):**
  - `apps/knowledge-service/src/__tests__/unit/**`.
- **File naming:** `*.test.ts` or `*.test.tsx` for React components.
- **Principles:**
  - Pure business logic first (deterministic functions, reducers, selectors, mappers).
  - React components tested with React Testing Library + JSDOM.
  - Heavy I/O (network, DB, WebSocket, audio) mocked at unit level.

### UT-1: Website Homepage & Industries Pages

**Scope:** Homepage hero, demo CTA, industries sections, and supporting presentational components.

- **Primary code under test (indicative):**
  - React components for homepage and industries pages (e.g. `HomePage`, `IndustriesSection`, `HeroSection`, `WaitlistSection`).
  - Simple helpers for building CTA URLs or feature lists.
- **Test directory:** `apps/askable/src/__tests__/unit/web/`.

**Unit Test Objectives**

- Validate that:
  - Hero and value‑prop copy render based on CMS/props.
  - Primary and secondary CTAs render with correct labels and `href`s.
  - Industries grid/lists map CMS data → UI tiles correctly (titles, descriptions, icons).
  - Optional sections are hidden when CMS flags disable them (feature flags / config).

**Representative Unit Test Cases**

- **UT-WEB-001:** `HomePage` renders hero, key value props, and primary CTA when provided CMS content.
- **UT-WEB-002:** `IndustriesSection` renders a tile per industry and uses industry slug in links.
- **UT-WEB-003:** `WaitlistSection` is not rendered when waitlist is disabled in CMS config.
- **UT-WEB-004:** Link builder helper generates `/demo/[customer]` URLs from slugs without malformed paths.

**Mocks & Fixtures**

- CMS content fixtures (homepage + industries) in `apps/askable/src/test-utils/fixtures/cms.ts`.
- Router and Next.js layout APIs mocked via `next/router` / `next/navigation` test helpers.

### UT-2: askable-ws Widget (Ignore Other Variants)

**Scope:** Core widget logic for `askable-ws` only – state machine, connection lifecycle, configuration parsing, and UI states.

- **Primary code under test (indicative):**
  - `askable-ws` React/TS component(s) and internal hooks.
  - Connection state machine / reducer (Idle → Connecting → Listening → Speaking → Error).
  - Configuration parsing utilities (dataset attributes → config object).
- **Test directory:** `apps/askable/src/__tests__/unit/widget/`.
- **Key difference from E2E:** No real WebSocket or audio; everything is mocked.

**Unit Test Objectives**

- Verify:
  - Given specific action sequences, the state machine transitions correctly.
  - User actions (mic click, stop, retry) dispatch expected internal events.
  - Config merging (defaults + host attributes + CMS config) yields correct final config.
  - Error conditions (timeout, auth error, transport error) move widget into visible error states.

**Representative Unit Test Cases**

- **UT-WID-WS-001:** State machine transitions `Idle → Connecting → Listening` on `connect` event sequence.
- **UT-WID-WS-002:** On `timeout` event, widget state becomes `Error` and exposes retry option.
- **UT-WID-WS-003:** Config helper merges default timeout (30s) with host overrides correctly.
- **UT-WID-WS-004:** When `language` is changed in props, widget shows correct language label and sends updated language in connection payload.

**Mocks & Fixtures**

- WebSocket mock implementing minimal `send`, `close`, and event callbacks.
- Audio API mocks (MediaStream, AudioContext) using simple stubs.
- Timer mocks (`vi.useFakeTimers()`) to simulate 30s timeout behavior instantly.

### UT-3: Knowledge Service (Search & Reranking)

**Scope:** Pure logic for search scoring, reranking, query normalization, and tenant scoping – independent of DB/Firecrawl.

- **Primary code under test (indicative):**
  - Functions computing hybrid scores (vector + BM25).
  - Reranking strategies and cut‑off filters.
  - Query normalization utilities (lowercasing, stop‑word removal, language handling).
  - Tenant/website scoping helpers.
- **Test directory:** `apps/knowledge-service/src/__tests__/unit/search/`.

**Unit Test Objectives**

- Ensure:
  - Hybrid scoring respects configured weights and boosts.
  - Reranker is deterministic for equal scores and stable under tie conditions.
  - Tenant scoping never returns documents from a different `tenantId`.
  - Edge cases (empty query, extremely long query) are handled gracefully.

**Representative Unit Test Cases**

- **UT-KS-001:** Hybrid scoring gives higher rank to documents with both BM25 and vector relevance versus only one signal.
- **UT-KS-002:** `scopeToTenant` filters out documents whose `tenantId` differs from requested tenant.
- **UT-KS-003:** Query normalization strips punctuation and applies lowercasing without losing non‑ASCII characters.
- **UT-KS-004:** Reranking preserves stable ordering for items with identical scores.

**Mocks & Fixtures**

- In‑memory fixtures of search results with various BM25/vector scores.
- Tenant IDs and website IDs sample data.

### UT-4: `/askable/create-demo` Flow

**Scope:** Client‑side logic and helpers used in the `/askable/create-demo` page – form validation, payload construction, and basic branching.

- **Primary code under test (indicative):**
  - `CreateDemoForm` component logic.
  - Validation utils for email, company name, website URL.
  - Payload builder for demo creation API call.
- **Test directory:** `apps/askable/src/__tests__/unit/demo/`.

**Unit Test Objectives**

- Confirm:
  - Required fields show errors when missing or invalid.
  - Valid input yields a correctly shaped payload for the API route.
  - UX flags (loading, disabled states) toggle based on props/state transitions.

**Representative Unit Test Cases**

- **UT-DEMO-001:** Invalid email or missing website URL prevents submission and shows error messages.
- **UT-DEMO-002:** `buildCreateDemoPayload` maps form state → API DTO without leaking internal UI‑only fields.
- **UT-DEMO-003:** Submit handler sets `isSubmitting` and disables the submit button while the request is in flight (simulated via resolved promise).

**Mocks & Fixtures**

- API client/mock for the demo creation endpoint.
- Form state fixtures with valid and invalid examples.

### UT-5: Exotel Phone Call Agent

**Scope:** Logic for mapping Exotel webhooks into internal voice agent messages and workflow decisions, independent of actual HTTP server.

- **Primary code under test (indicative):**
  - Exotel webhook parser/validator.
  - Mapper from Exotel payload → internal session/event format.
  - Decision logic for continuing/ending calls based on agent state.
- **Test directory:** `apps/askable/src/__tests__/unit/voice/exotel/`.

**Unit Test Objectives**

- Validate:
  - Webhook parser rejects malformed or incomplete payloads.
  - Valid webhook events produce the expected internal event structure.
  - Business rules for when to end or transfer a call behave correctly.

**Representative Unit Test Cases**

- **UT-EXO-001:** Missing required Exotel fields results in a validation error and no internal event.
- **UT-EXO-002:** Valid `connected` event becomes an internal `CALL_CONNECTED` event with correct identifiers.
- **UT-EXO-003:** Decision helper marks a call as completed when agent message indicates conversation closure.

**Mocks & Fixtures**

- JSON fixtures of Exotel webhook payloads (happy path + negative cases).

### UT-6: Voice-Proxy Backend

**Scope:** Pure functions and small units inside the voice‑proxy route/handlers – session creation, JWT payload building, and configuration validation.

- **Primary code under test (indicative):**
  - Session ID and JWT claims builder.
  - Validation for input parameters (siteId, fingerprint, language, tenantId).
  - WS URL constructor helper.
- **Test directory:** `apps/askable/src/__tests__/unit/voice/proxy/`.

**Unit Test Objectives**

- Ensure:
  - JWT claims include the correct tenant and session identifiers.
  - Invalid/missing inputs produce well‑typed validation errors (without leaking secrets).
  - Generated WS URLs follow the expected pattern and include token as query or header metadata.

**Representative Unit Test Cases**

- **UT-VP-001:** Valid request payload yields JWT claims with correct `tenantId`, `sessionId`, and expiry.
- **UT-VP-002:** Missing `siteId` or `fingerprint` results in a validation error before any DB/Redis calls.
- **UT-VP-003:** `buildWebSocketUrl` composes URL correctly for HTTP and HTTPS environments.

**Mocks & Fixtures**

- JWT secret and config values supplied via env vars mocked in tests.
- Clock/time mocked to test token expiry calculations.

### UT-7: Website Waitlist Functionality

**Scope:** Client‑side waitlist form logic and any shared helpers used to call the waitlist API.

- **Primary code under test (indicative):**
  - `WaitlistForm` React component.
  - Email validation utility.
  - Request wrapper calling `/api/waitlist`.
- **Test directory:** `apps/askable/src/__tests__/unit/web/waitlist/`.

**Unit Test Objectives**

- Confirm:
  - Form validation behaves as expected for valid/invalid emails.
  - Success and error states map to the correct UI feedback messages.
  - Request helper is invoked with correct method, path, and payload.

**Representative Unit Test Cases**

- **UT-WAIT-001:** Valid email triggers `onSubmit` with constructed payload and clears error messages.
- **UT-WAIT-002:** Invalid email keeps submit disabled or surfaces inline validation error.
- **UT-WAIT-003:** On simulated API failure, `WaitlistForm` shows a generic error message without exposing backend details.

**Mocks & Fixtures**

- HTTP client mock (e.g. `fetch` or Axios) with success and failure scenarios.
- Email input fixtures, including edge cases (plus signs, subdomains).

### UT-8: `/demo/[customer]` Pages

**Scope:** Dynamic demo pages that load configuration based on the `customer` slug and render tailored content.

- **Primary code under test (indicative):**
  - Config loader/selector that maps `customer` slug → demo configuration (agent, copy, CTA targets).
  - Presentational components that render per‑customer copy and assets.
- **Test directory:** `apps/askable/src/__tests__/unit/web/demo/`.

**Unit Test Objectives**

- Verify:
  - Known customer slugs resolve to the correct configuration.
  - Unknown or disabled customers fall back to a safe default (or 404/redirect) without runtime errors.
  - Critical CTAs and headings reflect the selected customer’s configuration.

**Representative Unit Test Cases**

- **UT-DEMO-CUST-001:** For a known `customer` slug, `getDemoConfigForCustomer` returns the expected title, hero copy, and CTA URLs.
- **UT-DEMO-CUST-002:** Unknown slug returns a null / default config and does not throw.
- **UT-DEMO-CUST-003:** `CustomerDemoPage` renders the correct hero title and CTA labels for a given config.

**Mocks & Fixtures**

- Demo configuration fixtures keyed by slug.
- Router params mock for `[customer]` dynamic route.

---

## Security Test Specifications (v0.1 Focus)

Security testing in v0.1 primarily exercises **JWT authentication, SRI, CSP, origin validation, and basic rate limiting**, drawing on `SECURITY.md` and `SECURITY_TEST_PLANS.md`.

### SEC-WS-001: JWT token validation for WebSocket connections

- **Category:** Authentication & Authorization  
- **Priority:** Critical  
- **Covers:** Token creation, signature verification, expiration.

Scenarios:
- Valid token → connection accepted (TC-WS-001).
- Expired token → rejected (TC-WS-002).
- Tampered token → rejected.
- Token for wrong tenant/site → rejected.

### SEC-WID-001: SRI and CSP enforcement for widget scripts

- **Category:** Data Protection / Supply Chain Security  
- **Priority:** High  
- **Covers:** Script integrity and CSP enforcement.

Scenarios:
- Correct SRI hash → script loads and executes (TC-WID-001).
- Modified script without updated hash → browser blocks load.
- CSP misconfigurations detected via manual/automated checks.

### SEC-API-001: Basic API input validation and error responses

- **Category:** Input Validation / API Security  
- **Priority:** High

Scenarios:
- Invalid waitlist email → 400 with generic validation error (no PII leak).
- Malformed API payloads to voice proxy/knowledge service return appropriate 4xx errors.

For more exhaustive cases, reference `SECURITY_TEST_PLANS.md`; this spec selects the **minimum critical subset** for v0.1.

---

## Regression Test Specifications (v0.1)

Regression tests ensure that existing functionality remains stable after code changes. See [`regression-test-plan-v0.1.md`](./regression-test-plan-v0.1.md) for the complete regression test plan.

**Current Status (as of February 5, 2026):**
- ✅ **18 out of 24 regression tests implemented (75%)**
- ✅ **21 tests passing (100% pass rate on implemented tests)**
- ✅ **API Compatibility Regression:** 12/12 tests passing
- ✅ **Critical Path Regression:** 9/9 tests passing
- ⏳ **Feature Regression:** 0/6 tests (pending Phase 3)
- ⏳ **Bug Fix Regression:** 0+ tests (ongoing as bugs are fixed)

### Key Regression Test Categories

1. **Critical Path Regression (8 tests)**
   - Complete user journeys that must always work
   - Examples: Homepage → demo → waitlist, widget connection flow, dashboard navigation

2. **API Compatibility Regression (10 tests)**
   - API contracts that external systems depend on
   - Examples: Waitlist API, widget session API, knowledge service API

3. **Bug Fix Regression (0+ tests)**
   - Tests that prevent reoccurrence of fixed bugs
   - To be added as bugs are fixed

4. **Feature Regression (6 tests)**
   - Key v0.1-specific features that must remain functional
   - Examples: SRI integrity, Redis TTL, multi-language support

### Regression Test Execution

Regression tests should be run:
- **Before every release** (manual trigger)
- **On pull requests** targeting main branch (automated)
- **After critical bug fixes** (automated)

**Status:** ✅ **18/24 Tests Implemented (75%)** - Critical Path and API Compatibility tests implemented and passing.

**Current Test Results (as of February 9, 2026):**
- ✅ **API Compatibility Regression:** 12/12 tests passing (100%)
- ✅ **Critical Path Regression:** 9/9 tests passing (100%)
- ✅ **Total Regression Tests:** 21/21 tests passing (100%) — All implemented regression tests verified passing
- ⏳ **Feature Regression:** 0/6 tests (pending Phase 3)
- ⏳ **Bug Fix Regression:** 0+ tests (ongoing as bugs are fixed)

**Test Locations:**
- API Tests: `src/__tests__/regression/api/api-compatibility.regression.test.ts`
- Critical Path Tests: `src/__tests__/regression/critical/critical-paths.regression.test.ts`
- E2E Tests: `e2e/regression/critical/` (Playwright)

**Run Tests:**
```bash
npm run test:regression          # Run all regression tests
npm run test:regression:api      # Run API compatibility tests only
npm run test:regression:critical # Run critical path tests only
```

---

## Performance Test Specifications (Baseline v0.1)

### PERF-WS-001: WebSocket connection latency under normal load

**Category:** Load Testing (Light)  
