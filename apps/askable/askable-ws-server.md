# Askable WS Server Documentation

| Version | Status | Last Updated |
|---------|--------|--------------|
| 0.1.0 | ✅ Production | January 2026 |

---

## Executive Summary

The Askable WebSocket Server is currently at version 0.1.0 and is fully operational in production. The server provides a secure backend proxy for voice AI interactions, handling WebSocket connections from website widgets and telephony systems (Exotel). It implements JWT authentication, Redis-based session management, and protocol-specific handlers for website and telephony connections. The server successfully proxies audio streams to Google Gemini's Multimodal Live API while keeping API keys and system prompts hidden from clients. Connection handling includes 30-second timeouts and graceful error handling. While core functionality is complete and stable, there are opportunities to implement connection pooling to improve connection establishment speed, load balancing, enhanced monitoring, and horizontal scaling capabilities to support enterprise-scale deployments.

---

## Detailed Overview

| Component | Status | Version | Key Features |
|-----------|--------|---------|--------------|
| **WebSocket Server** | ✅ Production | 0.1.0 | Standalone Node.js server, HTTP upgrade handling, path-based routing, port configuration |
| **JWT Authentication** | ✅ Production | 0.1.0 | Token generation, validation, session matching, 1-hour expiration |
| **Session Management** | ✅ Production | 0.1.0 | Redis storage, 1-hour TTL, session lookup, multi-tenant isolation |
| **Protocol Handlers** | ✅ Production | 0.1.0 | Website protocol handler, Exotel protocol handler, protocol detection |
| **Gemini Integration** | ✅ Production | 0.1.0 | WebSocket proxy, setup message handling, audio/text streaming, message queuing |
| **Connection Handling** | ✅ Production | 0.1.0 | 30-second timeout, graceful error handling, connection state tracking |
| **Audio Processing** | ✅ Production | 0.1.0 | Real-time audio forwarding, format conversion, 16kHz input, 24kHz output |
| **Conversation Tracking** | ✅ Production | 0.1.0 | Transcript accumulation, summary generation triggers, conversation metadata |
| **Error Handling** | ✅ Production | 0.1.0 | Connection error handling, Gemini error forwarding, graceful disconnection |
| **Logging** | ✅ Production | 0.1.0 | Structured logging, log levels, connection tracking, error logging |
| **Multilingual Support** | ✅ Production | 0.1.0 | Language code parsing from agent config, multilingual system prompts, language fallback chain |
| **Connection Pooling** | ❌ Not Started | - | No connection pooling, each connection creates new Gemini WebSocket |
| **Load Balancing** | ❌ Not Started | - | No load balancing, single server instance |
| **Health Monitoring** | ⚠️ Partial | 0.1.0 | Basic logging, no health endpoints, no metrics collection |
| **Horizontal Scaling** | ❌ Not Started | - | No multi-instance support, no shared state management |

---

## Features Roadmap

### Version 0.2.0 (Next Release)

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-WS-2-1** | **Connection Pooling** | High | ⏩ Moved | Reuse Gemini WebSocket connections to improve connection establishment speed and efficiency (addresses RLSE-001). **Moved out of v0.2.0; rescheduled to future release.** | Connection pool manager, connection reuse logic, pool size configuration, connection health checks |
| **AS-WS-2-6** | **Dynamic Handoff to Human Agents** | High | ✅ **Completed** | Intelligent handoff from AI agent to one or more real human sales or support agents configured in groups, with dynamic phone selection and CRM updates. | Agent-led qualifying questions, dynamic group-based phone number selection, sticky routing, pre-connection call summaries for humans, live CRM status updates during handoff. Implemented for Exotel/phone flows with configurable agent groups and sticky routing, plus structured human summaries and CRM-style status updates where configured. |
| **AS-WS-2-7** | **Leads & Customer Data Collection** | High | ✅ **Completed** | First-class support in WS flows to collect lead/customer details (phone, email, name, basic qualifiers) from both website and phone-call agents. | Implemented for Exotel/phone via Gemini tool `send_collected_data` when `collectDataEnabled` / `dataCollection` / agent type `leads`; tool invoked before call end and collected data sent to trigger-call-summary API and included in the "Data collected" section of call summary emails. Website path supports optional `collectedData` in `/api/conversations/summarize` and summary email payloads. |
| **AS-WS-2-8** | **LeadsQual Agent Flows** | High | ✅ **Completed** | Specialized “LeadsQual” agent behavior for qualifying inbound leads before handoff. | Configurable qualifying questions, scoring rules, tagging, and integration with dynamic handoff and lead storage. |
| **AS-WS-2-9** | **PreSales Agent Flows** | High | ✅ **Completed** | Pre-sales conversation flows that combine product discovery, objection handling, and warm handoff to sales. | Agent type `presales`, preSalesConfig (workflows, outcomes: schedule_call, transfer_to_agent), SQL context injection, handoff from transferConfig, [PRESALES]/[PRESALES_CONTEXT] in system prompt, create-agent UI. Design: `rlse/v0.2.0/design-docs/as-ws-2-9-presales-design.md`. |
| **AS-WS-2-10** | **Customer Service Agents with Data Collection & Knowledgeable Answering** | High | ✅ **Completed** | Customer service agents that collect case data and answer questions via Knowledge Service before optionally escalating. | v1 implemented for the HappyInvestor.in wealth-management demo with a unified `get_customer_context` Gemini tool (CMS-backed in this demo) and a `navigate_dashboard_tab` tool that emits `navigate-tab` display intents so the web dashboard can focus the right tab while the conversation continues. Design: `rlse/v0.2.0/design-docs/as-ws-2-10-customer-service-agents-design.md`. Notification: `rlse/v0.2.0/notifications/feature-as-ws-2-10-dev-notification.md`. |
| **AS-WS-2-11** | **Basic E-commerce Integration** | Medium | ✅ **Completed** | Enable AI agents to discover products from e-commerce platforms and add items to cart. Allows users to search for products via voice/text and perform basic cart operations. | Product discovery via voice/text, Shopify AJAX/Storefront, cart (add/view) and checkout, per-tool flags (enableSearchProducts, enableAddToCart, enableBeginCheckout), secure display-url intents with URL whitelisting and safe logging, widget URL bar and action button, e-commerce workflows (recommendation/call stubbed). **Source: External request (FEAT-0.2-EXT-001).** Design: `rlse/v0.2.0/design-docs/as-ws-2-11-ecommerce-design.md`. Notification: `rlse/v0.2.0/notifications/feature-as-ws-2-11-ecommerce-dev-notification.md`.
| **AS-WS-2-12** | **Conversation Summary Emails to Configured Admins** | Medium | ✅ **Completed** | Send conversation summary emails (website and phone/call) only to configured admins. Configuration is **agent-level**: each agent can specify which admin email address(es) receive summaries for that agent. | Agent config field(s) for summary email recipients; when set, use agent-level list for that agent’s summaries; otherwise to = env only. When agent recipients are set, BCC to Askable admins (env) for debugging/quality. Design: `rlse/v0.2.0/design-docs/as-ws-2-12-summary-email-admins-design.md`. **Source: FEAT-0.2-RLSE-001 (rlse/v0.2.0/rlse-doc.md).** |

