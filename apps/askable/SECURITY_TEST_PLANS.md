# Security Features - Feature & Test Plans

**Version:** 1.0  
**Last Updated:** 2024  
**Status:** Active Development

This document contains detailed feature descriptions and comprehensive test plans for each security enhancement implemented in the Askable WS Widget.

---

## Table of Contents

1. [Item 1.1: WebSocket Authentication Tokens](#item-11-websocket-authentication-tokens)
2. [Item 2.1: Content Security Policy (CSP) Headers](#item-21-content-security-policy-csp-headers)
3. [Item 2.2: Subresource Integrity (SRI)](#item-22-subresource-integrity-sri)
4. [Future Items](#future-items)

---

## Item 1.1: WebSocket Authentication Tokens

### Feature Description

**Objective**: Implement cryptographic JWT token authentication for WebSocket connections to prevent unauthorized access and session hijacking.

**Status**: ✅ **COMPLETED**

**Implementation Summary**:
- JWT tokens are generated during session creation via `/api/voice/proxy` endpoint
- Tokens are included in the WebSocket URL as a query parameter
- WebSocket server validates tokens before establishing connections
- Invalid or expired tokens result in connection rejection

**Key Components**:
1. **JWT Token Generation** (`src/lib/jwt.ts`, `src/lib/jwt.js`)
   - Generates HS256-signed JWT tokens
   - Includes: `sessionId`, `siteId`, hashed `fingerprint`
   - 1-hour expiration (matches session TTL)

2. **API Route** (`src/app/api/voice/proxy/route.ts`)
   - Generates token during session creation
   - Embeds token in WebSocket URL
   - Returns token in response

3. **WebSocket Server** (`ws-server.js`)
   - Extracts token from URL query parameters
   - Validates token signature and expiration
   - Validates token `sessionId` matches URL `sessionId`
   - Rejects invalid connections

4. **Widget** (`src/widget/askable-ws.tsx`)
   - Uses `wsUrl` from API response (token included automatically)

**Security Benefits**:
- Prevents unauthorized WebSocket connections
- Prevents session hijacking
- Ensures token-bound session access
- Token expiration limits attack window

---

### Test Plan

#### Test Environment Setup

**Prerequisites**:
- Node.js environment with `jsonwebtoken` package installed
- Redis instance running for session storage
- WebSocket server running (`ws-server.js`)
- API server running (Next.js)
- Test client (browser or WebSocket client)

**Environment Variables**:
```bash
JWT_SECRET=test-secret-key-change-in-production
UPSTASH_REDIS_URL=<redis-url>
UPSTASH_REDIS_TOKEN=<redis-token>
GOOGLE_GENERATIVE_AI_API_KEY=<api-key>
```

**Test Data**:
- Valid `siteId` with agent configuration
- Valid browser fingerprint
- Test language: `en`

---

#### Test Cases

### TC-1.1.1: Token Generation - Valid Request

**Objective**: Verify JWT token is generated correctly for valid session creation request

**Preconditions**:
- API server is running
- Valid agent configuration exists for test `siteId`
- Redis is accessible

**Test Steps**:
1. Send POST request to `/api/voice/proxy` with:
   ```json
   {
     "siteId": "test-site-id",
     "fingerprint": "test-fingerprint-123",
     "language": "en"
   }
   ```
2. Include valid `Origin` header matching agent's allowed domains
3. Receive response

**Expected Results**:
- ✅ Status code: `200 OK`
- ✅ Response contains `wsUrl` with `token` query parameter
- ✅ Response contains `sessionId`
- ✅ Response contains `token` field
- ✅ Token is valid JWT format (3 parts separated by dots)
- ✅ Token can be decoded and contains: `sessionId`, `siteId`, `fingerprint`, `exp`, `iat`
- ✅ Token expiration is approximately 1 hour from now

**Validation**:
```javascript
// Decode token (without verification)
const tokenParts = response.token.split('.');
assert(tokenParts.length === 3, 'Token has 3 parts');

const payload = JSON.parse(atob(tokenParts[1]));
assert(payload.sessionId === response.sessionId, 'SessionId matches');
assert(payload.siteId === 'test-site-id', 'SiteId matches');
assert(payload.fingerprint, 'Fingerprint exists');
assert(payload.exp, 'Expiration exists');
assert(payload.iat, 'Issued at exists');

const expirationTime = new Date(payload.exp * 1000);
const now = new Date();
const oneHour = 60 * 60 * 1000;
assert(Math.abs(expirationTime - now - oneHour) < 60000, 'Expiration ~1 hour');
```

---

### TC-1.1.2: Token in WebSocket URL

**Objective**: Verify token is correctly embedded in WebSocket URL

**Preconditions**:
- TC-1.1.1 passed (valid token generated)

**Test Steps**:
1. Extract `wsUrl` from API response
2. Parse URL to extract query parameters
3. Verify token parameter exists

**Expected Results**:
- ✅ `wsUrl` contains `token` query parameter
- ✅ Token value matches response `token` field
- ✅ Token is URL-encoded correctly
- ✅ URL format: `ws://host/api/voice/ws?sessionId=...&protocol=website&token=...`

**Validation**:
```javascript
const url = new URL(response.wsUrl);
const token = url.searchParams.get('token');
assert(token, 'Token exists in URL');
assert(token === response.token, 'Token matches response');
assert(url.searchParams.get('sessionId'), 'SessionId exists');
assert(url.searchParams.get('protocol') === 'website', 'Protocol is website');
```

---

### TC-1.1.3: WebSocket Connection - Valid Token

**Objective**: Verify WebSocket connection succeeds with valid token

**Preconditions**:
- TC-1.1.1 passed (valid token generated)
- WebSocket server is running
- Session exists in Redis

**Test Steps**:
1. Extract `wsUrl` from API response (contains token)
2. Establish WebSocket connection using `wsUrl`
3. Wait for connection to open
4. Send test message
5. Verify connection is active

**Expected Results**:
- ✅ WebSocket connection opens successfully
- ✅ Connection state: `OPEN`
- ✅ No error events fired
- ✅ Can send and receive messages
- ✅ Server logs show token validation success

**Validation**:
```javascript
const ws = new WebSocket(response.wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    assert(ws.readyState === WebSocket.OPEN, 'Connection is open');
    resolve();
  };
  ws.onerror = (error) => reject(error);
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});

// Verify connection is active
assert(ws.readyState === WebSocket.OPEN, 'Connection remains open');
ws.close();
```

---

### TC-1.1.4: WebSocket Connection - Missing Token

**Objective**: Verify WebSocket connection is rejected when token is missing

**Preconditions**:
- WebSocket server is running
- Session exists in Redis

**Test Steps**:
1. Create WebSocket URL without token parameter:
   ```
   ws://host/api/voice/ws?sessionId=test-session&protocol=website
   ```
2. Attempt to establish WebSocket connection
3. Wait for connection result

**Expected Results**:
- ⚠️ Connection may succeed (backward compatibility warning logged)
- ⚠️ Server logs warning: "No token provided for website protocol"
- ⚠️ In future versions: Connection rejected with close code `1008` and reason "Token required"

**Note**: Currently allows connection for backward compatibility, but logs warning. Future versions will require token.

**Validation**:
```javascript
const wsUrl = `ws://host/api/voice/ws?sessionId=test-session&protocol=website`;
const ws = new WebSocket(wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    // Currently allowed (backward compatibility)
    console.warn('Connection allowed without token (backward compatibility)');
    resolve();
  };
  ws.onerror = (error) => {
    // Future: Should reject
    console.log('Connection rejected (expected in future)');
    resolve();
  };
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});
```

---

### TC-1.1.5: WebSocket Connection - Invalid Token Signature

**Objective**: Verify WebSocket connection is rejected with invalid token signature

**Preconditions**:
- WebSocket server is running
- Valid session exists in Redis

**Test Steps**:
1. Generate token with wrong secret:
   ```javascript
   const invalidToken = jwt.sign({ sessionId: 'test' }, 'wrong-secret');
   ```
2. Create WebSocket URL with invalid token:
   ```
   ws://host/api/voice/ws?sessionId=test-session&protocol=website&token=<invalid-token>
   ```
3. Attempt to establish WebSocket connection

**Expected Results**:
- ✅ Connection is rejected
- ✅ Close code: `1008` (Policy Violation)
- ✅ Close reason: "Invalid authentication token"
- ✅ Server logs error: "Token verification failed: invalid signature"

**Validation**:
```javascript
const invalidToken = jwt.sign(
  { sessionId: 'test-session', siteId: 'test-site', fingerprint: 'test' },
  'wrong-secret'
);
const wsUrl = `ws://host/api/voice/ws?sessionId=test-session&protocol=website&token=${invalidToken}`;
const ws = new WebSocket(wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    reject(new Error('Connection should be rejected'));
  };
  ws.onerror = (error) => {
    resolve(); // Expected
  };
  ws.onclose = (event) => {
    assert(event.code === 1008, 'Close code is 1008');
    assert(event.reason.includes('Invalid authentication token'), 'Reason mentions invalid token');
    resolve();
  };
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});
```

---

### TC-1.1.6: WebSocket Connection - Expired Token

**Objective**: Verify WebSocket connection is rejected with expired token

**Preconditions**:
- WebSocket server is running
- Valid session exists in Redis

**Test Steps**:
1. Generate expired token:
   ```javascript
   const expiredToken = jwt.sign(
     { sessionId: 'test-session', siteId: 'test-site', fingerprint: 'test' },
     JWT_SECRET,
     { expiresIn: '-1h' } // Expired 1 hour ago
   );
   ```
2. Create WebSocket URL with expired token
3. Attempt to establish WebSocket connection

**Expected Results**:
- ✅ Connection is rejected
- ✅ Close code: `1008`
- ✅ Close reason: "Invalid authentication token"
- ✅ Server logs error: "Token expired"

**Validation**:
```javascript
const expiredToken = jwt.sign(
  { sessionId: 'test-session', siteId: 'test-site', fingerprint: 'test' },
  process.env.JWT_SECRET,
  { expiresIn: '-1h' }
);
const wsUrl = `ws://host/api/voice/ws?sessionId=test-session&protocol=website&token=${expiredToken}`;
const ws = new WebSocket(wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    reject(new Error('Connection should be rejected'));
  };
  ws.onclose = (event) => {
    assert(event.code === 1008, 'Close code is 1008');
    resolve();
  };
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});
```

---

### TC-1.1.7: WebSocket Connection - Token SessionId Mismatch

**Objective**: Verify WebSocket connection is rejected when token sessionId doesn't match URL sessionId

**Preconditions**:
- WebSocket server is running
- Valid session exists in Redis

**Test Steps**:
1. Generate token with `sessionId: 'token-session-123'`
2. Create WebSocket URL with different `sessionId: 'url-session-456'`:
   ```
   ws://host/api/voice/ws?sessionId=url-session-456&protocol=website&token=<token-with-different-sessionId>
   ```
3. Attempt to establish WebSocket connection

**Expected Results**:
- ✅ Connection is rejected
- ✅ Close code: `1008`
- ✅ Close reason: "Token session mismatch"
- ✅ Server logs error: "Token sessionId mismatch"

**Validation**:
```javascript
const token = jwt.sign(
  { sessionId: 'token-session-123', siteId: 'test-site', fingerprint: 'test' },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);
