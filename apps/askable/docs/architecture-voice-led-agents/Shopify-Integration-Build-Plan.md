# Shopify Integration — Build Plan

| Field | Value |
|--------|--------|
| **Purpose** | Ordered delivery plan to bring **Shopify** onto the **`@repo/integrations`** platform (tenant connections, audited ops, WM agents) while **preserving** the existing **no-Admin-token** widget demo path (Storefront + AJAX cart) |
| **Status** | **Draft** — not started |
| **Last updated** | 2026-08-27 |
| **Audience** | Engineering leads, platform squads, product |
| **Aligns to** | [Askable-Integrations-Design-Specification.md](./design-docs/Askable-Integrations-Design-Specification.md); [Askable-Integrations-Management-Plan.md](./design-docs/Askable-Integrations-Management-Plan.md); [Askable-Platform-Phase-1-Build-Plan.md](./Askable-Platform-Phase-1-Build-Plan.md) **§H**; v0.6 PRD commerce journeys (**UJ-EC-01…06** in `rlse/v0.6.0/prd-v0.6.0.md`); existing widget design **AS-WS-2-11** (`rlse/v0.2.0/design-docs/as-ws-2-11-ecommerce-design.md`) |

## How to read this document

Shopify today is implemented as an **Askable widget / voice runtime feature**, not as an **`IntegrationConnection`** vendor. The demo works **without Shopify Admin API** credentials by design:

| Surface | Auth | Capabilities |
|---------|------|--------------|
| **Widget demo (today)** | Optional **Storefront** token (`SHOPIFY_STOREFRONT_ACCESS_TOKEN` env); **no token** for cart/checkout | Product search (Storefront GraphQL), add-to-cart URLs (AJAX / form redirect), checkout redirect |
| **Platform integration (this plan)** | **Custom app Admin API token** (Phase A) → **OAuth** (Phase C) via existing secret backends | Orders (WISMO), customers, returns, catalog sync, webhooks, audited WM tools |

Work is sequenced: **product decisions → commerce ops on `@repo/integrations` → dashboard connect UX → agent/skills → converge widget paths → OAuth/webhooks/recovery workflows**.

**Status legend:** **Not started** — no implementation. **In progress** — partial code in repo. **Complete** — meets row outcome. **Preserved** — existing behavior kept intentionally.

Phases assume **integrations platform H1–H34** from the Phase 1 build plan are **COMPLETE**.

---

## Current state (baseline)

### Widget / voice ecommerce path (no Admin token)

**Configuration** — per-agent JSON in `AskbAgent.configuration`:

```json
{
  "enableEcommerce": true,
  "eCommerce": {
    "shopifyUrl": "https://store.myshopify.com",
    "enableSearchProducts": true,
    "enableAddToCart": true,
    "enableBeginCheckout": true
  }
}
```

**Runtime flow:**

1. **Gemini tools** registered when `enableEcommerce` + `eCommerce.shopifyUrl` are set (`buildEcommerceTools` in `apps/askable/src/lib/ecommerce/gemini-tools.ts`).
2. **Tool dispatch** in `website-handler.ts`, `exotel-handler.ts`, `voice-proxy.js` → `handleEcommerceToolCall` (`apps/askable/src/lib/ecommerce/tool-handlers.ts`).
3. **`search_products`** — server calls Shopify **Storefront GraphQL** (`/api/2024-01/graphql.json`) with `X-Shopify-Storefront-Access-Token` from **`process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN`** (global env, not per-tenant).
4. **`add_to_cart`** — server **does not** call Shopify; returns `ajaxUrl`, `ajaxPayload`, `formUrl`, `checkoutUrl`, `cartUrl` for **client-side** execution (`ShopifyClient.getAddToCartData`).
5. **`begin_checkout`** — returns `{shopifyUrl}/checkout`.
6. **Widget intent layer** — `getDisplayUrlIntentFromToolResponse` sends `display-url` intents to the browser (allowlisted to `shopifyUrl` origin); user opens link → Shopify cookie cart.

**Key files:**