### Version 0.3.0

| Feature ID | Feature | Priority | Status | Description | Implementation Details |
|-----------|---------|----------|--------|-------------|----------------------|
| **AS-WS-2-2** | **Health Monitoring Endpoints** | High | ❌ Not Started | HTTP health check endpoints for load balancers and monitoring systems | Health check route, readiness probe, liveness probe, metrics endpoint |
| **AS-WS-2-3** | **Enhanced Error Handling** | High | ❌ Not Started | Comprehensive error categorization, retry logic, error recovery mechanisms | Error classification, automatic retry, circuit breaker pattern, error recovery |
| **AS-WS-2-4** | **Connection Metrics Collection** | Medium | ❌ Not Started | Real-time metrics for connections, latency, throughput, and error rates | Metrics collection library, Prometheus integration, custom metrics, dashboard integration |
| **AS-WS-2-5** | **Graceful Shutdown** | Medium | ❌ Not Started | Proper connection cleanup and graceful server shutdown | Signal handling, connection draining, cleanup procedures, shutdown hooks |
| **AS-WS-3-1** | **Load Balancing Support** | High | ❌ Not Started | Support for multiple server instances with load balancing | Sticky sessions, session affinity, shared Redis state, load balancer configuration |
| **AS-WS-3-2** | **Horizontal Scaling** | High | ❌ Not Started | Multi-instance deployment with shared state and session management | Shared session storage, distributed locking, instance coordination, scaling configuration |
| **AS-WS-3-3** | **Advanced Monitoring** | Medium | ❌ Not Started | Comprehensive APM integration, distributed tracing, performance profiling | APM tool integration, distributed tracing, performance profiling, alerting |
| **AS-WS-3-4** | **Rate Limiting** | Medium | ❌ Not Started | Per-connection and per-IP rate limiting to prevent abuse | Rate limiting middleware, Redis-based rate limiting, IP-based limits, connection-based limits |
| **AS-WS-3-5** | **Connection Timeout Configuration** | Low | ❌ Not Started | Configurable connection timeouts per protocol or agent | Timeout configuration, protocol-specific timeouts, agent-specific timeouts, dynamic timeout adjustment |
| **AS-WS-3-6** | **Hierarchical System Prompt & Compliance Builder** | Medium | ❌ Not Started | Implement the hierarchical System Section and User Section builder for WS and voice agents, including system principles, voice guidelines, tool-call behaviors, agent values, optional compliance, and guardrails. Compliance is configured via file-based role/industry overlays and can be toggled per agent/context. | Implement `buildSystemSection` and `buildUserSection` usage in WS/voice flows; wire in `AgentPromptContext` (role, industry, category, values, persona, compliance flags); use file-based prompts under `apps/askable/src/prompts/**` including `system`, `role`, `industries`, `values`, and `compliance`. Design: `rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md`. |
| **AS-WS-3-7** | **Conversation & Query Context Builder** | Medium | ❌ Not Started | Implement a structured context builder that takes conversation context (real-time, long-term, short-term, other context, agent context, e-commerce capabilities, conversation summary/task/transcript) and produces sized Conversation Context and Query Context blocks for the User Section. | Implement a context transformer layer (normalization, representation rules, sizing/trimming) and builder functions wired into `buildUserSection` to assemble `[CONTEXT_SECTION]`, `[QUERY_CONTEXT]`, `[CONVERSATION_SECTION]`, and related blocks per the context builder pipeline diagrams in `rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md`. |
| **AS-WS-3-8 (Improved barge-in behavior and speaker voice isolation)** | **Improved barge-in behavior and speaker voice isolation** | High | ❌ Not Started | Improve barge-in correctness and prevent noisy environments from causing premature `audioStreamEnd` / wrong interruptions; isolate user voice vs background speech. | Disable proxy time-based silence timer when server-side VAD is enabled; rely on VAD `audioStreamEnd` to drive `silence_detected` + no-agent-response timeout. Future enhancements: candidate→confirm interruption gating and speaker verification/diarization. Design doc: `rlse/v0.future/design-docs/askable-ws-server-vad-turn-end.md`. |
| **AS-WS-3-11** | **Askable Voice Playground** | Medium | 🟢 **Approved — rlse-mgmt · low-risk v0.3.0 addition** | Internal or operator-facing surface to **test different voice parameters** (synthesis, pacing, provider settings) and compare outcomes to choose better defaults **per task type**. | Scoped as **low risk**; approved by **rlse-mgmt** as an explicit **addition to v0.3.0** (see `rlse/v0.3.0/rlse-doc.md` — *Rlse-mgmt–approved additions to v0.3.0 (low risk)*). |
| **AS-WS-3-12** | **Twilio telephony support** | High | 🟢 **Approved — rlse-mgmt · low-risk v0.3.0 addition** | Extend telephony agents to support **Twilio** alongside existing providers; enhance the Twilio **test call** flow so operators can **dial into a conference number** for validation. | **De-risked** via a **wrapper code path** with **minimal changes** to the **core telephony handler**. Tagged **low risk** and approved by **rlse-mgmt** as a **v0.3.0 addition** (see `rlse/v0.3.0/rlse-doc.md`). |

