# Design: AS-WS-2-11 Basic E-commerce Integration

**Version:** v0.2.0  
**Feature ID:** AS-WS-2-11  
**Last updated:** 2026-02-18

---

## Summary

This design implements basic e-commerce integration for Askable agents using Shopify's public-facing Storefront API. The feature is controlled by feature flags in agent configuration (`enableEcommerce` and per-tool flags), allowing agents to search products, add items to cart, and begin checkout. The implementation includes workflow support for sending product recommendations via email/SMS/WhatsApp and triggering phone calls. The design prioritizes extensibility for future e-commerce platforms while focusing on Shopify for the initial version.

---

## Considerations

### Alternatives Considered

1. **Admin API vs Storefront API**: 
   - Admin API requires private access tokens and has stricter rate limits
   - Storefront API is public-facing, designed for customer-facing applications, and uses GraphQL
   - **Chosen**: Storefront API for better security and public access patterns

2. **Direct API calls vs Workflow-based**:
   - Direct API calls would be simpler but less flexible
   - Workflow-based approach allows for async processing, retries, and integration with notification systems
   - **Chosen**: Hybrid - direct API calls for real-time operations (cart), workflows for async operations (notifications, phone calls)

3. **Cart Management**:
   - Server-side cart storage vs client-side cart tokens
   - Shopify Storefront API uses cart tokens (client-side) for cart management
   - **Chosen**: Use Shopify cart tokens stored in session/Redis for cart persistence

4. **Feature Flag Granularity**:
   - Single flag vs per-tool flags
   - Per-tool flags provide better control and gradual rollout
   - **Chosen**: Per-tool feature flags (`enableAddToCart`, `enableBeginCheckout`) plus master flag (`enableEcommerce`)

### Constraints

- Must work with existing agent configuration structure (JSON in `configuration` field)
- Must integrate with existing Gemini tool call pattern
- Must support multi-tenancy (tenantId/userId isolation)
- Must not break existing WS server functionality
- Shopify Storefront API requires store URL and public access token

### Impact

- **Positive**: Enables e-commerce use cases, expands agent capabilities, improves conversion opportunities
- **Risks**: Additional API dependencies, potential rate limiting, cart state management complexity
- **Dependencies**: Shopify Storefront API, workflow system, notification services (email/SMS/WhatsApp)

---

## Design Choice and Rationale

### 1. Agent Configuration Structure

**Structure:**
```typescript
{
  enableEcommerce: boolean,
  eCommerce: {
    shopifyUrl: string,
    enableSearchProducts: boolean,
    enableAddToCart: boolean,
    enableBeginCheckout: boolean,
    // Future: enableCustomerInfo, etc.
  }
}
```

**Rationale**: 
- Master flag (`enableEcommerce`) controls overall feature availability
- Per-tool flags allow granular control and gradual rollout
- Nested `eCommerce` object keeps configuration organized and extensible
- `shopifyUrl` stored in config for multi-store support per agent

### 2. Shopify Integration Approach

**Implementation:**
- Use Shopify AJAX Cart API (`/cart/add.js`) for adding items to cart (no authentication required)
- Use Shopify Storefront API (GraphQL) only for product search (optional, requires token)
- Redirect to `/checkout` URL for checkout (items already in cart via AJAX)
- No cart token storage needed - Shopify manages cart state via cookies

**Rationale**:
- AJAX Cart API is simpler and doesn't require authentication tokens
- Public endpoints reduce security concerns and setup complexity
- Cart state managed by Shopify via cookies (no server-side cart management needed)
- Storefront API only needed for product discovery (can be made optional)
- Checkout redirect is straightforward - just redirect to `/checkout` after adding items

### 3. Workflow Architecture

**Structure:**
- `apps/askable/src/lib/workflow/e-commerce/` directory
- Separate workflow functions for:
  - `send-product-recommendation.ts` - Email/SMS/WhatsApp product sharing
  - `trigger-customer-call.ts` - Phone call initiation
  - `ecommerce-workflows.ts` - Core e-commerce workflow utilities

**Rationale**:
- Workflows enable async processing and retries
- Separation of concerns (notifications vs cart operations)
- Reusable workflow patterns from existing lead-notification workflows
- Supports future expansion (abandoned cart, follow-up calls, etc.)

### 4. Gemini Tools Integration

**Tools:**
- `search_products` - Search products by query
- `add_to_cart` - Add product variant to cart
- `begin_checkout` - Generate checkout URL
- `send_product_recommendation` - Trigger workflow to send product via email/SMS/WhatsApp
- `trigger_customer_call` - Trigger workflow to call customer

**Rationale**:
- Follows existing pattern (`send_collected_data` tool)
- Tools conditionally added based on feature flags
- Each tool has clear purpose and parameters
- Workflow tools (`send_product_recommendation`, `trigger_customer_call`) enable async operations

### 5. Cart State Management

**Approach:**
- Use Shopify's built-in cart management via cookies
- AJAX API adds items directly to Shopify's cart
- No server-side cart token storage needed
- Checkout URL is simply `/checkout` - Shopify handles the rest

**Rationale**:
- Shopify AJAX API manages cart state automatically via cookies
- Simpler implementation - no Redis storage needed for cart
- Cart persists across sessions naturally via Shopify's cookie system
- Reduces server-side complexity and storage requirements