| Path | Role |
|------|------|
| `apps/askable/src/lib/ecommerce/shopify-client.ts` | Storefront search + AJAX URL builders |
| `apps/askable/src/lib/ecommerce/ecommerce-service.ts` | Service wrapper |
| `apps/askable/src/lib/ecommerce/tool-handlers.ts` | Gemini tool handlers |
| `apps/askable/src/lib/ecommerce/gemini-tools.ts` | Tool declarations |
| `apps/askable/src/lib/websocket/intent-messages.ts` | `display-url` intent for cart/checkout |
| `apps/askable/src/lib/workflow/e-commerce/` | Product recommendation + customer call workflows (async) |
| `apps/askable/src/lib/db/agentConfig.ts` | `ECommerceConfig` types |

**Explicit limitations of the demo path:**

- No order lookup, returns, customer history, or inventory writes.
- Storefront token is **deployment-wide**, not tenant-scoped.
- Cart state is **browser-cookie bound** on the Shopify domain — server cannot maintain cart.
- Phone/Exotel paths return URLs; no shared browser cart unless user opens a link.

### Integrations platform (no Shopify vendor yet)

`packages/integrations` Phase 1 vendors: CRM, email, calendar, telephony — **no `shopify`** in `PHASE1_VENDOR_IDS` (`adapters/router.ts`). Gentic dashboard integrations hub has CRM / marketing / ticketing / API — **no Commerce category**.

---

## Target architecture

```mermaid
flowchart TB
  subgraph widget [Widget path — preserved]
    W[Askable widget / voice WS]
    SF[Storefront GraphQL search]
    Ajax[Public AJAX cart URLs]
    W --> SF
    W --> Ajax
  end

  subgraph platform [Platform path — new]
    Dash[Gentic dashboard / Askable admin]
    Conn[IntegrationConnection vendor=shopify]
    Runner[IntegrationRunner + commerce ops]
    Adapter[adapters/shopify.ts]
    WM[integration.commerce WM agent]
    Dash --> Conn
    WM --> Runner --> Adapter
    Adapter --> Admin[Shopify Admin API]
  end

  subgraph converge [Phase B convergence]
    W -.->|connectionId when configured| Runner
    W -->|fallback| SF
  end

  subgraph webhooks [Phase C]
    WH[Shopify webhooks ingress]
    CL[IntegrationChangelogFact]
    WH --> CL
  end
```

**Design principle:** **Stable `opId`s** (vendor-agnostic) + **Shopify adapter** — same pattern as HubSpot CRM (**H14**). Do **not** put Admin API secrets in agent `configuration` JSON.

---

## Delivery sequence (summary)

1. **Product lock** — commerce category, scope matrix, verification policy for WISMO, dual-path rules (widget vs platform).
2. **Commerce ops + Shopify adapter (Admin token)** — `commerce.products.*`, `commerce.orders.read`, `commerce.customers.read`; validate-on-save ping.
3. **Dashboard + CMS** — Commerce hub, scoping bundle, vendor meta, connection/profile UI.
4. **Agent registry** — `askable.integration.commerce` + skills; tool-dispatch wiring.
5. **Widget convergence** — prefer platform catalog when `connectionId` bound; keep AJAX cart for on-site checkout.
6. **Returns + mutating ops** — `commerce.returns.create`, `commerce.checkout.prepare` (draft order / checkout link).
7. **OAuth + webhooks** — Phase 2 integrations columns; abandoned-cart and fulfillment-delay workflows.
8. **Deprecate global Storefront env** — per-connection Storefront token in secret backend (optional read path).

---

## Master work table

Rows in **recommended build order**. **Depends on** lists immediate predecessors.