---

## Detailed Feature Specifications

### Version 0.2.0 Features

#### AS-WS-2-1: Connection Pooling

**Objective**: Reuse Gemini WebSocket connections to improve connection establishment speed and optimize resource usage.

**Current State**: 
- Planned for v0.2.0 but not started
- Each WebSocket connection creates a new Gemini WebSocket connection
- No connection reuse; high connection overhead
- Feature has been moved to a future release (aligned with AS-PERF-2-3 and RLSE-001)

**Implementation Requirements**:
- **Connection Pool Manager**:
  - Create connection pool class
  - Manage pool of pre-established Gemini connections
  - Connection lifecycle management (create, reuse, destroy)
  - Pool size configuration (min/max connections)
  - Connection health monitoring
  
- **Connection Reuse Logic**:
  - Check pool for available connections
  - Reuse healthy connections
  - Create new connections when pool exhausted
  - Return connections to pool after use
  - Handle connection failures gracefully
  
- **Pool Configuration**:
  - Configurable pool size (environment variables)
  - Per-agent connection pools (optional)
  - Pool warm-up on server start
  - Connection timeout settings
  
- **Connection Health Checks**:
  - Ping/pong mechanism for connection health
  - Automatic connection replacement for unhealthy connections
  - Connection age tracking
  - Maximum connection lifetime

**Success Criteria**:
- Connection pool functional
- Connection establishment time significantly reduced
- Connection reuse rate > 70%
- No connection leaks
- Graceful handling of pool exhaustion
- Improved server resource utilization

**Files to Create/Modify**:
- `apps/askable/src/lib/websocket/connection-pool.ts` - Connection pool manager
- `apps/askable/src/lib/websocket/protocols/gemini-connection.ts` - Integrate pool usage
- `apps/askable/src/lib/websocket/voice-proxy.ts` - Use connection pool
- `apps/askable/ws-server.js` - Pool initialization and configuration

---

#### AS-WS-2-2: Health Monitoring Endpoints

**Objective**: Provide HTTP health check endpoints for load balancers, monitoring systems, and orchestration platforms.

**Current State**: 
- No health check endpoints
- No readiness/liveness probes
- No metrics endpoint
- Difficult to monitor server health

**Implementation Requirements**:
- **Health Check Endpoint**:
  - `GET /health` - Basic health check
  - Returns 200 if server is running
  - Returns 503 if server is unhealthy
  - Response includes server status, uptime, version
  
- **Readiness Probe**:
  - `GET /health/ready` - Readiness check
  - Verifies Redis connection
  - Verifies database connection (if applicable)
  - Returns 200 when ready to accept connections
  - Returns 503 when not ready
  
- **Liveness Probe**:
  - `GET /health/live` - Liveness check
  - Verifies server process is alive
  - Returns 200 if process is running
  - Returns 503 if process is dead
  
- **Metrics Endpoint**:
  - `GET /metrics` - Prometheus-compatible metrics
  - Active connections count
  - Total connections since startup
  - Error rates
  - Average connection duration
  - Gemini connection pool metrics
  - Memory usage
  - CPU usage

**Success Criteria**:
- All health endpoints functional
- Load balancers can use health checks
- Kubernetes readiness/liveness probes work
- Metrics endpoint provides useful data
- Response times < 100ms
- No performance impact

**Files to Create/Modify**:
- `apps/askable/ws-server.js` - Add HTTP server with health routes
- `apps/askable/src/lib/websocket/health-checks.ts` - Health check logic
- `apps/askable/src/lib/websocket/metrics.ts` - Metrics collection

---

#### AS-WS-2-3: Enhanced Error Handling

