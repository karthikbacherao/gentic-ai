# Feature Notification: AS-WS-2-11 - Basic E-commerce Integration

**Feature ID:** AS-WS-2-11  
**Version:** v0.2.0  
**Status:** ✅ Completed  
**Date:** 2026-02-18

---

## Subject

[Feature complete] AS-WS-2-11 – Basic E-commerce Integration – v0.2.0

---

## Feature Summary

We've implemented basic e-commerce integration for Askable voice and website agents. Agents can now help users discover products, add items to cart, and proceed to checkout when the store is configured. A secure intent layer allows the widget to show cart and checkout links with clear actions, and URL validation plus logging keep the feature safe and auditable.

---

## What Was Implemented

**E-commerce capabilities**
- Product search (optional, when Storefront token is configured)
- Add to cart and begin checkout via Shopify AJAX and redirect flows
- Per-tool flags: enableSearchProducts, enableAddToCart, enableBeginCheckout
- Workflows for product recommendations (email/SMS/WhatsApp) and customer calls (stubbed for integration)

**Secure intent messaging (server → widget)**
- Display-url intent with fixed payload (url, actionLabel)
- URL whitelisting: only URLs whose origin matches the agent’s store (e.g. shopifyUrl) are sent
- Secure logging: session, intent type, action label, and domain (no full URLs with tokens)

**Widget URL display**
- Liquid-glass URL bar and action button (Open link, View cart, Begin checkout, etc.)
- Shown next to the voice widget; dismiss and session-end clearing

---

## Deliverables

- Agent config: enableEcommerce, eCommerce (shopifyUrl, enableSearchProducts, enableAddToCart, enableBeginCheckout)
- Shopify client and e-commerce service (AJAX cart, optional Storefront search)
- Gemini tools and tool handlers (website-handler, voice-proxy)
- Intent layer: intent-messages (build/validate/log), URL validation, safe domain logging
- Widget: display-url handling, URL bar and action button
- E-commerce workflows: send-product-recommendation, trigger-customer-call (stubbed)
- Design doc and security section: `rlse/v0.2.0/design-docs/as-ws-2-11-ecommerce-design.md`
- Unit tests: intent-messages (URL validation, getDisplayUrlIntentFromToolResponse)

---

## Where the Code Lives

- Design: `rlse/v0.2.0/design-docs/as-ws-2-11-ecommerce-design.md`
- E-commerce lib: `apps/askable/src/lib/ecommerce/` (shopify-client, ecommerce-service, gemini-tools, tool-handlers)
- Intent layer: `apps/askable/src/lib/websocket/intent-messages.ts`
- Workflows: `apps/askable/src/lib/workflow/e-commerce/`
- Handlers: `apps/askable/src/lib/websocket/protocols/website-handler.ts`, `apps/askable/src/lib/websocket/voice-proxy.js`
- Widget: `apps/askable/src/widget/askable-ws.tsx` (intent handling, URL bar)
- Config: `apps/askable/src/lib/db/agentConfig.ts`, `apps/askable/src/lib/websocket/protocols/types.ts`
- Tests: `apps/askable/src/__tests__/unit/websocket/intent-messages.test.ts`

---

## Release/Version

This feature is part of **v0.2.0**, scheduled for March 15, 2026. See `rlse/v0.2.0/rlse-doc.md`.

---

## Follow-ups

- Configure agent `eCommerce.shopifyUrl` and flags per tenant
- Optional: set `SHOPIFY_STOREFRONT_ACCESS_TOKEN` for product search
- Integrate email/SMS/WhatsApp and telephony for recommendation and call workflows
- Deploy and test with a live Shopify store

---

## Customer-Facing Summary

**What this means for customers**

Askable agents can now support basic shopping flows on your store: product discovery, add to cart, and checkout. When enabled, the voice widget can show a clear link and action (e.g. “Begin checkout”) so users can complete purchases without leaving the conversation. Links are restricted to your store for security.

**Key points**
- Enable per agent via configuration (store URL and which actions are allowed)
- Cart and checkout links appear in the widget with a single tap
- Store links are validated; only your store’s domain is shown
- Optional product search when you provide a Storefront API token

---

## Trigger (curl)

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "AS-WS-2-11 Basic E-commerce Integration",
    "version": "v0.2.0",
    "featureSummary": "Basic e-commerce integration for Askable agents: product search, add to cart, begin checkout, secure display-url intents with URL whitelisting and logging.",
    "deliverables": ["Agent config and Shopify client", "Gemini e-commerce tools and handlers", "Intent layer with URL validation and safe logging", "Widget URL bar and action button", "E-commerce workflows (stubbed)", "Design doc and unit tests"],
    "codePaths": ["apps/askable/src/lib/ecommerce", "apps/askable/src/lib/websocket/intent-messages.ts", "apps/askable/src/lib/workflow/e-commerce", "apps/askable/src/widget/askable-ws.tsx"],
    "followUps": ["Configure shopifyUrl and flags per agent", "Optional Storefront token for search", "Integrate notification and telephony for workflows"]
  }'
```

---

**Prepared by:** Development Team  
**For:** DEV EMAIL Group