### 6. Error Handling and Rate Limiting

**Approach:**
- Implement retry logic with exponential backoff for Shopify API calls
- Log errors for monitoring
- Graceful degradation if Shopify API unavailable
- Rate limit awareness (Shopify Storefront API: 2 requests/second per IP)

**Rationale**:
- Ensures reliability in production
- Prevents cascading failures
- Maintains agent functionality even if e-commerce features fail
- Respects Shopify API limits

### 7. Secure Messaging Layer (Server → Widget)

**Approach:**
- Server sends non-voice intents to the widget over the same WebSocket.
- Intent messages are allowlisted: only `display-url` is defined; payload includes `url` and `actionLabel`.
- Message shape: `{ type: 'intent', intent: 'display-url', payload: { url, actionLabel } }`.
- Server builds intents only from trusted tool responses (e.g. add_to_cart, begin_checkout) via `getDisplayUrlIntentFromToolResponse()` in `apps/askable/src/lib/websocket/intent-messages.ts`.

**Rationale**:
- Keeps agent able to communicate actions (e.g. “display checkout URL”) without exposing arbitrary data.
- Single channel (WS) for both audio and intents; widget only acts on known intent types.

### 8. Widget URL Display

**Approach:**
- When the widget receives a `display-url` intent, it shows a liquid-glass style bar at the bottom of the widget (next to the voice UI).
- Bar shows a truncated URL and, below it, an action button with the requested label (e.g. “Open link”, “View product”, “View cart”, “Begin checkout”).
- Button opens the URL in a new tab; a “Dismiss” control clears the bar. Bar is cleared when the session ends.

**Rationale**:
- Gives users a clear, tappable action for cart/checkout/product links from the agent.
- Liquid glass styling matches the existing status area and works on light and dark backgrounds.

### 9. Security (Intent Messages and Display URLs)

**Intent messages (server → widget)** are used to show URLs (e.g. cart, checkout, product) in the widget. The following security measures apply.

**Strict intent allowlist**
- Only the `display-url` intent is defined and handled. The widget must ignore any other `type: 'intent'` or unknown `intent` values.
- Payload shape is fixed: `{ url: string, actionLabel: string }`. No extra fields or arbitrary data are accepted for rendering.
- Intents are created only on the server from trusted tool responses (e.g. `add_to_cart`, `begin_checkout`) via `getDisplayUrlIntentFromToolResponse()`. The server must never send intents derived from or echoing unvalidated client input.

**URL whitelisting and validation**
- Before sending a `display-url` intent, the server must validate the URL against an allowlist. Allowed URLs must be restricted to:
  - The agent’s configured store origin (e.g. `shopifyUrl` from `eCommerce` config), and/or
  - Any other explicitly allowlisted domains (e.g. `allowedDomains` or a dedicated list for intent URLs).
- Validation must ensure the URL’s scheme is `https` (or `http` only in development if required) and that the host (and path if needed) belongs to the allowlist. Reject or do not send the intent for any URL that fails validation (e.g. open redirects, phishing domains).
- The widget may perform a secondary check (e.g. same-origin or allowlist) before opening the URL if desired; server-side validation remains the primary control.

**Logging display-url**
- When the server sends a `display-url` intent, log it for security and support (e.g. session id, intent type, action label, and optionally domain or a non-sensitive URL fingerprint). Do not log full URLs if they can contain user- or session-specific tokens; log domain and path pattern or a hash instead where appropriate.
- This supports auditing, abuse detection, and troubleshooting while limiting exposure of sensitive data in logs.

**Rationale**:
- Strict intents and URL validation reduce risk of phishing, open redirects, and injection of malicious links via a compromised or misconfigured tool.
- Logging display-url events supports incident response and monitoring without over-logging sensitive URL content.

---

## Implementation Plan

1. **Update AgentConfig interface** - Add e-commerce configuration types
2. **Create Shopify client** - `apps/askable/src/lib/ecommerce/shopify-client.ts`
   - Use AJAX API (`/cart/add.js`) for cart operations (no auth required)
   - Use Storefront API (optional) for product search only
3. **Create workflow utilities** - `apps/askable/src/lib/workflow/e-commerce/`
4. **Add Gemini tools** - Integrate into `gemini-connection.ts` and handlers
5. **Update WS handlers** - Add tool call handlers in `website-handler.ts` and `exotel-handler.ts`
6. **Intent messaging** - Add `intent-messages.ts`; send `display-url` intents from website-handler and voice-proxy when e-commerce tools return URLs; enforce strict intent allowlist; validate intent URLs against agent allowlist (e.g. shopifyUrl / allowedDomains) before sending; log display-url sends (session, actionLabel, domain or safe fingerprint, not full URLs with tokens)
7. **Widget URL display** - Handle `intent` messages in askable-ws widget; show liquid glass URL bar and action button
8. **Documentation** - Update `askable-ws-server.md` with implementation details

**Note:** Storefront API token is now optional - only needed if product search is required. Cart operations work without any authentication.

---

## Future Enhancements

- WooCommerce API integration
- Customer information retrieval
- Order status tracking
- Abandoned cart recovery workflows
- Product recommendation engine integration
- Multi-platform support (adapter pattern)