| # | Work stream | Primary deliverables | Depends on | Notes |
|---|-------------|----------------------|------------|-------|
| **SH0** | **Product & scope lock** | ADR: commerce category, Admin scope matrix, WISMO verification rules, widget/platform boundary | — | Blocks implementation ambiguity |
| **SH1** | **Commerce `opId` catalog** | Zod contracts, field maps, connector pins in `packages/integrations/src/ops/commerce/` | SH0, **H6** | Extend beyond Phase 1 seven-op set |
| **SH2** | **Shopify Admin adapter** | `adapters/shopify.ts` + router registration; validate ping | SH1, **H7** | Custom app token first |
| **SH3** | **Tool registry + skills** | `skills/tool-registry.ts`, `packages/lib` skill YAMLs, `integration-tools.ts` | SH1, **H29** | Mirror CRM pattern |
| **SH4** | **CMS scoping + runbook** | `cms/integration-scoping/shopify-commerce.ts`, `docs/runbooks/shopify-commerce-reference.md` | SH0, **H30** | Least-privilege Admin scopes |
| **SH5** | **Dashboard Commerce hub** | `/integrations/commerce`, `vendor-meta`, `IntegrationsShellClient` vendor row | SH4, **H8** | Gentic dashboard + Askable admin parity |
| **SH6** | **Commerce WM agent** | `integration-commerce.agent.yaml`, WM sample workflow | SH3, **H34** | `askable.integration.commerce` |
| **SH7** | **Widget path convergence** | Dual-path in `tool-handlers` / session: connection-backed search + legacy Storefront | SH2, widget baseline | **Preserve** AJAX cart |
| **SH8** | **Returns + checkout prepare** | `commerce.returns.create`, `commerce.checkout.prepare`; tier-3 capability gates | SH2, SH6 | v0.6 UJ-EC-03 |
| **SH9** | **Webhooks ingress** | HMAC-verified routes → `IntegrationChangelogFact`; subscription management | SH2, **H9** | Phase 2 platform feature |
| **SH10** | **Recovery workflows** | Abandoned cart, post-purchase follow-up WM defs; cross-use `email.send`, `phone.call.trigger` | SH9, SH6, **H18**, **H27** | Event + scheduler triggers |
| **SH11** | **OAuth connect** | Shopify OAuth in dashboard; token refresh; `authType=oauth` | SH5, **H2** | Uses reserved Prisma columns |
| **SH12** | **Tests + exit demo** | Unit + integration tests; operator e2e: connect → WISMO conversation | SH1–SH7 | See §Testing |

---

## Commerce operation catalog (proposed)

Stable **`opId`** values — agents and WM steps call these, not vendor names.

| `opId` | Priority | Mutating | Shopify Admin API (indicative) | Widget demo today |
|--------|----------|----------|-------------------------------|-------------------|
| `commerce.products.search` | P0 | No | `products` GraphQL / REST search | Storefront GraphQL (`search_products`) |
| `commerce.products.get` | P0 | No | Product + variants + metafields | Partial (search only) |
| `commerce.inventory.check` | P1 | No | Inventory levels | — |
| `commerce.orders.read` | P0 | No | Orders + fulfillments + tracking | — |
| `commerce.customers.read` | P1 | No | Customer + order history | — |
| `commerce.returns.create` | P2 | Yes (tier 3) | Returns API where supported | — |
| `commerce.checkout.prepare` | P2 | Yes (tier 2) | Draft order or checkout URL | `begin_checkout` (redirect only) |
| `commerce.cart.add` | **Deferred** | Soft | — | AJAX URLs (keep client-side) |

**Not in scope (explicit):** autonomous payment capture, bulk price/inventory writes, multi-store aggregation in one agent.

### Canonical DTOs (sketch)

| DTO | Fields (illustrative) |
|-----|------------------------|
| `GenticProduct` | `id`, `title`, `handle`, `price`, `currency`, `available`, `variantId`, `imageUrl`, `url`, `metafields?` |
| `GenticOrder` | `id`, `name`, `email?`, `financialStatus`, `fulfillmentStatus`, `lineItems[]`, `tracking[]`, `createdAt` |
| `GenticCustomer` | `id`, `email`, `phone?`, `ordersCount`, `recentOrders[]` |
| `GenticReturnRequest` | `orderId`, `lineItemId`, `reason`, `status`, `rmaId?` |

Field maps and write allowlists live in **`IntegrationProfileOpConfig`** per connection (Design Spec **§3**).

---

## User journeys → build mapping