const wsUrl = `ws://host/api/voice/ws?sessionId=url-session-456&protocol=website&token=${token}`;
const ws = new WebSocket(wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    reject(new Error('Connection should be rejected'));
  };
  ws.onclose = (event) => {
    assert(event.code === 1008, 'Close code is 1008');
    assert(event.reason.includes('Token session mismatch'), 'Reason mentions session mismatch');
    resolve();
  };
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});
```

---

### TC-1.1.8: Token Expiration - Time-based Validation

**Objective**: Verify token expires after 1 hour

**Preconditions**:
- Valid token generated

**Test Steps**:
1. Generate token and decode payload
2. Extract `exp` (expiration timestamp)
3. Calculate time until expiration
4. Verify expiration is approximately 1 hour from `iat`

**Expected Results**:
- ✅ `exp` - `iat` = 3600 seconds (1 hour)
- ✅ Token expires exactly 1 hour after issuance

**Validation**:
```javascript
const token = response.token;
const payload = JSON.parse(atob(token.split('.')[1]));

const expirationSeconds = payload.exp - payload.iat;
assert(expirationSeconds === 3600, 'Token expires in 1 hour (3600 seconds)');

const expirationDate = new Date(payload.exp * 1000);
const issuedDate = new Date(payload.iat * 1000);
const diffHours = (expirationDate - issuedDate) / (1000 * 60 * 60);
assert(Math.abs(diffHours - 1) < 0.01, 'Expiration is ~1 hour from issuance');
```

---

### TC-1.1.9: Token Fingerprint Hashing

**Objective**: Verify fingerprint is hashed before inclusion in token

**Preconditions**:
- Valid token generated with known fingerprint

**Test Steps**:
1. Generate token with fingerprint: `original-fingerprint-123`
2. Decode token payload
3. Compare token `fingerprint` with original fingerprint

**Expected Results**:
- ✅ Token `fingerprint` is different from original (hashed)
- ✅ Token `fingerprint` is base64-encoded substring (32 chars max)
- ✅ Original fingerprint is not exposed in token

**Validation**:
```javascript
const originalFingerprint = 'original-fingerprint-123';
const response = await createSession({ fingerprint: originalFingerprint });
const token = response.token;
const payload = JSON.parse(atob(token.split('.')[1]));

