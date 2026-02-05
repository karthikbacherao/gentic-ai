# Askable Platform Overview

**Version:** 0.1.0  
**Last Updated:** January 2025  
**Status:** Active Development

---

## Executive Summary

Askable is currently at version 0.1.0 with core production features deployed and operational. The platform's customer-facing website, voice AI widgets, WebSocket server, and knowledge service are fully functional and serving users. Several components including the dashboard, security features, performance optimizations, and observability tools are partially implemented with core functionality working but require enhancements for enterprise-grade deployment. The following table provides a detailed breakdown of each component's status, current capabilities, and planned improvements.

| Component | Status | Version | Key Features | Next Steps |
|-----------|--------|---------|--------------|------------|
| **Website - Messaging** | ✅ Production | 0.1.0 | Interactive voice demo, waitlist signup, value proposition messaging, industry-specific pages | Voice widget activation, improved conversion messaging, A/B testing |
| **Askable Widget** | ✅ Production | 0.1.0 | Multiple widget types (WS, Native, Live), Shadow DOM isolation, SRI/CSP | Performance optimization, additional widget variants |
| **Askable WS Server** | ✅ Production | 0.1.0 | WebSocket proxy, JWT authentication, session management, connection handling | Connection pooling, load balancing |
| **Knowledge Service** | ✅ Production | 0.1.0 | Vector search, BM25, reranking, multi-tenant, Trigger.dev jobs | Cross-lingual search, advanced reranking |
| **Askable Dashboard** | ⚠️ Partial | 0.1.0 | Agent management, analytics, knowledge management | Complete UI implementation, advanced analytics |
| **Security & Compliance** | ⚠️ Partial | 1.0 | JWT auth, SRI, CSP, DPA template, security.txt | Encryption at rest, comprehensive audit logging |
| **Performance** | ⚠️ Partial | 0.1.0 | 30s connection timeout, optimized widget builds | Caching layer, CDN integration, connection pooling |
| **Testing & Testability** | ⚠️ Partial | 0.1.0 | Security test plans, manual testing | Automated test suite, E2E testing |
| **Storage & Scalability** | ⚠️ Partial | 0.1.0 | Redis sessions, Supabase vector store, multi-tenant | Horizontal scaling, data partitioning |
| **Observability** | ⚠️ Partial | 0.1.0 | Basic logging, error tracking | Comprehensive monitoring, APM, alerting |

**Legend:**
- ✅ **Production**: Fully implemented and deployed
- ⚠️ **Partial**: Core features implemented, enhancements needed
- ❌ **Not Started**: Not yet implemented

---

## Detailed Pages 

| Section Name | Current Version | Status | Detailed Documentation |
|--------------|----------------|--------|----------------------|
| Website - Messaging | 0.1.0 | ✅ Production | [askable-website.md](./askable-website.md) |
| Askable Widget | 0.1.0 | ✅ Production | [askable-widget.md](./askable-widget.md) |
| Askable WS Server | 0.1.0 | ✅ Production | [askable-ws-server.md](./askable-ws-server.md) |
| Askable Knowledge Service | 0.1.0 | ✅ Production | [askable-knowledge-service.md](./askable-knowledge-service.md) |
| Askable Dashboard | 0.1.0 | ⚠️ Partial | [askable-dashboard.md](./askable-dashboard.md) |
| Security & Compliance | 1.0 | ⚠️ Partial | [SECURITY.md](./SECURITY.md) |
| Performance | 0.1.0 | ⚠️ Partial | [askable-performance.md](./askable-performance.md) |
| Testing & Testability | 0.1.0 | ⚠️ Partial | [askable-testing-testability.md](./askable-testing-testability.md) |
| Storage & Scalability | 0.1.0 | ⚠️ Partial | [askable-storage-scalability.md](./askable-storage-scalability.md) |
| Observability | 0.1.0 | ⚠️ Partial | [askable-observability.md](./askable-observability.md) |

---

## 1. Website - Messaging

**Version:** 0.1.0  
**Status:** ✅ Production

### What Customers See When They Visit Askable