| Journey | ID | Phase | Primary ops / surfaces |
|---------|-----|-------|------------------------|
| Conversational discovery → cart | UJ-EC-01 | A + B | `commerce.products.search`, widget AJAX cart, optional knowledge (size charts) |
| WISMO | UJ-EC-02 | A | `commerce.orders.read` + verification policy in profile |
| Returns | UJ-EC-03 | B | `commerce.returns.create` + policy grounding from knowledge |
| Size & fit | UJ-EC-04 | B | `commerce.products.get` (metafields) + agent memory |
| Product consultation | UJ-EC-05 | A | `commerce.products.search/get` |
| Operator connect store | UJ-EC-06 | A | Dashboard commerce hub, scoping CMS, validate ping |
| Abandoned cart recovery | (v0.6 nice-to-have) | C | Webhooks + `phone.call.trigger` / `email.send` |
| Post-purchase follow-up | (workflow) | C | `orders/fulfilled` webhook + telephony |

---

## Detailed task tables

### SH0 — Product and scope lock

| # | Status | Task | Outcome |
|---|--------|------|---------|
| **SH0-1** | **Not started** | **Commerce category IA** | Dashboard nav: **Integrations → Commerce** (`gentic-dashboard.ts`); Askable admin parity |
| **SH0-2** | **Not started** | **Admin API scope matrix** | Document minimum scopes per op phase (read_products, read_orders, read_customers, write_returns optional) |
| **SH0-3** | **Not started** | **WISMO verification policy** | Profile config: `orderName + email` or `orderName + zip`; no PII in audit logs beyond policy |
| **SH0-4** | **Not started** | **Dual-path rules ADR** | Widget keeps AJAX cart; platform owns Admin reads/writes; when to require `connectionId` on voice tools |
| **SH0-5** | **Not started** | **No autonomous charge rule** | Agents may prepare cart/checkout links only; payment follows Shopify + merchant PSP |

### SH1 — Commerce operations (`packages/integrations`)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH1-1** | **Not started** | **`commerce.products.search` op** | Zod input (`query`, `limit`, `collectionId?`); `allowedVendors: ['shopify']`; default field map; `connectorVersion` pin `shopify-admin@1.0.0` | SH0 |
| **SH1-2** | **Not started** | **`commerce.products.get` op** | By `productId` or `handle`; metafield namespace for size charts (`fit.*`) | SH1-1 |
| **SH1-3** | **Not started** | **`commerce.orders.read` op** | By `orderName` / `orderId` with verification fields; fulfillment + tracking normalization | SH0-3 |
| **SH1-4** | **Not started** | **`commerce.customers.read` op** | By `email` or `customerId` with consent flags in input | SH1-3 |
| **SH1-5** | **Not started** | **`commerce.inventory.check` op** | Variant availability boolean + quantity hint | SH1-2 |
| **SH1-6** | **Not started** | **Register ops** | `registerPhase1Operations` or `registerCommerceOperations`; export op id constants | SH1-1…5 |
| **SH1-7** | **Not started** | **Pull sync (optional P1)** | `commerce.products.search` cadence → `IntegrationChangelogFact` product upserts | SH1-1, **H9** |

### SH2 — Shopify adapter

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH2-1** | **Not started** | **`createShopifyHandlers()`** | Handler map: `searchProductsRaw`, `getProductRaw`, `getOrderRaw`, `getCustomerRaw`, stubs for unused | SH1 |
| **SH2-2** | **Not started** | **Router registration** | Add `shopify` to `PHASE1_VENDOR_IDS` (or `COMMERCE_VENDOR_IDS`) + `VENDOR_HANDLER_FACTORIES` | SH2-1 |
| **SH2-3** | **Not started** | **Secret shape** | JSON `{ shopDomain, adminAccessToken }` or `{ shopDomain, storefrontAccessToken }` for read-only search path | **H2** |
| **SH2-4** | **Not started** | **Validate-on-save ping** | GraphQL `shop { name }` or REST `GET /admin/api/2024-01/shop.json` | SH2-1, **H8** |
| **SH2-5** | **Not started** | **Outbound client usage** | All HTTP via `IntegrationOutboundClient`; Shopify rate-limit headers (`X-Shopify-Shop-Api-Call-Limit`) | **H4** |
| **SH2-6** | **Not started** | **Unit tests** | Mocked Admin responses in `adapters/shopify.test.ts`; catalog test row | **H31** pattern |