assert(payload.fingerprint !== originalFingerprint, 'Fingerprint is hashed');
assert(payload.fingerprint.length <= 32, 'Hashed fingerprint is <= 32 chars');
assert(payload.fingerprint.match(/^[A-Za-z0-9+/=]+$/), 'Fingerprint is base64-like');
```

---

### TC-1.1.10: Multiple Concurrent Connections - Same Token

**Objective**: Verify same token can be used for multiple concurrent connections (if needed)

**Preconditions**:
- Valid token generated
- WebSocket server supports concurrent connections

**Test Steps**:
1. Generate token via API
2. Create multiple WebSocket connections using same token and sessionId
3. Verify all connections succeed

**Expected Results**:
- ✅ All connections succeed (if server allows concurrent connections per session)
- ⚠️ Or: Only first connection succeeds, subsequent connections rejected (if server enforces single connection per session)

**Note**: Behavior depends on server implementation. Current implementation may allow multiple connections.

**Validation**:
```javascript
const token = response.token;
const sessionId = response.sessionId;
const wsUrl = `ws://host/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${token}`;

const connections = [];
for (let i = 0; i < 3; i++) {
  const ws = new WebSocket(wsUrl);
  connections.push(ws);
}

await Promise.all(connections.map(ws => 
  new Promise((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = reject;
    setTimeout(() => reject(new Error('Timeout')), 5000);
  })
));

// All connections should succeed (or be rejected based on server policy)
connections.forEach(ws => ws.close());
```

---

### TC-1.1.11: Token Extraction from Authorization Header

**Objective**: Verify token can be extracted from Authorization header (future enhancement)

**Preconditions**:
- WebSocket server supports Authorization header extraction

**Test Steps**:
1. Create WebSocket connection with Authorization header:
   ```
   Authorization: Bearer <token>
   ```
2. Verify token is extracted and validated

**Expected Results**:
- ⚠️ Currently: Token extraction from header may not be implemented
- ✅ Future: Token extracted from header if query parameter not present
- ✅ Token validation works same as query parameter

**Note**: Current implementation focuses on query parameter. Authorization header support is planned.

---

### TC-1.1.12: Exotel Protocol - Token Optional

**Objective**: Verify Exotel protocol connections work without token (backward compatibility)

**Preconditions**:
- WebSocket server is running
- Exotel protocol handler is available

**Test Steps**:
1. Create WebSocket connection with Exotel protocol:
   ```
   ws://host/api/voice/ws?sessionId=exotel-session&protocol=exotel
   ```
2. No token provided
3. Verify connection succeeds

**Expected Results**:
- ✅ Connection succeeds (Exotel protocol doesn't require token)
- ✅ No token validation errors logged
- ✅ Exotel handler processes connection normally

**Validation**:
```javascript
const wsUrl = `ws://host/api/voice/ws?sessionId=exotel-session&protocol=exotel`;
const ws = new WebSocket(wsUrl);

await new Promise((resolve, reject) => {
  ws.onopen = () => {
    assert(ws.readyState === WebSocket.OPEN, 'Connection is open');
    resolve();
  };
  ws.onerror = reject;
  
  setTimeout(() => reject(new Error('Connection timeout')), 5000);
});
```

---

### TC-1.1.13: Performance - Token Generation Time

**Objective**: Verify token generation doesn't significantly impact API response time

**Preconditions**:
- API server is running

**Test Steps**:
1. Measure API response time without token generation (baseline)
2. Measure API response time with token generation
3. Compare times

**Expected Results**:
- ✅ Token generation adds < 10ms to response time
- ✅ Total API response time remains < 200ms (acceptable)

**Validation**:
```javascript
// Baseline (without token - not possible, but measure total time)
const start1 = Date.now();
const response1 = await createSession({ /* ... */ });
const time1 = Date.now() - start1;

// With token (current implementation)
const start2 = Date.now();
const response2 = await createSession({ /* ... */ });
const time2 = Date.now() - start2;

assert(time2 < 200, 'Total response time < 200ms');
// Token generation overhead should be minimal
```

---

### TC-1.1.14: Security - Token Replay Prevention

**Objective**: Verify token cannot be reused after expiration or session termination

**Preconditions**:
- Valid token generated
- Session exists in Redis

**Test Steps**:
1. Generate token and establish connection
2. Close connection
3. Wait for token expiration (or manually expire session)
4. Attempt to reuse same token for new connection

**Expected Results**:
- ✅ Expired token is rejected (TC-1.1.6 covers this)
- ✅ Token tied to session - if session deleted, connection should fail even with valid token
- ⚠️ Note: Current implementation validates token signature/expiration, but doesn't check if session still exists in token validation step (session check happens after)

**Validation**:
```javascript
// Test expired token reuse
const expiredToken = /* ... */;
const ws = new WebSocket(`ws://host/api/voice/ws?sessionId=test&protocol=website&token=${expiredToken}`);
// Should be rejected (covered in TC-1.1.6)

// Test with deleted session
const token = response.token;
const sessionId = response.sessionId;
await deleteSession(sessionId); // Delete session from Redis

const ws2 = new WebSocket(`ws://host/api/voice/ws?sessionId=${sessionId}&protocol=website&token=${token}`);
// Token is valid, but session doesn't exist - connection should fail at session lookup
```

---

### TC-1.1.15: Integration - End-to-End Flow

**Objective**: Verify complete flow from API call to WebSocket connection works correctly

**Preconditions**:
- All services running (API, WebSocket server, Redis)
- Valid agent configuration

**Test Steps**:
1. Call `/api/voice/proxy` with valid request
2. Receive `wsUrl` with token
3. Establish WebSocket connection using `wsUrl`
4. Send audio chunk
5. Receive response
6. Verify complete conversation flow works

**Expected Results**:
- ✅ All steps succeed
- ✅ Token is validated transparently
- ✅ No security errors
- ✅ Conversation works normally

**Validation**:
```javascript
// 1. Get connection info
const response = await fetch('/api/voice/proxy', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'https://example.com' },
  body: JSON.stringify({ siteId: 'test', fingerprint: 'test', language: 'en' })
});
const data = await response.json();

// 2. Connect WebSocket
const ws = new WebSocket(data.wsUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
  setTimeout(() => reject(new Error('Timeout')), 5000);
});

// 3. Send audio chunk
ws.send(JSON.stringify({ type: 'audio', data: 'base64-audio-data' }));

// 4. Receive response
await new Promise((resolve) => {
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    assert(message.type === 'audio' || message.type === 'transcript', 'Received valid message');
    resolve();
  };
  setTimeout(() => resolve(), 10000);
});

