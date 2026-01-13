# Exotel Phone Number to Agent ID Mapping - Testing Guide

## Overview
This document outlines all existing functionality affected by the phone number to agent ID mapping feature and identifies all features that require testing.

## Affected Functionality

### 1. **Outbound Call Creation** (`/api/exotel/create-call`)
**Impact:** HIGH - Core functionality modified

**Changes:**
- Now performs Redis lookup for agent ID based on phone number
- Passes agent ID as query parameter in applet URL if found
- Falls back gracefully if no mapping exists

**Affected Flow:**
```
User/System → POST /api/exotel/create-call
  → Lookup agentId from phoneNumber (NEW)
  → Build applet URL with agentId query param (NEW)
  → Exotel API call
  → Exotel applet receives agentId in custom_parameters
```

**Dependencies:**
- Redis connection and phone number mappings
- Exotel applet configuration (must handle agentId parameter)
- Agent configuration lookup (`getAgentConfigBySiteId`)

---

### 2. **Inbound Call Handling** (`/api/exotel/get-vapi-url`)
**Impact:** HIGH - Core functionality modified

**Changes:**
- Now performs Redis lookup for agent ID based on "From" phone number
- Priority order: Query params → Phone lookup → Env var → Default
- Changed default fallback from `'test-widget-agent-001'` to `'askable-phone-agent'`

**Affected Flow:**
```
Exotel → GET /api/exotel/get-vapi-url?From=08197991999
  → Lookup agentId from "From" phone number (NEW)
  → Get agent config by siteId
  → Create session in Redis
  → Return WebSocket URL
```

**Dependencies:**
- Redis connection and phone number mappings
- Agent configuration lookup
- Session storage
- WebSocket server

---

### 3. **WebSocket Session Creation** (`exotel-handler.ts`)
**Impact:** MEDIUM - Indirectly affected

**Changes:**
- Receives agentId from Exotel custom_parameters (passed via applet URL)
- Session creation depends on correct agentId being passed

**Affected Flow:**
```
Exotel → WebSocket connection
  → Start event with custom_parameters (includes agentId from applet URL)
  → createSessionFromExotelParams() extracts agentId
  → getAgentConfigBySiteId() validates agent exists
  → Session created with agent configuration
```

**Dependencies:**
- Exotel applet correctly passing agentId in custom_parameters
- Agent configuration must exist for the agentId
- System prompt and API key configuration

---

### 4. **Phone Number Management** (New Feature)
**Impact:** NEW - No existing functionality, but affects all call flows

**New Components:**
- `/exotel/add-phone-number` - Form page for associating phone numbers
- `/api/exotel/add-phone-number` - API endpoint for storing mappings
- `lib/phone.ts` - Phone number utilities and Redis operations

**Affected Flow:**
```
Admin → Form submission
  → POST /api/exotel/add-phone-number
  → Normalize phone number (handle leading 0)
  → Store in Redis: exotel:phone:agent:{normalizedPhone}
  → Used by create-call and get-vapi-url routes
```

---

### 5. **Agent Configuration Lookup** (`getAgentConfigBySiteId`)
**Impact:** MEDIUM - Indirectly affected

**Changes:**
- Now receives agent IDs from phone number lookups
- Must handle agent IDs that may not exist in database
- Returns null if agent not found (causes 404 in get-vapi-url)

**Affected Scenarios:**
- Phone number mapped to non-existent agent ID
- Phone number mapped to inactive agent
- Phone number mapped to agent with missing configuration

---

### 6. **Test Call Page** (`/exotel/test-call`)
**Impact:** LOW - No code changes, but behavior may differ

**Changes:**
- Calls to `/api/exotel/create-call` now automatically include agentId if phone number is mapped
- Test calls may route to different agents than before

---

## Testing Requirements

### A. Phone Number Mapping Management

#### A1. Form Page (`/exotel/add-phone-number`)
- [ ] **Page loads correctly** - Form displays with phone number and agent ID fields
- [ ] **Form validation** - Required fields validation works
- [ ] **Submit with valid data** - Success message and form clears
- [ ] **Submit with invalid phone number** - Error handling
- [ ] **Submit with invalid agent ID** - Error handling
- [ ] **Submit with missing fields** - Validation errors
- [ ] **Network error handling** - Graceful error display