**Homepage Experience:**
- **Hero Section**: "Give Your Website a Voice" headline with value proposition messaging emphasizing voice AI over traditional chatbots
- **Interactive Voice Demo**: "Hear It In Action" button that opens a voice demo drawer where customers can experience Askable's voice AI capabilities
- **Key Value Propositions**: Visual highlights for Multilingual Support, Knowledgeable Answers, and Instant Setup
- **Solutions Overview**: Three core solutions (Customer Support, FAQ Automation, Sales Enablement) with benefits
- **Industry Focus**: Industry-specific pages for BFSI, E-commerce, Travel, and Real Estate with tailored messaging
- **Use Cases**: Lead Form, Document Champion, Product Detailing, Sales Assistance
- **Key Capabilities**: Advanced NLU, instant website connection, detailed analytics, product knowledge base
- **Business Impact**: ROI-focused messaging with metrics and outcomes
- **Waitlist Signup**: Email capture form with success/error messaging ("Successfully joined the waitlist! We'll be in touch soon.")
- **Footer**: Simple footer with links and company information

**Voice Demo Experience:**
- **Voice Demo Drawer**: Opens when customers click "Hear It In Action"
- **AI Agent Introduction**: Askable introduces itself and explains capabilities
- **Interactive Conversation**: Customers can ask questions about Askable's features, voice AI, customization, languages, and integration
- **Email Collection**: At the end of conversation, Askable asks for email address and uses function calling to submit to waitlist
- **Multi-language Support**: Demo supports multiple languages with code-mixed Indian language support

### What's Implemented (Customer-Facing Messaging)

- **Value Proposition Messaging**: Clear differentiation from chatbots, emphasis on voice AI, multilingual support, and 24/7 availability
- **Interactive Voice Demo**: Fully functional voice AI demo that showcases Askable's capabilities in real-time
- **Waitlist Functionality**: Email capture with API integration (`/api/waitlist`), success/error messaging, and form validation
- **Industry-Specific Messaging**: Tailored hero sections and messaging for BFSI, E-commerce, Travel, and Real Estate industries
- **Conversion-Focused CTAs**: Multiple call-to-action buttons ("Hear It In Action", "Learn More", "Join the Waitlist")
- **Visual Design**: Modern gradient backgrounds, responsive design, smooth animations, and professional typography
- **Messaging Flow**: Clear progression from problem statement → solution → demo → waitlist signup

### What Needs to Be Done Next

**Activate Voice Widget on Homepage**: Currently commented out - enable the voice widget on the main homepage so customers can interact with Askable directly without opening the demo drawer. This provides immediate value and better conversion opportunities.

**Improve Conversion Messaging**: Add social proof (testimonials, customer logos, usage statistics), create urgency messaging ("Limited early access"), and enhance value proposition with specific ROI metrics and case studies.

**A/B Testing Framework**: Implement A/B testing for different messaging variations, headline testing, CTA button text, and value proposition positioning to optimize conversion rates.

**Enhanced Onboarding Flow**: After waitlist signup, provide immediate next steps (demo access, documentation links, or personalized onboarding email sequence).

**Detailed Documentation:** [askable-website.md](./askable-website.md)

---

## 2. Askable Widget - Website Widget

**Version:** 0.1.0  
**Status:** ✅ Production

### What's Implemented

- **Multiple Widget Variants**: 
  - `askable-ws.js` - WebSocket proxy with backend processing (recommended for security)
  - `askable-native.js` - Native audio with Gemini Live API
  - `askable-live.js` - Live API variant
  - `askable.js` - React-based widget with hooks
- **Security Features**: Shadow DOM isolation, Subresource Integrity (SRI), Content Security Policy (CSP), JWT authentication
- **UI Features**: Smooth scroll hide/show, state transitions, language selector, microphone button with visual feedback
- **Connection Handling**: 30-second timeout, automatic retry logic, connection state management
- **Audio Features**: Audio resampling (44.1kHz/48kHz → 16kHz), playback at 24kHz, echo cancellation, noise suppression
- **Build System**: Automated SRI hash generation, TypeScript compilation, minification

### What Needs to Be Done Next

Performance optimization for widget bundle sizes, implement widget analytics and usage tracking, add support for additional widget customization options (themes, positioning, sizing). Create widget configuration UI in dashboard. **Planned for v0.3:** recommended product URLs and secure redirection from conversation (display and redirect to product pages with open-redirect prevention; see [askable-widget.md](./askable-widget.md) AS-WIDGET-3-7).