ws.close();
```

---

### Test Execution Checklist

**Manual Testing**:
- [ ] TC-1.1.1: Token Generation - Valid Request
- [ ] TC-1.1.2: Token in WebSocket URL
- [ ] TC-1.1.3: WebSocket Connection - Valid Token
- [ ] TC-1.1.4: WebSocket Connection - Missing Token
- [ ] TC-1.1.5: WebSocket Connection - Invalid Token Signature
- [ ] TC-1.1.6: WebSocket Connection - Expired Token
- [ ] TC-1.1.7: WebSocket Connection - Token SessionId Mismatch
- [ ] TC-1.1.8: Token Expiration - Time-based Validation
- [ ] TC-1.1.9: Token Fingerprint Hashing
- [ ] TC-1.1.10: Multiple Concurrent Connections - Same Token
- [ ] TC-1.1.12: Exotel Protocol - Token Optional
- [ ] TC-1.1.15: Integration - End-to-End Flow

**Automated Testing** (To be implemented):
- [ ] Unit tests for JWT generation (`src/lib/jwt.ts`)
- [ ] Unit tests for JWT validation (`src/lib/jwt.js`)
- [ ] Integration tests for API route (`src/app/api/voice/proxy/route.ts`)
- [ ] Integration tests for WebSocket server (`ws-server.js`)
- [ ] E2E tests for complete flow

**Security Testing**:
- [ ] Penetration testing: Token manipulation attempts
- [ ] Penetration testing: Token replay attacks
- [ ] Penetration testing: Token brute force (if applicable)
- [ ] Code review: JWT secret management
- [ ] Code review: Token payload validation

---

### Test Data Requirements

**Valid Test Data**:
- `siteId`: Valid site ID with agent configuration
- `fingerprint`: Browser fingerprint string (any string for testing)
- `language`: Valid language code (`en`, `hi`, etc.)

**Invalid Test Data**:
- Missing `siteId`
- Missing `fingerprint`
- Invalid `siteId` (non-existent)
- Invalid `Origin` header (not in allowed domains)

**Token Test Data**:
- Valid token: Generated via API
- Invalid signature token: Signed with wrong secret
- Expired token: Generated with `-1h` expiration
- Malformed token: Random string, incomplete JWT

---

### Known Limitations & Future Enhancements

**Current Limitations**:
1. Token extraction from Authorization header not yet implemented (query parameter only)
2. Backward compatibility: Website protocol allows connections without token (with warning)
3. Token validation doesn't check if session exists in Redis (session check happens after token validation)

**Future Enhancements**:
1. Make token mandatory for website protocol (remove backward compatibility)
2. Support token extraction from Authorization header
3. Add token revocation mechanism
4. Add token refresh mechanism for long-lived connections
5. Implement token rotation for enhanced security

---

## Item 2.1: Content Security Policy (CSP) Headers

### Feature Description

**Objective**: Implement Content Security Policy (CSP) headers to prevent XSS attacks and control resource loading.

**Status**: ✅ **COMPLETED**

**Implementation Summary**:
- CSP headers are added to all widget script responses
- Global security headers are applied to all routes
- CSP policy restricts script sources, connections, and frame embedding
- Additional security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy) are included

**Key Components**:
1. **CSP Policy for Widget Scripts**
   - `script-src 'self'` - Only allow scripts from same origin
   - `connect-src 'self' wss://*.gentic.in wss://generativelanguage.googleapis.com https://generativelanguage.googleapis.com` - Allow WebSocket and API connections
   - `media-src 'self'` - Allow media from same origin
   - `frame-ancestors 'none'` - Prevent embedding in frames

2. **Global Security Headers** (all routes)
   - `X-Content-Type-Options: nosniff` - Prevent MIME type sniffing
   - `X-Frame-Options: DENY` - Prevent clickjacking
   - `Referrer-Policy: strict-origin-when-cross-origin` - Control referrer information
   - `Permissions-Policy: microphone=(), camera=(), geolocation=()` - Restrict permissions

3. **Next.js Configuration** (`next.config.mjs`)
   - Headers configured via `async headers()` function
   - Widget-specific CSP headers
   - Global security headers for all routes

**Security Benefits**:
- Prevents XSS attacks via script injection
- Controls which resources can be loaded
- Prevents clickjacking attacks
- Prevents MIME type sniffing
- Controls referrer information leakage
- Restricts browser permissions

---

### Test Plan

#### Test Environment Setup

**Prerequisites**:
- Next.js server running
- Widget scripts available in `public/` directory
- Browser with developer tools
- HTTP header inspection tool (browser dev tools or curl)

**Test Data**:
- Widget script URLs: `/askable-ws.js`, `/askable.js`, etc.
- Test page that loads widget script

---

#### Test Cases

### TC-2.1.1: CSP Header - Widget Script Response

**Objective**: Verify CSP header is present in widget script responses

**Preconditions**:
- Next.js server is running
- Widget script exists (e.g., `askable-ws.js`)

**Test Steps**:
1. Request widget script: `GET /askable-ws.js`
2. Inspect response headers
3. Verify CSP header exists

**Expected Results**:
- ✅ Response includes `Content-Security-Policy` header
- ✅ CSP value matches expected policy
- ✅ Header format is correct

**Validation**:
```bash
# Using curl
curl -I http://localhost:3000/askable-ws.js | grep -i "content-security-policy"

# Expected output:
# content-security-policy: script-src 'self'; connect-src 'self' wss://*.gentic.in wss://generativelanguage.googleapis.com https://generativelanguage.googleapis.com; media-src 'self'; frame-ancestors 'none';
```

```javascript
// Browser console
fetch('/askable-ws.js')
  .then(response => {
    const csp = response.headers.get('content-security-policy');
    assert(csp, 'CSP header exists');
    assert(csp.includes("script-src 'self'"), 'CSP includes script-src');
    assert(csp.includes("connect-src"), 'CSP includes connect-src');
    assert(csp.includes("frame-ancestors 'none'"), 'CSP includes frame-ancestors');
  });
```

---

### TC-2.1.2: CSP Policy - Script Source Restriction

**Objective**: Verify CSP prevents loading scripts from external sources

**Preconditions**:
- Widget script loaded with CSP header
- Test page created

**Test Steps**:
1. Create HTML page that loads widget script
2. Attempt to inject external script in page
3. Verify external script is blocked

**Expected Results**:
- ✅ Widget script loads (same origin)
- ✅ External scripts are blocked by CSP
- ✅ Browser console shows CSP violation error

**Validation**:
```html
<!-- test-csp.html -->
<!DOCTYPE html>
<html>
<head>
  <title>CSP Test</title>
</head>
<body>
  <!-- Widget script (should load) -->
  <script src="/askable-ws.js"></script>
  
  <!-- External script (should be blocked) -->
  <script src="https://evil.com/malicious.js"></script>
</body>
</html>
```

```javascript
// Browser console should show:
// Refused to load the script 'https://evil.com/malicious.js' because it violates the following Content Security Policy directive: "script-src 'self'"
```

---

### TC-2.1.3: CSP Policy - WebSocket Connection Allowed

**Objective**: Verify CSP allows WebSocket connections to allowed domains

**Preconditions**:
- Widget script loaded with CSP
- Widget attempts to connect via WebSocket

**Test Steps**:
1. Load widget script on page
2. Initialize widget
3. Verify WebSocket connection succeeds

**Expected Results**:
- ✅ WebSocket connection to `wss://*.gentic.in` succeeds
- ✅ WebSocket connection to `wss://generativelanguage.googleapis.com` succeeds
- ✅ No CSP violation errors for WebSocket connections

**Validation**:
```javascript
// Widget should connect successfully
const widget = new AskableWSWidget({ siteId: 'test' });
// WebSocket connection should work without CSP errors
```

---

### TC-2.1.4: CSP Policy - Frame Ancestors Restriction