**Objective**: Implement comprehensive error categorization, automatic retry logic, and error recovery mechanisms.

**Current State**: 
- Basic error handling
- Errors logged but not categorized
- No automatic retry logic
- No error recovery mechanisms

**Implementation Requirements**:
- **Error Classification**:
  - Categorize errors (network, authentication, Gemini API, client, server)
  - Error severity levels (critical, warning, info)
  - Error codes for programmatic handling
  - Error context preservation
  
- **Automatic Retry Logic**:
  - Retry transient errors (network, timeouts)
  - Exponential backoff for retries
  - Maximum retry attempts
  - Retry configuration per error type
  - Circuit breaker for persistent failures
  
- **Error Recovery**:
  - Automatic reconnection for dropped connections
  - Session recovery mechanisms
  - Graceful degradation
  - Error notification to clients
  - Error reporting to monitoring systems
  
- **Error Handling Patterns**:
  - Circuit breaker pattern for external services
  - Bulkhead pattern for isolation
  - Timeout handling
  - Dead letter queue for unrecoverable errors

**Success Criteria**:
- Errors properly categorized
- Automatic retry functional
- Error recovery mechanisms work
- Circuit breaker prevents cascading failures
- Improved system resilience
- Better error visibility

**Files to Create/Modify**:
- `apps/askable/src/lib/websocket/error-handler.ts` - Error handling utilities
- `apps/askable/src/lib/websocket/retry-logic.ts` - Retry mechanisms
- `apps/askable/src/lib/websocket/circuit-breaker.ts` - Circuit breaker implementation
- `apps/askable/src/lib/websocket/protocols/*.ts` - Integrate error handling

---

#### AS-WS-2-4: Connection Metrics Collection

**Objective**: Collect real-time metrics for connections, latency, throughput, and error rates to enable monitoring and optimization.

**Current State**: 
- Basic logging only
- No metrics collection
- No performance tracking
- No analytics

**Implementation Requirements**:
- **Metrics Collection Library**:
  - Choose metrics library (Prometheus client, StatsD, or custom)
  - Create metrics wrapper
  - Define metric types (counter, gauge, histogram)
  - Metric aggregation
  
- **Connection Metrics**:
  - Active connections count
  - Total connections since startup
  - Connection duration histogram
  - Connection establishment time
  - Connection success/failure rates
  - Per-protocol metrics (website vs exotel)
  
- **Latency Metrics**:
  - Message round-trip time
  - Audio processing latency
  - Gemini API response time
  - End-to-end latency
  
- **Throughput Metrics**:
  - Messages per second
  - Audio chunks per second
  - Bytes transferred
  - Connections per minute
  
- **Error Metrics**:
  - Error rate by type
  - Error rate by protocol
  - Timeout rate
  - Retry rate
  
- **Integration**:
  - Prometheus integration
  - Grafana dashboard creation
  - Alert rule configuration
  - Metric export

**Success Criteria**:
- All key metrics collected
- Prometheus integration functional
- Grafana dashboard available
- Metrics updated in real-time
- No performance impact
- Useful for optimization

**Files to Create/Modify**:
- `apps/askable/src/lib/websocket/metrics.ts` - Metrics collection
- `apps/askable/src/lib/websocket/protocols/*.ts` - Add metric tracking
- `apps/askable/ws-server.js` - Metrics endpoint
- Grafana dashboard configuration files

---

#### AS-WS-2-5: Graceful Shutdown

**Objective**: Implement proper connection cleanup and graceful server shutdown to prevent data loss and ensure clean restarts.

**Current State**: 
- No graceful shutdown handling
- Connections may be terminated abruptly
- Potential data loss on shutdown
- No cleanup procedures

**Implementation Requirements**:
- **Signal Handling**:
  - Handle SIGTERM signal
  - Handle SIGINT signal
  - Handle SIGHUP signal (optional)
  - Signal propagation to child processes
  
- **Connection Draining**:
  - Stop accepting new connections
  - Wait for active connections to complete
  - Configurable drain timeout
  - Force close after timeout
  
- **Cleanup Procedures**:
  - Close all WebSocket connections gracefully
  - Close Gemini connections
  - Flush pending messages
  - Save conversation state (if needed)
  - Close Redis connections
  - Clean up resources
  
- **Shutdown Hooks**:
  - Register cleanup functions
- **Shutdown Hooks**:
  - Register cleanup functions
  - Execute cleanup in order
  - Handle cleanup errors
  - Shutdown logging
  
- **Health Status During Shutdown**:
  - Health endpoint returns 503 during shutdown
  - Readiness probe fails during drain
  - Clear shutdown status indication

**Success Criteria**:
- Graceful shutdown functional
- No data loss on shutdown
- Connections closed cleanly
- Clean restarts possible
- Shutdown completes within timeout
- Proper logging of shutdown process

**Files to Create/Modify**:
- `apps/askable/ws-server.js` - Add signal handlers and shutdown logic
- `apps/askable/src/lib/websocket/shutdown.ts` - Shutdown utilities
- `apps/askable/src/lib/websocket/protocols/*.ts` - Cleanup on shutdown

---

#### AS-WS-2-6: Dynamic Handoff to Human Agents

**Objective**: Enable intelligent, dynamic handoff from the AI voice agent to real human sales or support agents, while preserving full context and keeping downstream systems (CRM) in sync.