### SH3 — Tools, skills, registry

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH3-1** | **Not started** | **`skills/tool-registry.ts`** | Map `commerce.products.search` → op + `mapArgs` + capability tier | SH1 |
| **SH3-2** | **Not started** | **Skill YAMLs** | `tool.commerce.products.search`, `tool.commerce.orders.read`, … in `packages/lib/src/gentic/registry/skills/defs/` | SH3-1 |
| **SH3-3** | **Not started** | **`integration-tools.ts`** | Gemini declarations for commerce tools; hydrate merge with agent skills | SH3-2, **H29** |
| **SH3-4** | **Not started** | **Tool dispatcher** | `IntegrationToolDispatcher` resolves `connectionId` for commerce ops | **H28** |

### SH4 — CMS scoping and runbooks

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH4-1** | **Not started** | **Scoping bundle** | `apps/askable/cms/integration-scoping/shopify-commerce.ts` — custom app steps, required ops, anti-patterns | SH0-2 |
| **SH4-2** | **Not started** | **Index export** | Register in `cms/integration-scoping/index.ts` | SH4-1 |
| **SH4-3** | **Not started** | **Runbook** | `packages/integrations/docs/runbooks/shopify-commerce-reference.md` — secret JSON, profile examples, curl tool-dispatch | SH2 |
| **SH4-4** | **Not started** | **Operator e2e section** | Extend `phase1-operator-e2e.md` with commerce WISMO path | SH4-3 |

### SH5 — Dashboard and admin UI

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH5-1** | **Not started** | **Commerce category page** | `apps/dashboard/src/app/(operator)/integrations/commerce/page.tsx` | SH0-1 |
| **SH5-2** | **Not started** | **Vendor meta** | `vendor-meta.ts`: `shopify` label, auth type, supported ops | SH1 |
| **SH5-3** | **Not started** | **Askable admin API** | Reuse `/api/askable/admin/integrations/*` — no fork; vendor allowlist includes `shopify` | **H8** |
| **SH5-4** | **Not started** | **Profile templates** | Default op configs: WISMO field map, product search filters, write allowlist empty for read-only demo | SH1 |
| **SH5-5** | **Not started** | **Agent binding UX (defer P2)** | Surface `connectionId` on agent edit for commerce-capable agents | SH6 |

### SH6 — Commerce integration agent (WM)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH6-1** | **Not started** | **Agent YAML** | `integration-commerce.agent.yaml` — `agentId`: `askable.integration.commerce` | SH3 |
| **SH6-2** | **Not started** | **Skill binding** | Read-heavy default: search + orders.read; mutating skills gated tier 3 | SH3-2 |
| **SH6-3** | **Not started** | **WM sample** | `workflow-manager/content/workflows/integration-commerce-wismo.md` | SH6-1 |
| **SH6-4** | **Not started** | **Packaged agent id** | Add to `PACKAGED_AGENT_IDS` / `integration-agent-ids.ts` | SH6-1 |

### SH7 — Widget path convergence (preserve demo)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH7-1** | **Preserved** | **AJAX cart unchanged** | `add_to_cart` / `begin_checkout` continue returning public URLs | — |
| **SH7-2** | **Not started** | **Session `connectionId`** | Optional `eCommerce.connectionId` on agent config → platform catalog search | SH2, SH5 |
| **SH7-3** | **Not started** | **Dual-path search** | If `connectionId`: dispatch `commerce.products.search`; else Storefront env token; else fail with helpful error | SH7-2 |
| **SH7-4** | **Not started** | **Per-tenant Storefront token** | Store `storefrontAccessToken` in connection secret (optional); deprecate global env | SH2-3, SH11 |
| **SH7-5** | **Not started** | **Intent layer unchanged** | `display-url` allowlist still uses `shopifyUrl` origin | — |