**Objective**: Verify CSP prevents widget from being embedded in frames

**Preconditions**:
- Widget script loaded with CSP
- Test page with iframe

**Test Steps**:
1. Create page with iframe attempting to load widget
2. Verify iframe is blocked
3. Check browser console for CSP violation

**Expected Results**:
- ✅ Widget cannot be loaded in iframe
- ✅ Browser console shows frame-ancestors violation
- ✅ Widget is protected from clickjacking

**Validation**:
```html
<!-- test-iframe.html -->
<!DOCTYPE html>
<html>
<head>
  <title>Frame Test</title>
</head>
<body>
  <iframe src="http://localhost:3000/page-with-widget"></iframe>
</body>
</html>
```

```javascript
// Browser console should show:
// Refused to frame 'http://localhost:3000/page-with-widget' because it violates the following Content Security Policy directive: "frame-ancestors 'none'"
```

---

### TC-2.1.5: X-Content-Type-Options Header

**Objective**: Verify X-Content-Type-Options header is present

**Preconditions**:
- Next.js server is running

**Test Steps**:
1. Request any route (e.g., `/`)
2. Inspect response headers
3. Verify X-Content-Type-Options header

**Expected Results**:
- ✅ Response includes `X-Content-Type-Options: nosniff`
- ✅ Header is present on all routes

**Validation**:
```bash
curl -I http://localhost:3000/ | grep -i "x-content-type-options"
# Expected: x-content-type-options: nosniff
```

---

### TC-2.1.6: X-Frame-Options Header

**Objective**: Verify X-Frame-Options header prevents clickjacking

**Preconditions**:
- Next.js server is running

**Test Steps**:
1. Request any route
2. Inspect response headers
3. Verify X-Frame-Options header

**Expected Results**:
- ✅ Response includes `X-Frame-Options: DENY`
- ✅ Page cannot be embedded in iframe

**Validation**:
```bash
curl -I http://localhost:3000/ | grep -i "x-frame-options"
# Expected: x-frame-options: DENY
```

---

### TC-2.1.7: Referrer-Policy Header

**Objective**: Verify Referrer-Policy header controls referrer information

**Preconditions**:
- Next.js server is running

**Test Steps**:
1. Request any route
2. Inspect response headers
3. Verify Referrer-Policy header

**Expected Results**:
- ✅ Response includes `Referrer-Policy: strict-origin-when-cross-origin`
- ✅ Referrer information is controlled appropriately

**Validation**:
```bash
curl -I http://localhost:3000/ | grep -i "referrer-policy"
# Expected: referrer-policy: strict-origin-when-cross-origin
```

---

### TC-2.1.8: Permissions-Policy Header

**Objective**: Verify Permissions-Policy header restricts browser permissions

**Preconditions**:
- Next.js server is running

**Test Steps**:
1. Request any route
2. Inspect response headers
3. Verify Permissions-Policy header

**Expected Results**:
- ✅ Response includes `Permissions-Policy` header
- ✅ Permissions are restricted (microphone, camera, geolocation disabled by default)

**Validation**:
```bash
curl -I http://localhost:3000/ | grep -i "permissions-policy"
# Expected: permissions-policy: microphone=(), camera=(), geolocation=()
```

---

### TC-2.1.9: Global Headers - All Routes

**Objective**: Verify security headers are applied to all routes

**Preconditions**:
- Next.js server is running

**Test Steps**:
1. Request multiple routes: `/`, `/api/voice/proxy`, `/askable-ws.js`
2. Inspect headers for each
3. Verify all include security headers

**Expected Results**:
- ✅ All routes include `X-Content-Type-Options`
- ✅ All routes include `X-Frame-Options`
- ✅ All routes include `Referrer-Policy`
- ✅ All routes include `Permissions-Policy`

**Validation**:
```bash
# Test multiple routes
for route in "/" "/api/voice/proxy" "/askable-ws.js"; do
  echo "Testing $route:"
  curl -I "http://localhost:3000$route" | grep -E "(x-content-type-options|x-frame-options|referrer-policy|permissions-policy)"
done
```

---

### TC-2.1.10: CSP Violation Reporting (Future Enhancement)

**Objective**: Verify CSP violation reporting (if implemented)

**Preconditions**:
- CSP violation reporting endpoint configured (optional)

**Test Steps**:
1. Trigger CSP violation (e.g., load external script)
2. Check if violation is reported to endpoint
3. Verify violation details

**Expected Results**:
- ⚠️ Currently: No violation reporting endpoint
- ✅ Future: Violations reported to configured endpoint
- ✅ Violation details include: violated-directive, blocked-uri, document-uri

**Note**: CSP violation reporting is optional and not currently implemented.

---

### TC-2.1.11: CSP Compatibility - Widget Functionality

**Objective**: Verify CSP doesn't break widget functionality

**Preconditions**:
- Widget script loaded with CSP
- Widget initialized

**Test Steps**:
1. Load widget script on page
2. Initialize widget
3. Test all widget features (audio capture, WebSocket connection, etc.)
4. Verify no CSP violations

**Expected Results**:
- ✅ Widget loads successfully
- ✅ Audio capture works
- ✅ WebSocket connection succeeds
- ✅ All widget features function normally
- ✅ No CSP violation errors

**Validation**:
```javascript
// Load and test widget
const widget = new AskableWSWidget({ siteId: 'test' });
// All features should work without CSP errors
```

---

### TC-2.1.12: CSP Policy - Multiple Widget Scripts

**Objective**: Verify CSP headers are applied to all widget scripts

**Preconditions**:
- All widget scripts exist

**Test Steps**:
1. Request each widget script: `askable-ws.js`, `askable.js`, `askable-live.js`, `askable-native.js`, `widget.js`
2. Inspect CSP header for each
3. Verify all have CSP headers

**Expected Results**:
- ✅ All widget scripts include CSP header
- ✅ CSP policy is consistent across all scripts

**Validation**:
```bash
for script in askable-ws.js askable.js askable-live.js askable-native.js widget.js; do
  echo "Testing $script:"
  curl -I "http://localhost:3000/$script" | grep -i "content-security-policy"
done
```

---

### Test Execution Checklist

**Manual Testing**:
- [ ] TC-2.1.1: CSP Header - Widget Script Response
- [ ] TC-2.1.2: CSP Policy - Script Source Restriction
- [ ] TC-2.1.3: CSP Policy - WebSocket Connection Allowed
- [ ] TC-2.1.4: CSP Policy - Frame Ancestors Restriction
- [ ] TC-2.1.5: X-Content-Type-Options Header
- [ ] TC-2.1.6: X-Frame-Options Header
- [ ] TC-2.1.7: Referrer-Policy Header
- [ ] TC-2.1.8: Permissions-Policy Header
- [ ] TC-2.1.9: Global Headers - All Routes
- [ ] TC-2.1.11: CSP Compatibility - Widget Functionality
- [ ] TC-2.1.12: CSP Policy - Multiple Widget Scripts

**Automated Testing** (To be implemented):
- [ ] Unit tests for header configuration
- [ ] Integration tests for header presence
- [ ] E2E tests for CSP enforcement