#### A2. API Endpoint (`/api/exotel/add-phone-number`)
- [ ] **Store valid mapping** - Phone number and agent ID stored in Redis
- [ ] **Phone number normalization** - Leading 0 handling (8197991999 → 08197991999)
- [ ] **Duplicate phone numbers** - Overwrites existing mapping
- [ ] **Invalid phone number format** - Returns 400 error
- [ ] **Missing agent ID** - Returns 400 error
- [ ] **Redis connection failure** - Error handling and logging
- [ ] **CORS headers** - OPTIONS request handled correctly

#### A3. Phone Number Utilities (`lib/phone.ts`)
- [ ] **normalizePhoneNumber()** - Handles various formats:
  - [ ] 10-digit without leading 0: `8197991999` → `08197991999`
  - [ ] 11-digit with leading 0: `08197991999` → `08197991999` (unchanged)
  - [ ] With country code: `+918197991999` → `08197991999`
  - [ ] With spaces/dashes: `8197 991 999` → `08197991999`
- [ ] **getPhoneNumberVariations()** - Returns correct variations for lookup
- [ ] **getAgentIdFromPhoneNumber()** - Lookup works with all variations
- [ ] **storePhoneNumberMapping()** - Stores in Redis with correct key format
- [ ] **deletePhoneNumberMapping()** - Removes mapping correctly

---

### B. Outbound Call Creation (`/api/exotel/create-call`)

#### B1. Phone Number Lookup
- [ ] **Phone number with mapping** - Agent ID found and passed in applet URL
- [ ] **Phone number without mapping** - Falls back gracefully, no agent ID in URL
- [ ] **Phone number with leading 0** - Lookup works correctly (08197991999)
- [ ] **Phone number without leading 0** - Lookup works correctly (8197991999)
- [ ] **Redis lookup failure** - Logs warning, continues without agent ID
- [ ] **Multiple phone number formats** - All variations checked

#### B2. Applet URL Construction
- [ ] **Agent ID in applet URL** - `?agentId={agentId}` added when found
- [ ] **No agent ID in applet URL** - Query param omitted when not found
- [ ] **URL encoding** - Agent ID properly encoded in URL
- [ ] **Applet URL format** - Correct format: `http://my.exotel.com/{accountSid}/exoml/start_voice/{appletId}?agentId={agentId}`

#### B3. Exotel API Integration
- [ ] **Call creation with agent ID** - Exotel receives applet URL with agentId
- [ ] **Call creation without agent ID** - Exotel receives applet URL without agentId
- [ ] **Exotel API response** - Call created successfully
- [ ] **Exotel API error** - Error handling and logging

#### B4. Logging and Monitoring
- [ ] **Agent ID found** - Logs success with phone number and agent ID
- [ ] **Agent ID not found** - Logs info message
- [ ] **Lookup error** - Logs warning with error details
- [ ] **Applet URL logged** - Includes agent ID status in logs

---

### C. Inbound Call Handling (`/api/exotel/get-vapi-url`)

#### C1. Phone Number Lookup Priority
- [ ] **Query param siteId/agentId** - Takes highest priority
- [ ] **Phone number lookup** - Used when query params not provided
- [ ] **Environment variable** - Used when phone lookup fails
- [ ] **Default fallback** - Uses `'askable-phone-agent'` (changed from `'test-widget-agent-001'`)

#### C2. Phone Number Lookup Scenarios
- [ ] **Phone number with mapping** - Agent ID found and used
- [ ] **Phone number without mapping** - Falls back to env var/default
- [ ] **Phone number with leading 0** - Lookup works (08197991999)
- [ ] **Phone number without leading 0** - Lookup works (8197991999)
- [ ] **Redis lookup failure** - Logs warning, uses fallback
- [ ] **Empty "From" parameter** - Skips lookup, uses fallback