**Detailed Documentation:** [askable-widget.md](./askable-widget.md)

---

## 3. Askable WS Server - Backend

**Version:** 0.1.0  
**Status:** ✅ Production

### What's Implemented

- **WebSocket Server**: Standalone Node.js WebSocket server handling client connections
- **Protocol Support**: Website protocol and Exotel protocol handlers
- **Authentication**: JWT token validation for WebSocket connections
- **Session Management**: Redis-based session storage and retrieval
- **Gemini Integration**: Proxy connection to Google Gemini Multimodal Live API
- **Connection Handling**: 30-second connection timeout, graceful error handling
- **Audio Processing**: Real-time audio streaming, format conversion, resampling
- **Conversation Tracking**: Transcript accumulation for summary generation
- **Multi-tenant Support**: Tenant isolation via session scoping

### What Needs to Be Done Next

Implement connection pooling and load balancing for horizontal scaling. Add connection health monitoring and automatic failover. Implement rate limiting per connection and message throttling.

**Detailed Documentation:** [askable-ws-server.md](./askable-ws-server.md)

---

## 4. Askable Knowledge Service

**Version:** 0.1.0  
**Status:** ✅ Production

### What's Implemented

- **Vector Search**: Semantic search using OpenAI/Google AI embeddings with Supabase vector store
- **Hybrid Search**: BM25 full-text search combined with vector similarity
- **Reranking**: Configurable reranking methods (hybrid-score, BM25 boost)
- **Website Indexing**: Automated website discovery using Firecrawl, content scraping, chunking, and embedding generation
- **Background Jobs**: Trigger.dev integration for reliable job processing (website indexing, URL processing, weekly rescans)
- **Multi-tenant Architecture**: Complete tenant isolation with `tenantId` scoping
- **Configuration Management**: Customizable chunking, filtering, reranking, and BM25 parameters
- **RESTful API**: Complete API for website management, search, and configuration
- **Dashboard**: Material-UI interface for managing websites, URLs, and search configuration

### What Needs to Be Done Next

Implement cross-lingual search capabilities and advanced reranking with cross-encoder models. Add support for document connectors (PDF, Word, etc.) and improve search result relevance with query expansion techniques.

**Detailed Documentation:** [askable-knowledge-service.md](./askable-knowledge-service.md)

---

## 5. Askable Dashboard

**Version:** 0.1.0  
**Status:** ⚠️ Partial

### What's Implemented

- **Agent Management**: Create, configure, and manage AI agents
- **Knowledge Management**: Website indexing, document management, search configuration
- **Analytics Pages**: Performance metrics, leads tracking, reports (UI structure in place)
- **Settings**: Account, API, branding, team, and notification settings
- **Security Pages**: Audit logs, encryption, PII management, RBAC (UI structure)
- **Workflow Management**: Builder, escalation, logic, API triggers (UI structure)
- **Integrations**: CRM, marketing, ticketing, API integrations (UI structure)
- **Authentication**: Login, session management, logout

### What Needs to Be Done Next

Complete implementation of analytics dashboards with real-time data visualization. Implement comprehensive security features (audit logging, encryption management, RBAC). Add workflow builder functionality and complete integration implementations. Enhance user management and team collaboration features.

**Detailed Documentation:** [askable-dashboard.md](./askable-dashboard.md)

---

## 6. Security & Compliance

**Version:** 1.0  
**Status:** ⚠️ Partial

### What's Implemented

- **Authentication**: JWT tokens for WebSocket connections, origin validation, session-based authentication
- **Security Headers**: CSP headers, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy
- **Subresource Integrity**: SRI hash generation and validation for widget scripts
- **Data Privacy**: IP address removal from summary emails, DPA template created
- **Vulnerability Disclosure**: security.txt file with contact information
- **Session Isolation**: Per-connection variable scoping, memory isolation
- **Input Validation**: Basic JSON parsing, language validation
- **Rate Limiting**: Browser fingerprint-based quota (10 sessions/day)

### What Needs to Be Done Next