**Security Testing**:
- [ ] Penetration testing: XSS attempts
- [ ] Penetration testing: Clickjacking attempts
- [ ] Code review: CSP policy correctness
- [ ] Code review: Header configuration security

---

### Test Data Requirements

**Valid Test Data**:
- Widget script URLs
- Allowed WebSocket domains
- Test HTML pages

**Invalid Test Data**:
- External script URLs (for CSP violation tests)
- Iframe embedding attempts (for frame-ancestors tests)

---

### Known Limitations & Future Enhancements

**Current Limitations**:
1. CSP violation reporting not implemented
2. CSP policy is static (not dynamically generated)
3. No CSP nonce support for inline scripts

**Future Enhancements**:
1. Implement CSP violation reporting endpoint
2. Add CSP nonce support for dynamic scripts
3. Make CSP policy configurable per environment
4. Add report-only mode for CSP testing

---

## Item 2.2: Subresource Integrity (SRI)

### Feature Description

**Objective**: Implement Subresource Integrity (SRI) for widget scripts to verify script integrity and prevent tampering.

**Status**: ✅ **COMPLETED**

**Implementation Summary**:
- SHA-384 hashes are automatically generated during widget build process
- Hashes are stored in `public/sri-hashes.json` with metadata
- Script tags can include `integrity` attribute with the hash
- Browsers automatically validate script integrity before execution
- Invalid scripts are rejected by the browser

**Key Components**:
1. **SRI Hash Generation Script** (`scripts/generate-sri.js`)
   - Generates SHA-384 hashes for widget scripts
   - Stores hashes in JSON file with metadata
   - Can generate hashes for all scripts or specific scripts

2. **SRI Utility Library** (`src/lib/sri.ts`)
   - Server-side utilities to retrieve SRI hashes
   - Functions to generate script tags with integrity attributes
   - TypeScript support for type safety

3. **Build Process Integration** (`package.json`)
   - Build scripts automatically generate SRI hashes after build
   - Hash generation runs for all widget build commands

4. **Hash Storage** (`public/sri-hashes.json`)
   - JSON file containing all SRI hashes
   - Includes metadata: hash, algorithm, size, lastModified, generatedAt

**Security Benefits**:
- Prevents script tampering in transit
- Protects against compromised CDNs
- Detects man-in-the-middle attacks
- Ensures script integrity
- Browser-enforced validation

---

### Test Plan

#### Test Environment Setup

**Prerequisites**:
- Node.js environment
- Widget script built (`npm run widget-build:askable-ws`)
- SRI hash generated (`npm run generate-sri`)
- Web server to serve widget script
- Browser for testing

**Test Data**:
- Widget script: `public/askable-ws.js`
- SRI hash file: `public/sri-hashes.json`
- Test HTML page with script tag

---

#### Test Cases

### TC-2.2.1: SRI Hash Generation - Valid Script

**Objective**: Verify SRI hash is generated correctly for widget script

**Preconditions**:
- Widget script exists in `public/askable-ws.js`
- Script file is not empty

**Test Steps**:
1. Run SRI generation script: `node scripts/generate-sri.js askable-ws.js`
2. Check output for hash
3. Verify `public/sri-hashes.json` file exists
4. Read hash from JSON file

**Expected Results**:
- ✅ Hash generation succeeds without errors
- ✅ Hash format: `sha384-<base64-hash>` (starts with "sha384-")
- ✅ Hash length: ~88 characters (64 base64 chars + "sha384-" prefix)
- ✅ JSON file contains entry for `askable-ws.js`
- ✅ JSON entry includes: `hash`, `algorithm`, `size`, `lastModified`, `generatedAt`
- ✅ `algorithm` is `"sha384"`
- ✅ `size` matches actual file size

**Validation**:
```javascript
const fs = require('fs');
const path = require('path');

// Run generation
const { execSync } = require('child_process');
execSync('node scripts/generate-sri.js askable-ws.js');

// Verify hash file
const sriFile = path.join(__dirname, 'public', 'sri-hashes.json');
const hashes = JSON.parse(fs.readFileSync(sriFile, 'utf8'));

assert(hashes['askable-ws.js'], 'Hash entry exists');
assert(hashes['askable-ws.js'].hash.startsWith('sha384-'), 'Hash format correct');
assert(hashes['askable-ws.js'].algorithm === 'sha384', 'Algorithm is sha384');
assert(hashes['askable-ws.js'].size > 0, 'Size is positive');
```

---

### TC-2.2.2: SRI Hash Consistency - Same File

**Objective**: Verify SRI hash is consistent for the same file

**Preconditions**:
- Widget script exists and hasn't changed

**Test Steps**:
1. Generate hash for `askable-ws.js` (first time)
2. Store hash value
3. Generate hash for `askable-ws.js` again (without modifying file)
4. Compare hashes

**Expected Results**:
- ✅ Both hashes are identical
- ✅ Hash is deterministic (same input = same output)

**Validation**:
```javascript
const hash1 = generateSRIHash('public/askable-ws.js');
const hash2 = generateSRIHash('public/askable-ws.js');
assert(hash1 === hash2, 'Hashes are identical for same file');
```

---

### TC-2.2.3: SRI Hash Change - Modified File

**Objective**: Verify SRI hash changes when script file is modified

**Preconditions**:
- Widget script exists
- Initial hash generated

**Test Steps**:
1. Generate initial hash for `askable-ws.js`
2. Store initial hash
3. Modify script file (add comment or whitespace)
4. Generate hash again
5. Compare hashes

**Expected Results**:
- ✅ New hash is different from initial hash
- ✅ Hash reflects file changes

**Validation**:
```javascript
const initialHash = generateSRIHash('public/askable-ws.js');

// Modify file (add comment)
const fs = require('fs');
const content = fs.readFileSync('public/askable-ws.js', 'utf8');
fs.writeFileSync('public/askable-ws.js', '// Modified\n' + content);

const newHash = generateSRIHash('public/askable-ws.js');
assert(initialHash !== newHash, 'Hash changes when file is modified');

// Restore original
fs.writeFileSync('public/askable-ws.js', content);
```

---

### TC-2.2.4: Script Tag with SRI - Valid Hash

**Objective**: Verify script tag with valid SRI hash loads successfully

**Preconditions**:
- Widget script exists and is served
- Valid SRI hash generated
- Test HTML page created

**Test Steps**:
1. Get SRI hash from `sri-hashes.json`
2. Create HTML page with script tag including `integrity` attribute
3. Load page in browser
4. Verify script loads and executes

**Expected Results**:
- ✅ Script loads successfully
- ✅ No console errors
- ✅ Widget initializes correctly
- ✅ Browser validates hash automatically

**Validation**:
```html
<!-- test.html -->
<!DOCTYPE html>
<html>
<head>
  <title>SRI Test</title>
</head>
<body>
  <script 
    src="http://localhost:3000/askable-ws.js"
    integrity="sha384-NWgAiH06DW/PwL5bL8jd6u0w5QwaB8YW/8mxwjNtZp7h3GFsp6mxqfB4CsTevOC4"
    crossorigin="anonymous"
    data-site-id="test-agent"
  ></script>
</body>
</html>
```