**Current State**:
- All calls are handled entirely by the AI agent
- No native support for controlled escalation to human agents
- No standardized way to summarize the call for humans or update CRM status in real time

**Implementation Requirements**:
- **Qualifying Conversation Flow**:
  - Agent must ask a configurable sequence of leading, qualifying questions (e.g., intent, budget, product interest, urgency)
  - Qualifying logic should determine when a human handoff is appropriate (e.g., high-intent lead, complex support issue)
  - Handoff decision should be configurable per agent/tenant

- **Group-Based Human Routing**:
  - Define one or more human agent groups (e.g., `sales-india`, `support-level-2`) with associated phone numbers
  - Groups and phone numbers must be configured dynamically per tenant/agent (e.g., via DB / settings)
  - Support multiple phone numbers per group with prioritization or rotation strategies

- **Dynamic, Sticky Phone Selection**:
  - At handoff time, dynamically select the best human phone number from the configured group
  - Implement sticky routing: once a caller is connected to a human agent, future handoffs in the same session (and optionally future sessions) should prefer the same human where possible
  - Store and reuse the mapping between caller/session and human agent for stickiness

- **Pre-Connection Human Summary**:
  - Before connecting the call to the human agent, generate a brief, structured summary of the AI conversation (e.g., intent, key details, action requested)
  - Deliver this summary to the human channel (e.g., TTS preamble on the call, SMS/WhatsApp, or internal system view)
  - Ensure the summary is concise and tailored for fast human understanding

- **Live CRM Status Updates**:
  - Integrate with CRM or CRM-like data store to:
    - Create or update a lead/ticket for the caller
    - Mark status transitions (e.g., `ai_qualifying` → `handoff_in_progress` → `connected_to_human` → `completed`)
    - Attach the AI transcript, summary, and selected human agent metadata
  - Updates should be performed live as the handoff progresses

- **Observability & Safety**:
  - Log all handoff decisions, selected phone numbers (masked where required), and CRM updates for auditing
  - Provide configuration flags to enable/disable handoff per agent/tenant
  - Ensure fallback paths if no human is available (e.g., voicemail, schedule callback, continue with AI)

**Success Criteria**:
- AI agent can reliably identify when a human handoff is needed using qualifying questions
- Calls are routed to the correct human group and phone number dynamically
- Sticky routing reuses the same human where possible for an ongoing relationship
- Human agents receive a clear, actionable summary before speaking to the customer
- CRM records reflect real-time call status and contain conversation context
- Feature is configurable per agent/tenant and does not impact agents where handoff is disabled

**Files to Create/Modify (Future Work)**:
- `apps/askable/src/lib/websocket/protocols/exotel-handler.ts` - Handoff orchestration and call control
- `apps/askable/src/lib/db/agentConfig.ts` - Handoff configuration (groups, rules) per agent
- `apps/askable/src/lib/crm/*` (new) - CRM integration and status update helpers
- `apps/askable/askable-ws-server.md` & related docs - Configuration and operational runbooks

---

#### AS-WS-2-11: Basic E-commerce Integration

**Objective**: Enable AI agents to discover products from e-commerce platforms and add items to cart, allowing users to search for products via voice/text and perform basic cart operations.

**Current State**:
- No e-commerce integration capabilities
- Agents cannot search product catalogs
- No cart management functionality
- Limited use cases for e-commerce customers

**Implementation Requirements**:
- **Product Discovery**:
  - Integrate with e-commerce platform APIs (Shopify, WooCommerce, or custom REST APIs)
  - Product search functionality via natural language queries
  - Product filtering and sorting capabilities
  - Product information retrieval (name, price, description, images, availability)
  - Support for product variants (size, color, etc.)

- **Cart Management**:
  - Add products to cart via voice/text commands
  - View cart contents
  - Update cart quantities
  - Remove items from cart
  - Cart state persistence across sessions (optional)

- **Agent Integration**:
  - Gemini tools/functions for product search and cart operations
  - Natural language understanding for product queries
  - Context-aware product recommendations
  - Integration with existing agent flows (PreSales, Customer Service)

- **E-commerce Platform Support**:
  - Shopify API integration (primary)
  - WooCommerce API integration (secondary)
  - Custom REST API adapter pattern for extensibility
  - Platform-specific configuration per agent/tenant

- **Security & Privacy**:
  - Secure API key management for e-commerce platforms
  - Cart isolation per user/session
  - PCI compliance considerations for payment data (if applicable)
  - Rate limiting for API calls

**Success Criteria**:
- Agents can search and discover products from connected e-commerce platforms
- Users can add products to cart via voice/text commands
- Basic cart operations (view, add, update, remove) are functional
- Integration works with at least one major e-commerce platform (Shopify or WooCommerce)
- Product search results are relevant and accurate
- Cart state is maintained correctly during conversations
- Feature is configurable per agent/tenant
- No performance degradation to existing WS server functionality

**Files to Create/Modify**:
- `apps/askable/src/lib/ecommerce/*` (new) - E-commerce integration module
  - `shopify-client.ts` - Shopify API client
  - `woocommerce-client.ts` - WooCommerce API client
  - `ecommerce-adapter.ts` - Abstract adapter interface
  - `product-service.ts` - Product search and retrieval service
  - `cart-service.ts` - Cart management service