### SH8 — Returns and checkout prepare (Phase B)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH8-1** | **Not started** | **`commerce.returns.create` op** | Idempotent return initiation; policy check hook (knowledge ref in step config) | SH2 |
| **SH8-2** | **Not started** | **`commerce.checkout.prepare` op** | Draft order or checkout link for phone/SMS flows (no capture) | SH2 |
| **SH8-3** | **Not started** | **Capability tiers** | Returns = tier 3; checkout prepare = tier 2; profile write allowlists | SH3-1 |
| **SH8-4** | **Not started** | **Escalation handoff** | WM step: summarize case → CRM update (`crm.contacts.update`) when automation fails | **H14**, SH6 |

### SH9 — Webhooks (Phase C)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH9-1** | **Not started** | **Ingress route** | `POST /api/internal/integrations/webhooks/shopify` — HMAC verify, tenant resolve | SH2 |
| **SH9-2** | **Not started** | **Subscription management** | On connect: register `orders/updated`, `fulfillments/create`, `checkouts/create` (profile-selected) | SH11 |
| **SH9-3** | **Not started** | **Changelog mapping** | `source: WEBHOOK` facts: `commerce.order.updated`, `commerce.checkout.abandoned` | **H9** |
| **SH9-4** | **Not started** | **WM event triggers** | Wire changelog → WM start (extends **W22** event catalog) | **W22**, SH9-3 |

### SH10 — Recovery and orchestration workflows (Phase C)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH10-1** | **Not started** | **Abandoned cart workflow** | WM: checkout webhook → optional `email.send` / `phone.call.trigger` | SH9, **H18**, **H27** |
| **SH10-2** | **Not started** | **Post-purchase follow-up** | WM: fulfillment webhook → delayed schedule → outbound call | SH9, **P1X-1** |
| **SH10-3** | **Not started** | **Extend ecommerce workflows** | Wire `send-product-recommendation` to platform `email.send` when connection exists | existing `workflow/e-commerce/` |

### SH11 — OAuth (Phase C)

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH11-1** | **Not started** | **Shopify OAuth app** | Public/custom app credentials in platform config (not tenant) | SH0 |
| **SH11-2** | **Not started** | **Connect flow UI** | Dashboard: Install app → callback → store refresh token in secret backend | **H2**, SH5 |
| **SH11-3** | **Not started** | **Token refresh** | Background refresh before expiry; audit failures | SH11-2 |
| **SH11-4** | **Not started** | **Migrate API key connections** | Operator path to re-auth existing custom-app rows | SH11-2 |

### SH12 — Testing and exit criteria

| # | Status | Task | Outcome | Depends on |
|---|--------|------|---------|------------|
| **SH12-1** | **Not started** | **Unit tests** | Ops + adapter + tool-registry + scoping bundle tests in `@repo/integrations` | SH1–SH3 |
| **SH12-2** | **Not started** | **Integration tests** | Opt-in `INTEGRATIONS_PHASE1_INTEGRATION=1`: connection fixture + tool-dispatch WISMO | **H13** pattern |
| **SH12-3** | **Not started** | **Widget regression** | Existing intent-messages + ecommerce tool handler unit tests stay green | SH7 |
| **SH12-4** | **Not started** | **Playground e2e** | Connect sandbox store → voice/text: "Where is order #1001?" with audit row | SH5, SH6 |
| **SH12-5** | **Not started** | **Demo store checklist** | Document sandbox Shopify store setup for sales demos | SH4-3 |

---

## Sprint-style phases (suggested)

| Phase | Focus | Tasks | Exit criteria |
|-------|-------|-------|---------------|
| **A — Platform MVP** | Admin token + WISMO + catalog on integrations | SH0, SH1 (P0 ops), SH2, SH3, SH4, SH5, SH6, SH12-1 | Operator connects store; WM agent answers order status with audit; widget demo still works unchanged |
| **B — Convergence + returns** | Dual-path search, returns, checkout prepare | SH7, SH8, SH12-3 | Widget agent uses connection catalog when configured; return initiation behind tier 3 |
| **C — OAuth, webhooks, recovery** | Self-service connect, event-driven workflows | SH9, SH10, SH11, SH12-2…5 | OAuth connect; abandoned-cart workflow fires from webhook; operator e2e doc complete |

---

## Cross-stream dependency diagram