```javascript
// Browser console should show no errors
// Widget should be initialized
assert(typeof window.initAskableWSWidget === 'function', 'Widget loaded');
```

---

### TC-2.2.5: Script Tag with SRI - Invalid Hash

**Objective**: Verify script tag with invalid SRI hash is rejected by browser

**Preconditions**:
- Widget script exists and is served
- Test HTML page created

**Test Steps**:
1. Create HTML page with script tag including invalid `integrity` hash
2. Load page in browser
3. Check browser console for errors
4. Verify script does not execute

**Expected Results**:
- ✅ Script fails to load
- ✅ Browser console shows error: "Failed to find a valid digest in the 'integrity' attribute"
- ✅ Widget does not initialize
- ✅ Network tab shows script request failed

**Validation**:
```html
<!-- test-invalid.html -->
<script 
  src="http://localhost:3000/askable-ws.js"
  integrity="sha384-INVALID-HASH-HERE"
  crossorigin="anonymous"
  data-site-id="test-agent"
></script>
```

```javascript
// Browser console should show:
// Failed to find a valid digest in the 'integrity' attribute for resource 'http://localhost:3000/askable-ws.js'

// Widget should NOT be initialized
assert(typeof window.initAskableWSWidget === 'undefined', 'Widget not loaded');
```

---

### TC-2.2.6: Script Tag with SRI - Missing Hash

**Objective**: Verify script tag without SRI hash still works (backward compatibility)

**Preconditions**:
- Widget script exists and is served
- Test HTML page created

**Test Steps**:
1. Create HTML page with script tag without `integrity` attribute
2. Load page in browser
3. Verify script loads and executes

**Expected Results**:
- ✅ Script loads successfully (backward compatibility)
- ✅ Widget initializes correctly
- ✅ No errors (SRI is optional)

**Validation**:
```html
<!-- test-no-sri.html -->
<script 
  src="http://localhost:3000/askable-ws.js"
  data-site-id="test-agent"
></script>
```

```javascript
// Widget should load normally
assert(typeof window.initAskableWSWidget === 'function', 'Widget loaded without SRI');
```

---

### TC-2.2.7: SRI Utility - Get Hash

**Objective**: Verify SRI utility function retrieves hash correctly

**Preconditions**:
- SRI hash generated and stored
- TypeScript/Node.js environment

**Test Steps**:
1. Import SRI utility: `import { getSRIHash } from '@/lib/sri'`
2. Call `getSRIHash('askable-ws.js')`
3. Verify returned hash

**Expected Results**:
- ✅ Function returns hash string
- ✅ Hash format: `sha384-<base64-hash>`
- ✅ Hash matches value in `sri-hashes.json`

**Validation**:
```typescript
import { getSRIHash } from '@/lib/sri';

const hash = getSRIHash('askable-ws.js');
assert(hash !== null, 'Hash retrieved');
assert(hash.startsWith('sha384-'), 'Hash format correct');

// Compare with JSON file
const fs = require('fs');
const hashes = JSON.parse(fs.readFileSync('public/sri-hashes.json', 'utf8'));
assert(hash === hashes['askable-ws.js'].hash, 'Hash matches JSON file');
```

---

### TC-2.2.8: SRI Utility - Generate Script Tag

**Objective**: Verify SRI utility generates correct script tag with integrity

**Preconditions**:
- SRI hash generated and stored
- TypeScript/Node.js environment

**Test Steps**:
1. Import utility: `import { generateScriptTagWithSRI } from '@/lib/sri'`
2. Call function with script URL and name
3. Verify generated script tag

**Expected Results**:
- ✅ Script tag includes `integrity` attribute
- ✅ Script tag includes `crossorigin="anonymous"`
- ✅ Script tag includes `src` attribute
- ✅ Additional attributes are included

**Validation**:
```typescript
import { generateScriptTagWithSRI } from '@/lib/sri';

const scriptTag = generateScriptTagWithSRI(
  'https://askable.gentic.in/askable-ws.js',
  'askable-ws.js',
  { 'data-site-id': 'test-agent' }
);

assert(scriptTag.includes('integrity='), 'Has integrity attribute');
assert(scriptTag.includes('crossorigin="anonymous"'), 'Has crossorigin');
assert(scriptTag.includes('src="https://askable.gentic.in/askable-ws.js"'), 'Has src');
assert(scriptTag.includes('data-site-id="test-agent"'), 'Has additional attributes');
```

---

### TC-2.2.9: Build Process - Auto-Generation

**Objective**: Verify SRI hash is automatically generated after widget build

**Preconditions**:
- Build environment set up
- Widget source files exist

**Test Steps**:
1. Delete `public/sri-hashes.json` if exists
2. Run widget build: `npm run widget-build:askable-ws`
3. Check if `sri-hashes.json` was created
4. Verify hash exists for `askable-ws.js`

**Expected Results**:
- ✅ Build completes successfully
- ✅ `sri-hashes.json` file is created/updated
- ✅ Hash entry exists for built script
- ✅ Hash is valid format

**Validation**:
```bash
# Clean up
rm -f public/sri-hashes.json

# Build
npm run widget-build:askable-ws

# Verify
test -f public/sri-hashes.json && echo "Hash file created" || echo "Hash file missing"

# Check hash
node -e "const h=require('./public/sri-hashes.json'); console.log(h['askable-ws.js']?.hash || 'Hash missing')"
```

---

### TC-2.2.10: Multiple Scripts - All Hashes Generated

**Objective**: Verify SRI hash generation works for all widget scripts

**Preconditions**:
- All widget scripts exist in `public/` directory

**Test Steps**:
1. Run: `npm run generate-sri` (generates for all scripts)
2. Check `sri-hashes.json` file
3. Verify all widget scripts have entries

**Expected Results**:
- ✅ All widget scripts have hash entries
- ✅ Each entry has valid hash format
- ✅ All hashes are different (different files = different hashes)

**Validation**:
```javascript
const fs = require('fs');
const hashes = JSON.parse(fs.readFileSync('public/sri-hashes.json', 'utf8'));

const expectedScripts = [
  'askable-ws.js',
  'askable.js',
  'askable-live.js',
  'askable-native.js',
  'widget.js'
];

expectedScripts.forEach(script => {
  if (fs.existsSync(`public/${script}`)) {
    assert(hashes[script], `${script} has hash entry`);
    assert(hashes[script].hash.startsWith('sha384-'), `${script} hash format correct`);
  }
});
```

---

### TC-2.2.11: Browser Validation - Tampered Script

**Objective**: Verify browser rejects tampered script with valid SRI hash

**Preconditions**:
- Widget script exists and is served
- Valid SRI hash generated
- Ability to modify served script

**Test Steps**:
1. Get valid SRI hash for script
2. Create HTML page with script tag using valid hash
3. Modify the script file on server (add malicious code)
4. Load page in browser
5. Verify script is rejected