- `apps/askable/src/lib/websocket/protocols/*.ts` - Integrate e-commerce tools into agent flows
- `apps/askable/src/lib/db/agentConfig.ts` - E-commerce platform configuration per agent
- `packages/database/prisma/schema.prisma` - Add e-commerce configuration tables if needed
- `apps/askable/askable-ws-server.md` - Update documentation

**Related Features**:
- Integrates with AS-WS-2-9 (PreSales Agent Flows) for product discovery and recommendations
- Can leverage AS-WS-2-7 (Leads & Customer Data Collection) for cart abandonment follow-up
- May use AS-WS-2-6 (Dynamic Handoff) for complex purchase assistance

**Source**: External request (FEAT-0.2-EXT-001)

---

#### AS-WS-2-12: Conversation Summary Emails to Configured Admins

**Objective**: Send conversation summary emails (website and phone/call) only to **configured admins**, with **agent-level** configuration. Each agent can specify which admin email address(es) receive conversation summaries for that agent.

**Current State**:
- Summary emails use global env vars only: `ADMIN_EMAILS`, `CALL_SUMMARY_EMAIL`, `WEBSITE_CONVERSATION_EMAIL`.
- All agents share the same recipient list; no per-agent override.
- Summaries are sent when env is set; no agent-level enable/disable or recipient list.

**Implementation Requirements**:
- **Agent-level configuration**:
  - Add optional field(s) to agent config for conversation summary email recipients (e.g. `summaryEmailRecipients` or `adminEmails` as comma-separated list).
  - Optional: agent-level flag to enable/disable summary emails for that agent (e.g. `sendSummaryEmails`).
  - Config must be read where summary generation is triggered (website handler, voice-proxy, summarize API, call-summary flow) and passed into summary/email logic.

- **Recipient resolution**:
  - When agent config has summary recipient(s) defined, use that list for that agent’s conversation summary emails.
  - When agent config has no summary recipients (or feature not set), fall back to existing env: `ADMIN_EMAILS` then `CALL_SUMMARY_EMAIL` then `WEBSITE_CONVERSATION_EMAIL` for backward compatibility.
  - Support comma-separated lists for multiple recipients per agent.

- **Integration points**:
  - Website: `website-handler.ts` and `POST /api/conversations/summarize` — resolve recipient from agent/site config when generating summary and sending email.
  - Phone/Exotel: call summary flow and `generateAndStoreConversationSummary` / `sendCallSummaryEmail` — resolve recipient from agent config for the active agent.
  - Voice-proxy (if it triggers summarize API): pass agent id/context so API can resolve agent-level recipients.

- **Storage**:
  - Agent config may live in existing agent config store (e.g. DB or CMS). Add schema or config shape for `summaryEmailRecipients` (and optional `sendSummaryEmails`) per agent; no new table required if agent config is JSON/key-value.

**Success Criteria**:
- When an agent has summary email recipients configured, conversation summary emails for that agent are sent only to those addresses.
- When an agent has no summary recipients configured, behavior is unchanged: fall back to env vars.
- Existing deployments without agent-level config continue to work (env-only).
- Applies to both website conversation summaries and phone/call summary emails.

**Files to Create/Modify**:
- Agent config schema / types — add `summaryEmailRecipients?: string` (comma-separated) and optionally `sendSummaryEmails?: boolean`.
- `apps/askable/src/lib/conversation-summary.ts` — accept optional `emailRecipient` from caller; callers resolve from agent config or env.
- `apps/askable/src/app/api/conversations/summarize/route.ts` — resolve agent, load agent config, pass agent-level recipients (or env fallback) into summary generation.
- `apps/askable/src/lib/websocket/protocols/website-handler.ts` — resolve agent config and pass agent-level summary recipients when triggering summary.
- `apps/askable/src/lib/call-summary.ts` and Exotel/call summary flow — resolve agent config and pass agent-level recipients for call summary emails.
- `apps/askable/src/lib/websocket/voice-proxy.js` — when calling summarize API, ensure agent id/context is sent so API can resolve agent-level config.
- `apps/askable/askable-ws-server.md` — this section; update any agent-config docs that describe email behavior.

**Related Features**:
- Builds on AS-WS-2-7 (Leads & Customer Data Collection) — collected data is already included in summary emails; this feature only changes who receives the email per agent.
- Conversation tracking and summary generation are existing; this is a configuration and recipient-resolution change.

**Source**: FEAT-0.2-RLSE-001 (rlse/v0.2.0/rlse-doc.md)

**Implementation notes (completed):**
- Agent config: `summaryEmailRecipients` (comma-separated) in `AgentConfig` and `getAgentConfigBySiteId`.
- `getSummaryEmailOptions(agentId)` in `@/lib/summary-email-options.ts` resolves to/BCC; when agent has recipients, BCC = Askable admins from env.
- `generateAndStoreConversationSummary` accepts `emailBcc`; website path uses `sendEmail({ to, bcc })`; phone path passes bcc to `sendCallSummaryEmail`.
- Summarize API and website-handler use `getSummaryEmailOptions(agentId)` and pass to + bcc. Call-summary uses same helper and passes bcc to `sendCallSummaryEmail`.
- Design: `rlse/v0.2.0/design-docs/as-ws-2-12-summary-email-admins-design.md`.

---

### Version 0.3.0 Features

#### AS-WS-3-1: Load Balancing Support

**Objective**: Enable multiple server instances behind a load balancer with proper session affinity and shared state management.