#### C3. Agent Configuration Validation
- [ ] **Valid agent ID** - Agent config found, session created
- [ ] **Invalid agent ID** - Returns 404 "Agent not found or inactive"
- [ ] **Agent ID from phone lookup** - Validated against database
- [ ] **Agent ID from query param** - Validated against database
- [ ] **Agent ID from env var** - Validated against database

#### C4. Session Creation
- [ ] **Session created with correct agent ID** - From phone lookup
- [ ] **Session created with fallback agent ID** - When lookup fails
- [ ] **Session stored in Redis** - Correct key format and data
- [ ] **WebSocket URL generated** - Includes correct session ID

#### C5. Logging and Monitoring
- [ ] **Agent ID found from phone** - Logs success with phone and agent ID
- [ ] **Agent ID not found** - Logs info with fallback message
- [ ] **Lookup error** - Logs warning with error details
- [ ] **Agent validation failure** - Logs error with siteId

---

### D. WebSocket Session Handling (`exotel-handler.ts`)

#### D1. Custom Parameters Extraction
- [ ] **Agent ID from applet URL** - Extracted from custom_parameters in start event
- [ ] **Agent ID passed correctly** - From create-call → Exotel applet → WebSocket
- [ ] **Missing agent ID** - Session creation fails gracefully
- [ ] **Invalid agent ID** - Session creation fails with error

#### D2. Session Creation Flow
- [ ] **Session created from custom params** - When agent ID provided
- [ ] **Agent config lookup** - Uses agent ID from custom params
- [ ] **System prompt loaded** - From agent configuration
- [ ] **Session stored** - In Redis with correct data

#### D3. Agent Configuration
- [ ] **Valid agent** - Session created successfully
- [ ] **Invalid agent** - Session creation fails, WebSocket closes
- [ ] **Inactive agent** - Session creation fails
- [ ] **Missing system prompt** - Uses default prompt

---

### E. Integration Testing

#### E1. End-to-End Outbound Call Flow
- [ ] **Map phone number** - Store mapping via form
- [ ] **Create outbound call** - Call `/api/exotel/create-call` with mapped phone
- [ ] **Verify applet URL** - Contains agent ID query parameter
- [ ] **Exotel processes call** - Applet receives agent ID
- [ ] **WebSocket connection** - Exotel connects with agent ID in custom params
- [ ] **Session created** - Correct agent configuration loaded
- [ ] **Call proceeds** - Voice AI responds with correct agent behavior

#### E2. End-to-End Inbound Call Flow
- [ ] **Map phone number** - Store mapping via form
- [ ] **Inbound call received** - Exotel calls `/api/exotel/get-vapi-url` with "From" phone
- [ ] **Phone lookup succeeds** - Agent ID found from Redis
- [ ] **Session created** - With correct agent ID
- [ ] **WebSocket URL returned** - Exotel connects
- [ ] **Call proceeds** - Voice AI responds with correct agent behavior

#### E3. Fallback Scenarios
- [ ] **No phone mapping** - Calls use default agent
- [ ] **Invalid agent ID in mapping** - Falls back to default
- [ ] **Redis unavailable** - Calls continue with fallback
- [ ] **Multiple phone formats** - All formats resolve to same agent

---

### F. Edge Cases and Error Handling

#### F1. Phone Number Formats
- [ ] **International format** - `+918197991999`
- [ ] **With spaces** - `8197 991 999`
- [ ] **With dashes** - `8197-991-999`
- [ ] **With parentheses** - `(8197) 991-999`
- [ ] **Leading zeros** - `08197991999` (Exotel format)
- [ ] **Without leading zero** - `8197991999`
- [ ] **Invalid formats** - Error handling

#### F2. Redis Scenarios
- [ ] **Redis connection failure** - Graceful degradation
- [ ] **Redis timeout** - Error handling
- [ ] **Redis key expiration** - Mapping lost (if TTL set)
- [ ] **Concurrent writes** - Last write wins

