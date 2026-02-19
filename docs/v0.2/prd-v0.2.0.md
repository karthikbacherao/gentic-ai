# Askable PRD – Version 0.2.0

**Product:** Askable  
**Version:** 0.2.0  
**Last Updated:** February 18, 2026  
**Owner:** Product / Rlse-mgmt  

---

## 1. Product Goals and Scope (v0.2.0)

**Goals**
- Build on v0.1.0 foundation with performance improvements (connection pooling, language detection fixes)
- Enhance agent capabilities with dynamic handoff, lead collection, and specialized agent flows
- Expand widget functionality with dynamic actions, voice forms, and analytics
- Improve platform reliability and observability
- Achieve 60% test coverage (combined integration + regression)

**In-Scope for v0.2.0**
- Connection pooling for faster WebSocket connections
- Dynamic handoff to human agents
- Leads & customer data collection
- Specialized agent flows (LeadsQual, PreSales, Customer Service)
- Embeddable voice widget with dynamic actions
- Voice-powered forms for data collection
- Basic widget analytics
- Enhanced widget customization
- CSP evaluation & implementation for audio processing
- Redis caching layer
- CDN integration
- Real-time alerting
- Testing frameworks and coverage requirements
- Basic e-commerce integration for product discovery and cart functionality (external request)

**Out of Scope / Future**
- Full dashboard UI completion
- Encryption at rest
- Comprehensive audit logging
- Horizontal scaling
- Full E2E automation
- Advanced analytics dashboards
- Knowledge graph-based personalization
- Load balancing
- Advanced theming
- Recommended product URLs
- Intent-based auto-open

---

## 2. Feature Catalogue (v0.2.0)

**Columns:**  
- **Feature ID** – Stable identifier (e.g., FEAT-0.2-001)  
- **Feature** – Short name  
- **Description** – High-level requirement  
- **Priority** – High / Medium / Low  
- **Source** – Internal / External / Compliance  
- **Status** – Planned / In progress / Done  

### 2.1 External Feature Requests

| Feature ID | Feature | Description | Priority | Source | Status |
|------------|---------|-------------|----------|--------|--------|
| **FEAT-0.2-EXT-001** | Basic E-commerce Integration | Enable AI agents to discover products from e-commerce platforms and add items to cart. Allows users to search for products via voice/text and perform basic cart operations (add to cart, view cart). | Medium | External | Requested |

**Rationale:** External customer request for e-commerce integration capability. Enables voice-powered product discovery and shopping cart functionality, expanding use cases for e-commerce customers.

**Use Case:** Users can ask the AI agent questions like "Find me a red jacket under $100" or "Add this product to my cart", and the agent can search product catalogs and interact with shopping cart systems.

**Notes:** This is a basic integration - full e-commerce platform support (Shopify, WooCommerce, etc.) may require additional work. Initial scope focuses on product discovery and basic cart operations.

---

## 3. Acceptance Criteria (High-Level)

- **E-commerce Integration**
  - AI agents can search and discover products from connected e-commerce platforms
  - Agents can add products to cart via voice/text commands
  - Basic cart operations (view cart, add items) are supported
  - Integration works with common e-commerce platforms (Shopify, WooCommerce, or custom APIs)

---

## 4. Dependencies and Risks

**Dependencies:**
- E-commerce platform APIs (Shopify, WooCommerce, or custom)
- Product catalog access and indexing
- Cart management system integration

**Risks:**
- Different e-commerce platforms may have varying API structures
- Product catalog size and update frequency
- Cart state management across sessions
- Security considerations for cart operations

---

## 5. Related Documentation

- Release document: `rlse/v0.2.0/rlse-doc.md`
- Askable platform docs: `apps/askable/askable-*.md`
- Previous PRD: `docs/v0.1/prd-v0.1.0.md`