```mermaid
flowchart TB
  SH0[SH0 Product lock]
  SH1[SH1 Commerce ops]
  SH2[SH2 Shopify adapter]
  SH3[SH3 Skills registry]
  SH4[SH4 CMS + runbooks]
  SH5[SH5 Dashboard UI]
  SH6[SH6 WM commerce agent]
  SH7[SH7 Widget convergence]
  SH8[SH8 Returns / checkout]
  SH9[SH9 Webhooks]
  SH10[SH10 Recovery workflows]
  SH11[SH11 OAuth]

  H[Integrations platform H1-H34]
  Widget[Widget demo AS-WS-2-11]

  H --> SH1
  SH0 --> SH1
  SH1 --> SH2
  SH1 --> SH3
  SH0 --> SH4
  SH2 --> SH4
  SH4 --> SH5
  SH3 --> SH6
  SH2 --> SH7
  Widget --> SH7
  SH2 --> SH8
  SH6 --> SH8
  SH2 --> SH9
  SH9 --> SH10
  SH5 --> SH11
  SH2 --> SH11
```

---

## Shopify Admin scope matrix (draft)

Map scopes to **ops** only — CMS scoping bundle must list the minimum set.

| Scope | Required for | Phase |
|-------|--------------|-------|
| `read_products` | `commerce.products.*`, inventory check | A |
| `read_orders` | `commerce.orders.read` | A |
| `read_customers` | `commerce.customers.read` | A |
| `read_inventory` | `commerce.inventory.check` | A |
| `write_draft_orders` | `commerce.checkout.prepare` | B |
| `write_returns` / `read_returns` | `commerce.returns.create` | B |
| `read_checkouts` | Abandoned cart webhook enrichment | C |

**Storefront API token** (optional per connection): product search on widget path without Admin scopes for catalog read.

---

## Agent and skill registry (target)

| Agent | `agentId` | Tools (`opId`) | Notes |
|-------|-----------|----------------|-------|
| **Commerce Agent** | `askable.integration.commerce` | `commerce.products.search`, `commerce.products.get`, `commerce.orders.read`, `commerce.customers.read` | Read-default; mutating skills optional per WM step |
| **Commerce Returns** (optional sub-agent) | `askable.integration.commerce.returns` | `commerce.returns.create` | Tier 3; separate skill pack for governance |

**Widget voice agent** (existing): continues to use `search_products`, `add_to_cart`, `begin_checkout` Gemini names — internally may delegate search to platform op when `connectionId` present (**SH7**).

---

## Workflows (WM definitions to ship)

| Workflow key | Trigger | Steps (illustrative) | Integrations used |
|--------------|---------|----------------------|-------------------|
| `integration-commerce-wismo` | Manual / voice | Verify customer → `commerce.orders.read` → summarize status | Commerce agent |
| `integration-commerce-return` | Manual / voice | Policy check (knowledge) → `commerce.returns.create` → email confirm | Commerce + email |
| `ecommerce-abandoned-cart-recovery` | Webhook `checkouts/create` | Wait N hours → `phone.call.trigger` or `email.send` | Commerce webhook + telephony/email |
| `ecommerce-post-purchase-followup` | Webhook `orders/fulfilled` | Schedule + `phone.call.trigger` | Scheduler + telephony |
| `ecommerce_product_recommendation` | Voice tool (exists) | Upgrade to platform `email.send` | Existing + email |

Sample workflow Markdown lives under `apps/workflow-manager/content/workflows/` (pattern: `integration-crm-email-notify.md`).

---

## Testing plan

### Minimum validation path (no production Shopify required for CI)

| Layer | Command / gate | What it proves |
|-------|----------------|----------------|
| **Unit** | `cd packages/integrations && npm test` | Ops schemas, adapter mapping, tool-registry, mocked Admin HTTP |
| **Widget unit** | `apps/askable` intent-messages + ecommerce tool handler tests | AJAX URL path preserved |
| **Integration (opt-in)** | `INTEGRATIONS_PHASE1_INTEGRATION=1` + `DATABASE_URL` | Connection CRUD, tool-dispatch with fake secret ref |
| **Sandbox store (manual)** | Developer Shopify partner store + custom app | Validate ping, live WISMO, widget cart on same domain |