#### F3. Agent Configuration
- [ ] **Agent deleted** - Phone mapping points to non-existent agent
- [ ] **Agent deactivated** - Phone mapping points to inactive agent
- [ ] **Agent configuration missing** - System prompt defaults
- [ ] **Multiple agents with same phone** - Last mapping wins

#### F4. Exotel Integration
- [ ] **Exotel applet doesn't support agentId** - Parameter ignored
- [ ] **Exotel strips query params** - Agent ID lost (should use CustomField instead)
- [ ] **Exotel custom_parameters format** - Correct extraction
- [ ] **Exotel API errors** - Proper error handling

---

### G. Performance Testing

#### G1. Redis Lookup Performance
- [ ] **Lookup latency** - < 10ms for Redis lookup
- [ ] **Concurrent lookups** - Multiple simultaneous requests
- [ ] **Redis connection pooling** - Efficient connection reuse

#### G2. API Response Times
- [ ] **create-call with lookup** - < 100ms additional latency
- [ ] **get-vapi-url with lookup** - < 100ms additional latency
- [ ] **No lookup (cached)** - Minimal overhead

---

### H. Security Testing

#### H1. Input Validation
- [ ] **Phone number injection** - SQL/NoSQL injection prevention
- [ ] **Agent ID injection** - XSS/injection prevention
- [ ] **Phone number sanitization** - Only digits allowed
- [ ] **Agent ID validation** - Format validation

#### H2. Access Control
- [ ] **Form page access** - Authentication required (if applicable)
- [ ] **API endpoint access** - CORS and authentication
- [ ] **Redis key access** - Proper key namespacing

---

### I. Regression Testing

#### I1. Existing Functionality
- [ ] **Outbound calls without mapping** - Still work as before
- [ ] **Inbound calls without mapping** - Still work as before
- [ ] **Query param agent ID** - Still takes priority
- [ ] **Environment variable fallback** - Still works
- [ ] **Default agent fallback** - Uses new default `'askable-phone-agent'`

#### I2. Backward Compatibility
- [ ] **Existing phone number formats** - Still supported
- [ ] **Existing agent IDs** - Still work
- [ ] **Existing Exotel applets** - Still compatible (agentId optional)

---

## Test Data Requirements

### Phone Number Mappings
- Valid 10-digit: `8197991999` → `agent-001`
- Valid 11-digit with 0: `08197991999` → `agent-001`
- International format: `+918197991999` → `agent-002`
- Invalid agent: `8197991998` → `non-existent-agent`
- No mapping: `8197991997` → (no mapping)

### Agent IDs
- Valid active agent: `test-widget-agent-001`
- Valid active agent: `askable-phone-agent` (new default)
- Invalid agent: `non-existent-agent`
- Inactive agent: `inactive-agent-001`

---

## Monitoring and Alerts

### Key Metrics to Monitor
1. **Phone lookup success rate** - % of calls with successful lookup
2. **Phone lookup latency** - Average Redis lookup time
3. **Agent ID resolution** - % of calls with valid agent ID
4. **Fallback usage** - % of calls using default agent
5. **Redis errors** - Count of Redis connection/lookup failures

### Logs to Monitor
- `✅ [Exotel] Agent ID found for phone number` - Successful lookups
- `ℹ️ [Exotel] No agent ID found for phone number` - Lookup failures
- `⚠️ [Exotel] Error looking up agent ID` - Redis errors
- `❌ [Exotel] Agent not found` - Invalid agent ID

---

## Rollback Plan

If issues are discovered:
1. **Disable phone lookup** - Comment out lookup code, use fallback only
2. **Remove phone mappings** - Clear Redis keys: `exotel:phone:agent:*`
3. **Revert default agent** - Change back to `'test-widget-agent-001'`
4. **Revert code changes** - Git revert if necessary

---

## Deployment Checklist

- [ ] Redis connection tested
- [ ] Phone number utilities tested
- [ ] Form page tested
- [ ] API endpoints tested
- [ ] Outbound call flow tested
- [ ] Inbound call flow tested
- [ ] Error handling tested
- [ ] Logging verified
- [ ] Monitoring configured
- [ ] Documentation updated
- [ ] Rollback plan ready