**Implementation Requirements**:
- **Sticky Sessions**:
  - Session affinity based on sessionId
  - Load balancer configuration
  - Session routing logic
  - Fallback mechanisms
  
- **Shared State Management**:
  - All state in Redis (already implemented)
  - No in-memory state dependencies
  - Stateless server design
  - Shared connection pool (optional)
  
- **Load Balancer Configuration**:
  - Health check configuration
  - Session affinity rules
  - Weighted routing
  - Failover configuration
  
- **Multi-Instance Coordination**:
  - Instance registration
  - Instance health tracking
  - Dynamic instance discovery
  - Instance removal on failure

**Success Criteria**:
- Multiple instances work correctly
- Session affinity maintained
- No session loss on instance failure
- Load distributed evenly
- Failover functional

---

#### AS-WS-3-2: Horizontal Scaling

**Objective**: Support horizontal scaling with multiple server instances, shared session management, and distributed coordination.

**Implementation Requirements**:
- **Distributed Session Management**:
  - Redis-based session storage (already implemented)
  - No local session state
  - Session locking for updates
  - Distributed session cleanup
  
- **Instance Coordination**:
  - Instance discovery mechanism
  - Instance health monitoring
  - Leader election (if needed)
  - Coordination via Redis
  
- **Scaling Configuration**:
  - Environment-based scaling
  - Auto-scaling triggers
  - Scaling policies
  - Resource limits
  
- **State Synchronization**:
  - Shared connection pool state
  - Metrics aggregation
  - Log aggregation
  - Configuration synchronization

**Success Criteria**:
- Horizontal scaling functional
- No state conflicts
- Proper load distribution
- Auto-scaling works
- Performance scales linearly

---

#### AS-WS-3-3: Advanced Monitoring

**Objective**: Implement comprehensive APM integration, distributed tracing, and performance profiling.

**Implementation Requirements**:
- **APM Integration**:
  - Choose APM tool (New Relic, Datadog, or custom)
  - Instrument code with APM SDK
  - Custom metrics and events
  - Error tracking integration
  
- **Distributed Tracing**:
  - Trace ID propagation
  - Span creation for operations
  - Trace context across services
  - Trace visualization
  
- **Performance Profiling**:
  - CPU profiling
  - Memory profiling
  - Connection profiling
  - Bottleneck identification
  
- **Alerting**:
  - Alert rule configuration
  - Multi-channel alerting (email, Slack, PagerDuty)
  - Alert aggregation
  - Alert escalation

**Success Criteria**:
- APM integration functional
- Distributed tracing works
- Performance profiling available
- Alerts trigger appropriately
- Comprehensive observability

---

#### AS-WS-3-4: Rate Limiting

**Objective**: Implement per-connection and per-IP rate limiting to prevent abuse and ensure fair resource usage.

**Implementation Requirements**:
- **Rate Limiting Middleware**:
  - Rate limit check on connection
  - Per-IP rate limiting
  - Per-connection rate limiting
  - Per-agent rate limiting
  
- **Redis-Based Rate Limiting**:
  - Use Redis for rate limit counters
  - Sliding window algorithm
  - Token bucket algorithm
  - Distributed rate limiting
  
- **Rate Limit Configuration**:
  - Configurable limits per protocol
  - Configurable limits per agent
  - Dynamic limit adjustment
  - Rate limit headers in responses
  
- **Rate Limit Handling**:
  - Graceful rate limit responses
  - Rate limit error messages
  - Rate limit logging
  - Rate limit metrics

**Success Criteria**:
- Rate limiting functional
- Prevents abuse effectively
- Configurable limits
- No false positives
- Performance impact minimal

---

#### AS-WS-3-5: Connection Timeout Configuration

**Objective**: Provide configurable connection timeouts per protocol, agent, or use case.

**Implementation Requirements**:
- **Timeout Configuration**:
  - Protocol-specific timeouts
  - Agent-specific timeouts
  - Environment-based timeouts
  - Dynamic timeout adjustment
  
- **Timeout Management**:
  - Configurable timeout values
  - Timeout override mechanisms
  - Timeout logging
  - Timeout metrics
  
- **Adaptive Timeouts**:
  - Adjust timeouts based on network conditions
  - Learn optimal timeout values
  - Timeout recommendations
  - Automatic timeout tuning

**Success Criteria**:
- Configurable timeouts functional
- Protocol-specific timeouts work
- Agent-specific timeouts work
- Adaptive timeouts improve performance
- Timeout configuration easy to manage

---

#### AS-WS-3-8: Improved barge-in behavior and speaker voice isolation

**Objective**: Improve barge-in correctness and isolate the intended user voice in noisy environments to avoid premature turn termination and false interruptions.

**Implementation Requirements**:
- Server-side VAD mode:
  - Disable proxy time-based silence timer when `serverVadEnabled` is active.
  - Use VAD-emitted `audioStreamEnd` to drive `silence_detected` and the existing “no agent response after silence” timeout flow.
- Future barge-in correctness (candidate → confirm):
  - Confirm interruption candidates using short ASR (or ASR confidence) / a lightweight “actual speech” classifier.
  - Require sustained speech and stricter thresholds during agent speech.
- Speaker voice isolation (planned enhancement):
  - Add speaker verification (enrollment + embedding match) and/or diarization to distinguish user voice from other/background speech.