### Recommended sandbox setup

1. Create Shopify **development store** in Partner Dashboard.
2. Create **custom app** with scopes from scope matrix (Phase A minimum).
3. Copy **Admin API access token** → dashboard Integrations → Commerce → Shopify → Validate & Save.
4. Optional: create **Storefront API** token for widget search dual-path test.
5. Place test order; run playground: "Where is order #{name}?"

---

## Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Cart cookie / cross-origin | Keep cart client-side; never move AJAX cart to server Admin API |
| Rate limits (Admin API) | `IntegrationOutboundClient` 429 handling; per-tenant RPM (**H4**) |
| PII in WISMO | Verification policy in profile; redact audit payloads |
| Global Storefront env | Phase B per-connection token; document migration |
| Scope creep (full OMS) | Phase gates; mutating ops behind tiers and allowlists |
| Phone channel cart | URL handoff only; set agent expectations in CMS prompts |

---

## Open decisions

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| OD-1 | Extend `PHASE1_VENDOR_IDS` vs new `COMMERCE_VENDOR_IDS` | Single list vs category split | Add `shopify` to router; add `commerce` op namespace (may extend beyond Phase 1 seven-op naming) |
| OD-2 | Store `shopDomain` in profile vs secret JSON | Profile filter vs secret | **Secret JSON** `{ shopDomain, adminAccessToken }` — domain is credential-adjacent |
| OD-3 | Knowledge sync for products | Pull sync vs ingest pipeline | Phase A: on-demand search only; Phase B: optional pull sync → changelog for KG |
| OD-4 | BigCommerce / WooCommerce later | Adapter per vendor vs Shopify-only | Design ops vendor-agnostic from day one (**SH1**) |

---

## Related documents

| Document | Role |
|----------|------|
| [Askable-Integrations-Design-Specification.md](./design-docs/Askable-Integrations-Design-Specification.md) | Normative platform contract |
| [Askable-Integrations-Management-Plan.md](./design-docs/Askable-Integrations-Management-Plan.md) | Phasing, admin UX policy |
| [as-ws-2-11-ecommerce-design.md](../../../../rlse/v0.2.0/design-docs/as-ws-2-11-ecommerce-design.md) | Widget demo design (Storefront + AJAX) |
| [prd-v0.6.0.md](../../../../rlse/v0.6.0/prd-v0.6.0.md) | Commerce product requirements (WISMO, returns, fit) |
| [Gentic-Dashboard-Build-Plan.md](../../../dashboard/docs/Gentic-Dashboard-Build-Plan.md) | Integrations hub wiring pattern |
| `packages/integrations/docs/runbooks/phase1-operator-e2e.md` | Operator e2e template |

---

## Exit criteria (program)

### Phase A — Platform MVP

- [ ] `shopify` vendor connectable in Gentic dashboard / Askable admin with validate-on-save.
- [ ] `commerce.orders.read` returns fulfillment + tracking for sandbox order via tool-dispatch / WM agent.
- [ ] `commerce.products.search` returns grounded SKUs via platform path.
- [ ] `IntegrationAuditEvent` row per commerce tool call.
- [ ] Widget demo (`add_to_cart`, `begin_checkout`) unchanged and regression-tested.
- [ ] Runbook + CMS scoping bundle published.

### Phase B — Convergence + returns

- [ ] Agent may set `eCommerce.connectionId` to use platform catalog search.
- [ ] `commerce.returns.create` behind tier 3 with idempotency.
- [ ] `commerce.checkout.prepare` produces checkout link without payment capture.

### Phase C — OAuth + webhooks + recovery

- [ ] OAuth connect flow replaces manual Admin token for new tenants.
- [ ] Webhook ingress writes `IntegrationChangelogFact` with HMAC verification.
- [ ] At least one recovery workflow (abandoned cart or post-purchase) demonstrated end-to-end.

---

## Document history

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 0.1 | 2026-08-27 | — | Initial draft: current widget baseline, platform target, phased tasks SH0–SH12, ops catalog, workflows, testing |