Implement encryption at rest for session data and conversation transcripts. Add comprehensive audit logging for all security events. Complete GDPR/DPDP/CCPA compliance implementation with data export and deletion APIs. Implement IP-based rate limiting and message-level rate limits.

**Detailed Documentation:** [SECURITY.md](./SECURITY.md)

---

## 7. Performance

**Version:** 0.1.0  
**Status:** ⚠️ Partial

### Current Performance Level

- **Connection Timeout**: 30 seconds (configurable timeout for connection establishment)
- **Widget Bundle Sizes**: 
  - `askable-ws.js`: ~196KB (minified)
  - `askable-native.js`: ~246KB (minified)
  - `askable-live.js`: ~242KB (minified)
  - `askable.js`: ~449KB (minified)
- **Audio Processing**: Real-time resampling and playback with minimal latency
- **WebSocket Performance**: Handles concurrent connections, message queuing for connection establishment
- **Knowledge Service**: Vector search with sub-second response times, batch processing for embeddings

### What Needs to Be Done Next

Implement Redis caching layer for frequently accessed data (agent configs, session data). Add CDN integration for widget script delivery to reduce latency globally. Implement connection pooling for WebSocket server to improve connection establishment speed. Add performance monitoring and metrics collection for proactive optimization.

**Detailed Documentation:** [askable-performance.md](./askable-performance.md)

---

## 8. Testing & Testability

**Version:** 0.1.0  
**Status:** ⚠️ Partial

### What's Implemented

- **Security Test Plans**: Comprehensive test plans for JWT authentication, SRI, CSP headers
- **Manual Testing**: Widget testing page, WebSocket connection testing
- **Test Documentation**: Detailed test cases, execution checklists, test data requirements
- **Error Scenarios**: Timeout handling, connection failures, invalid inputs

### What Needs to Be Done Next

Implement automated test suite with unit tests, integration tests, and E2E tests. Add test coverage reporting and continuous integration. Create test fixtures and mocks for isolated testing. Implement performance testing and load testing for WebSocket server and knowledge service.

**Detailed Documentation:** [askable-testing-testability.md](./askable-testing-testability.md)

---

## 9. Storage & Scalability

**Version:** 0.1.0  
**Status:** ⚠️ Partial

### What's Implemented

- **Session Storage**: Redis (Upstash) for WebSocket session data with 1-hour TTL
- **Vector Storage**: Supabase PostgreSQL with pgvector extension for embeddings
- **Database**: Supabase PostgreSQL with Prisma ORM, multi-tenant schema
- **Background Jobs**: Trigger.dev for reliable job processing and scheduling
- **Multi-tenant Architecture**: Tenant isolation at database and application level

### What Needs to Be Done Next

Implement horizontal scaling for WebSocket server with load balancing and connection distribution. Add data partitioning strategies for large-scale deployments. Implement database connection pooling and read replicas for improved performance. Add data archival and lifecycle management for old conversations and sessions.

**Detailed Documentation:** [askable-storage-scalability.md](./askable-storage-scalability.md)

---

## 10. Observability

**Version:** 0.1.0  
**Status:** ⚠️ Partial

### What's Implemented

- **Logging**: Structured logging with logger utility, log levels (debug, info, warn, error)
- **Error Tracking**: Error logging in WebSocket handlers, API routes, and widget components
- **Connection Monitoring**: Connection start/end logging, session tracking
- **Performance Logging**: Connection setup time tracking, message processing logs

### What Needs to Be Done Next

Implement comprehensive monitoring solution with APM (Application Performance Monitoring). Add alerting for critical errors, connection failures, and performance degradation. Create dashboards for real-time metrics (connection count, message throughput, error rates). Implement distributed tracing for request flow across services. Add log aggregation and analysis tools.

**Detailed Documentation:** [askable-observability.md](./askable-observability.md)

---

## Next Steps

1. **Immediate (Week 1-2)**: ✅ Complete - All detailed documentation created
2. **Short-term (Month 1)**: Complete dashboard implementation, enhance observability, implement automated testing
3. **Medium-term (Month 2-3)**: Performance optimization, comprehensive testing suite, security enhancements
4. **Long-term (Month 4-6)**: Scalability improvements, advanced features, enterprise-grade deployment

---

**Last Updated:** January 2025  
**Maintained By:** Askable Development Team