**Success Criteria**:
- With server VAD enabled, `silence_detected` should not trigger while the user is actively speaking (including short intra-utterance pauses).
- In noisy backgrounds, user speech segmentation is more stable and agent response timing is less affected by mid-sentence cutoffs.
- False interruptions from background/other speakers are reduced.

---

#### AS-WS-3-11: Askable Voice Playground

**Objective**: Provide a controlled place to experiment with **voice parameters** for Askable agents and compare behavior across tasks, so teams can tune synthesis, pacing, and provider settings with less guesswork.

**Release classification**: **Low-risk addition** to **v0.3.0**, **approved by rlse-mgmt** (not part of the original v0.3.0 perf/ops core scope; pulled in explicitly). Source: `rlse/v0.3.0/rlse-doc.md`.

**Scope (summary)**:
- Try alternate voice / TTS-related parameters per agent or scenario.
- Compare outcomes for **different tasks** (e.g. support vs sales vs short prompts).
- Keep blast radius small: playground or internal-only surfaces preferred until defaults are promoted.

**Success Criteria**:
- Operators or internal users can vary parameters and observe differences in a single session or repeatable test.
- Changes do not weaken production isolation of API keys, prompts, or tenant boundaries.

---

#### AS-WS-3-12: Twilio telephony support

**Objective**: Run telephony agents on **Twilio** with the same conversation quality targets as existing phone integrations, and improve **testability** (including **dial-in to a conference number** on the Twilio test-call page).

**Release classification**: **Low-risk addition** to **v0.3.0**, **approved by rlse-mgmt**. Integration is **de-risked** by a **wrapper** around existing flows so the **core telephony handler** changes stay **minimal**. Source: `rlse/v0.3.0/rlse-doc.md`.

**Scope (summary)**:
- Twilio signaling / media path wired through a dedicated adapter or wrapper into the shared voice pipeline.
- Test-call UI: support **dialing into a conference** for joint debugging or QA.
- Preserve existing Exotel (or other) behavior where present; feature-flag or config-gate Twilio per tenant/agent as needed.

**Success Criteria**:
- End-to-end call connects through Twilio for configured agents.
- Test conference dial-in works for staged validation.
- No regression to non-Twilio telephony paths when Twilio is disabled.

---

## Multilingual Support for Phone Call Agents

### Overview

The Askable WS Server supports multilingual phone call agents through the `languageCode` field in agent configuration. This allows agents to be configured with a default language, which is used when building system prompts for phone calls.

### Implementation Details

**Agent Configuration:**
- Agents can include a `languageCode` field in their `configuration` object
- The `languageCode` is parsed by `getAgentConfigBySiteId()` function
- Supported language codes: `en`, `hi`, `mr`, `ta`, `te`, `bn`, `kn`, `ml`, `de`, `th`
- Language codes are case-insensitive and normalized to lowercase

**Language Resolution Priority:**
1. **Agent Configuration** (`configuration.languageCode`) - Highest priority
2. **Custom Parameters** (`customParams.language` in Exotel calls) - Medium priority
3. **Default** (`'en'`) - Fallback

**System Prompt Building:**
- The `buildFullSystemPrompt()` function uses the resolved language code to generate language-specific instructions
- Language instructions are appended to the system prompt in the `[LANGUAGE_INSTRUCTIONS]` section
- For Indian languages, the system uses code-mixed language (English words when appropriate)
- For other languages, the system uses native language instructions

**Usage in Phone Calls:**
- When Exotel calls `/api/exotel/get-vapi-url`, the system:
  1. Fetches agent configuration using `getAgentConfigBySiteId()`
  2. Extracts `languageCode` from agent configuration
  3. Falls back to query parameter `language` if not in config
  4. Defaults to `'en'` if neither is available
  5. Builds enhanced system prompt with language instructions
  6. Stores language in session for WebSocket handler

**Agent Creation:**
- Test page available at `/create-agent` for creating agents with multilingual support
- API endpoint: `POST /api/create-agent`
- Required fields: `name`, `tenantId`, `userId`, `type`, `configuration.systemPrompt`
- Optional fields: `configuration.languageCode`, `status`, `knowledgeSourceIds`
- Endpoint only supports creation (no updates or modifications)

**Example Agent Configuration:**
```json
{
  "name": "Hindi Support Agent",
  "tenantId": "test-tenant",
  "userId": "user-001",
  "type": "support",
  "status": "active",
  "configuration": {
    "systemPrompt": "You are a helpful customer support agent for an e-commerce company.",
    "languageCode": "hi"
  },
  "knowledgeSourceIds": []
}
```

**Testing:**
- Use `/create-agent` page to create test agents
- Agents can be tested via Exotel phone calls
- Language code from agent config will be used automatically
- Can be overridden by passing `language` query parameter in Exotel calls

## Implementation Notes

- All features should maintain backward compatibility
- Security features (JWT, session management) must be preserved
- Performance optimizations should not compromise reliability
- Monitoring should have minimal performance impact
- Horizontal scaling requires stateless server design
- Connection pooling should be configurable and optional
- Health checks should be lightweight and fast
- Error handling should be comprehensive but not verbose
- Metrics collection should be efficient and non-blocking
- Multilingual support maintains backward compatibility (defaults to English if languageCode not provided)

---

**Last Updated:** April 2026  
**Maintained By:** Askable Development Team