**Expected Results**:
- ✅ Browser rejects tampered script
- ✅ Console shows integrity error
- ✅ Script does not execute
- ✅ Widget does not initialize

**Validation**:
```javascript
// This test requires server-side script modification
// 1. Generate hash for original script
// 2. Modify script file (add: console.log('MALICIOUS'))
// 3. Load page with original hash
// 4. Browser should reject due to hash mismatch
```

---

### TC-2.2.12: Cross-Origin - SRI with CORS

**Objective**: Verify SRI works with cross-origin script loading

**Preconditions**:
- Widget script served from different origin
- CORS headers configured correctly
- Valid SRI hash

**Test Steps**:
1. Serve script from different origin (e.g., CDN)
2. Create HTML page on different origin
3. Include script tag with SRI hash and `crossorigin="anonymous"`
4. Load page and verify script loads

**Expected Results**:
- ✅ Script loads successfully
- ✅ SRI validation works across origins
- ✅ No CORS errors
- ✅ Widget initializes correctly

**Validation**:
```html
<!-- Page on example.com -->
<script 
  src="https://askable.gentic.in/askable-ws.js"
  integrity="sha384-..."
  crossorigin="anonymous"
  data-site-id="test-agent"
></script>
```

---

### Test Execution Checklist

**Manual Testing**:
- [ ] TC-2.2.1: SRI Hash Generation - Valid Script
- [ ] TC-2.2.2: SRI Hash Consistency - Same File
- [ ] TC-2.2.3: SRI Hash Change - Modified File
- [ ] TC-2.2.4: Script Tag with SRI - Valid Hash
- [ ] TC-2.2.5: Script Tag with SRI - Invalid Hash
- [ ] TC-2.2.6: Script Tag with SRI - Missing Hash
- [ ] TC-2.2.9: Build Process - Auto-Generation
- [ ] TC-2.2.10: Multiple Scripts - All Hashes Generated
- [ ] TC-2.2.12: Cross-Origin - SRI with CORS

**Automated Testing** (To be implemented):
- [ ] Unit tests for hash generation (`scripts/generate-sri.js`)
- [ ] Unit tests for SRI utilities (`src/lib/sri.ts`)
- [ ] Integration tests for build process
- [ ] E2E tests for script loading with SRI

**Security Testing**:
- [ ] Penetration testing: Script tampering attempts
- [ ] Penetration testing: Hash manipulation
- [ ] Code review: Hash generation security
- [ ] Code review: Hash storage security

---

### Test Data Requirements

**Valid Test Data**:
- Widget script files in `public/` directory
- Valid SRI hashes in `sri-hashes.json`

**Invalid Test Data**:
- Modified script files (for tampering tests)
- Invalid hash strings (for rejection tests)
- Missing hash file (for error handling tests)

---

### Known Limitations & Future Enhancements

**Current Limitations**:
1. Hash must be manually included in script tags (not automatic)
2. Hash file must be regenerated after each build
3. No automatic hash update in documentation

**Future Enhancements**:
1. Auto-inject SRI hash in Next.js Script component
2. Generate SRI documentation automatically
3. CI/CD integration for hash validation
4. Hash versioning for rollback scenarios

---

## Future Items

*Test plans for other security features will be added here as they are implemented.*

- **Recommended Product URL Redirection (v0.3)** – When the widget supports recommended product URLs and redirects ([askable-widget.md](askable-widget.md) AS-WIDGET-3-7), add test plan covering: open redirect prevention (reject non-allowlisted URLs), allowlist validation (server-side only), token-based redirect endpoint (valid token → allowlisted URL, invalid/expired token rejected), scheme validation (reject `javascript:`, `data:`; allow only `https`), and link attributes (`rel="noopener noreferrer"`, `target="_blank"` where applicable). See [SECURITY.md](SECURITY.md) Section 8 (Client-Side Security – Planned: Recommended Product URL Redirection).

---

## Test Execution Log

| Test Case | Status | Executed By | Date | Notes |
|-----------|--------|-------------|------|-------|
| TC-1.1.1 | ⏳ Pending | - | - | - |
| TC-1.1.2 | ⏳ Pending | - | - | - |
| TC-1.1.3 | ⏳ Pending | - | - | - |
| TC-1.1.4 | ⏳ Pending | - | - | - |
| TC-1.1.5 | ⏳ Pending | - | - | - |
| TC-1.1.6 | ⏳ Pending | - | - | - |
| TC-1.1.7 | ⏳ Pending | - | - | - |
| TC-1.1.8 | ⏳ Pending | - | - | - |
| TC-1.1.9 | ⏳ Pending | - | - | - |
| TC-1.1.10 | ⏳ Pending | - | - | - |
| TC-1.1.11 | ⏳ Pending | - | - | - |
| TC-1.1.12 | ⏳ Pending | - | - | - |
| TC-1.1.13 | ⏳ Pending | - | - | - |
| TC-1.1.14 | ⏳ Pending | - | - | - |
| TC-1.1.15 | ⏳ Pending | - | - | - |
| TC-2.2.1 | ⏳ Pending | - | - | - |
| TC-2.2.2 | ⏳ Pending | - | - | - |
| TC-2.2.3 | ⏳ Pending | - | - | - |
| TC-2.2.4 | ⏳ Pending | - | - | - |
| TC-2.2.5 | ⏳ Pending | - | - | - |
| TC-2.2.6 | ⏳ Pending | - | - | - |
| TC-2.2.7 | ⏳ Pending | - | - | - |
| TC-2.2.8 | ⏳ Pending | - | - | - |
| TC-2.2.9 | ⏳ Pending | - | - | - |
| TC-2.2.10 | ⏳ Pending | - | - | - |
| TC-2.2.11 | ⏳ Pending | - | - | - |
| TC-2.2.12 | ⏳ Pending | - | - | - |
| TC-2.1.1 | ⏳ Pending | - | - | - |
| TC-2.1.2 | ⏳ Pending | - | - | - |
| TC-2.1.3 | ⏳ Pending | - | - | - |
| TC-2.1.4 | ⏳ Pending | - | - | - |
| TC-2.1.5 | ⏳ Pending | - | - | - |
| TC-2.1.6 | ⏳ Pending | - | - | - |
| TC-2.1.7 | ⏳ Pending | - | - | - |
| TC-2.1.8 | ⏳ Pending | - | - | - |
| TC-2.1.9 | ⏳ Pending | - | - | - |
| TC-2.1.10 | ⏳ Pending | - | - | - |
| TC-2.1.11 | ⏳ Pending | - | - | - |
| TC-2.1.12 | ⏳ Pending | - | - | - |

**Status Legend**:
- ✅ Passed
- ❌ Failed
- ⏳ Pending
- ⚠️ Blocked
- 🔄 In Progress

---

## References

- [SECURITY.md](./SECURITY.md) - Main security documentation
- [JWT Specification (RFC 7519)](https://tools.ietf.org/html/rfc7519)
- [jsonwebtoken Library Documentation](https://github.com/auth0/node-jsonwebtoken)
