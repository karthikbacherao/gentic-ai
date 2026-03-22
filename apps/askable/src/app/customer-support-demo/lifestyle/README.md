# Lifestyle × Askable — Retail Voice AI Demo

This folder implements a **customer-facing demo** for **Lifestyle** (India fashion retail / Landmark ecosystem). It illustrates how **Askable** can address three common retail support and growth pain points using **voice** and **telephony**, with a flat, e‑commerce–style UI.

---

## Problem statement

Lifestyle operates fast-fashion brands and omnichannel journeys (web + stores + loyalty). Three recurring challenges:

### 1. Fit and size uncertainty

Shoppers are unsure how Ginger / Code / Melange SKUs fit (e.g. shoulders, drape). That drives **bracketing** (buying two sizes, returning one), raising logistics cost and returns volume.

### 2. WISMO efficiency (“Where is my order?”) and refunds

Customers chasing **delayed shipments** or **refunds** often hit overloaded agents and generic “wait 24–48 hours” responses. That increases handle time, repeat contacts, and poor app-store sentiment.

### 3. Rewards program outreach and store visits

Programs like **Landmark Rewards** need to **save expiring points**, promote **End of Season Sale** and **Click & Collect**, and convert interest into **store visits** or **personal shopper** bookings—hard to do at scale with manual calling alone.

---

## Solution (Askable)

**Askable** is positioned as the conversational layer that:

| Scenario | Askable capability (demo framing) |
|----------|-----------------------------------|
| **Size & fit** | Product / SKU knowledge (sizing charts, attributes) via voice on the product journey; guidance that can **reduce size-driven returns** (illustrative range in copy: ~10–15%). |
| **WISMO & refunds** | **NLU + sentiment** on frustrated callers, grounded answers from **order / logistics / refund** context; routine ticket **deflection** (illustrative: ~60–70% in narrative). |
| **Rewards outreach** | **Outbound voice** campaigns for loyalty members—expiring points, sale messaging, **voice-based data capture** (e.g. visit or stylist booking). |

Each scenario maps to a **dedicated Askable agent** (`siteId`) so messaging and tools can differ per use case.

---

## The demo (what’s on the page)

**Route:** `/customer-support-demo/lifestyle`

### Tab 1 — Size & Fit Guidance

- Minimal **product detail page** (hero image, price, sizes, CTAs) to resemble a fashion PDP.
- **Askable WS widget** loads with agent: `lifestyle-sizing-agent`.
- **CMS:** `apps/askable/src/cms/customer-support-demo/lifestyle.js` → `scenarios['size-fit']`.

### Tab 2 — WISMO & Support Dashboard

- Minimal **account / orders** view: profile, recent orders, current order line items, shipment steps, support tickets.
- **Askable WS widget** loads with agent: `lifestyle-customer-support`.
- **CMS:** `scenarios['wismo-refunds']`.

### Tab 3 — Rewards Outreach

- **No** floating WS widget (outbound is triggered server-side).
- Form to enter **one phone number**, then:
  1. `POST /api/exotel/add-phone-number` — maps number → `lifestyle-rewards-outreach`
  2. `POST /api/exotel/create-call` — initiates the Exotel outbound call  
- Requires **Exotel env** configuration in the app (see API route docs / server logs if calls fail).
- **CMS:** `scenarios['rewards-outreach']`.

### Deep links (optional)

| Query | Resolves to tab |
|-------|-----------------|
| `?tab=size` | Size & Fit |
| `?tab=wismo` | WISMO & Support |
| `?tab=rewards` | Rewards Outreach |

Example: `/customer-support-demo/lifestyle?tab=wismo`

---

## Technical layout

| Piece | Location |
|-------|----------|
| App route (server shell) | `page.tsx` |
| Client: tabs, URL sync, **widget lifecycle** | `LifestyleCustomerSupportDemoPageClient.tsx` |
| Copy + data + agent IDs | `apps/askable/src/cms/customer-support-demo/lifestyle.js` |
| Dashboard UI (MUI) | `packages/ui/.../LifestyleCustomerSupportDemoDashboard.tsx` |

### Askable widget lifecycle (important)

The client loads `/versions/dev/askable-ws.js` **once**, then on tab changes:

1. Destroys the previous widget (`askableWSWidget.destroy()`).
2. Removes orphan `#askable-ws-widget-host` nodes.
3. Remounts via `window.initAskableWSWidget({ siteId, apiBaseUrl, ... })` for the active tab’s agent.

This avoids **multiple floating buttons** when switching between Size & Fit and WISMO.

### CMS convention

All **visible** labels, scenario titles, problem/value copy, and mock data should live in **`lifestyle.js`** so non-engineering teams can tune the demo without editing React.

---

## Branding note

Demo content references **Lifestyle**, **Landmark Rewards**, and example SKUs/brands (e.g. Ginger) as **illustrative** retail scenarios. Product images may point at public Lifestyle CDN URLs; replace in CMS if needed.

---

## Related docs

- Askable WS server / protocol: `apps/askable/askable-ws-server.md`
- Exotel flows (e.g. add phone, create call): `apps/askable/src/app/api/exotel/*`
