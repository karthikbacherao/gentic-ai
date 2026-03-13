# [Feature complete] AS-WS-2-10 – Customer Service Agents with Data & Display Intents (v0.2.0)

## Summary

We’ve completed **AS-WS-2-10 – Customer Service Agents with Data Collection & Knowledgeable Answering** for the v0.2.0 Askable release. This v1 implementation focuses on a **customer-service agent pattern** that can (a) pull customer‑specific context from configured data sources and (b) drive a live dashboard experience via safe display/navigation intents, demonstrated end‑to‑end for **HappyInvestor.in** (a small/medium wealth management firm scenario).

## Deliverables

- **WebSocket server / tools**
  - Added a unified **`get_customer_context`** Gemini tool (LLM-facing), with a server-side handler in `voice-proxy` that can route to either a Knowledge Source or a user‑data API.  
  - Implemented v1 handler for the **HappyInvestor.in** demo by reading customer context from CMS for two demo users (**Karthik** and **Aneesh**) – including portfolio summary, performance, risk metrics, recent transactions, and support tickets.  
  - Added a **`navigate_dashboard_tab`** tool that emits a typed **`navigate-tab` intent** to the client; the voice session stays active while the UI changes.

- **Widget & display intents**
  - Extended the Askable WS widget (`askable-ws.js`) to understand **`navigate-tab` intents** and convert them into a **display URL button** (using the existing `display-url` pattern) that opens the dashboard on the correct tab (e.g. `?tab=portfolio`, `?tab=transactions`).  
  - Ensured multiple navigation intents in the same session update the URL/action label each time (not just the first).

- **Demo dashboard & UI**
  - Added a **`/customer-service-demo`** page for Askable that hosts both:
    - A HappyInvestor‑branded **customer-service dashboard** (tabs for Overview, Portfolio, Performance, Risk, Transactions, Tickets), and  
    - The **Askable WS voice widget** with site id `happy-investor-cs`.  
  - Implemented a reusable **`CustomerServiceDemoDashboard`** component in `@repo/ui` that:
    - Reads all copy, tab labels, and demo customer data from CMS (`customer-service-demo` config).  
    - Supports selecting between demo customers **Karthik** and **Aneesh**.  
    - Reacts to URL `?tab=...` so navigation intents can open the correct tab.

- **Tests**
  - Server-side unit tests for `voice-proxy`:
    - Tool declaration for `get_customer_context` and `navigate_dashboard_tab` when `siteId === 'happy-investor-cs'`.  
    - Handling of `navigate_dashboard_tab` → `navigate-tab` intent to client.  
    - Handling of `get_customer_context` → CMS‑backed summaries and raw data for Karthik.  
  - Widget unit tests for `AskableWSWidgetComponent` covering:
    - Conversion of `navigate-tab` intents into `onDisplayUrl` payloads with the expected URL/query params.  
  - Dashboard unit tests for `CustomerServiceDemoDashboard` verifying:
    - Default and URL‑driven initial tabs (Overview, Transactions, Tickets) and updates when `initialTabId` changes.

## Where the code lives

- **WS tools & handlers:** `apps/askable/src/lib/websocket/voice-proxy.js`  
- **Intent types/helpers:** `apps/askable/src/lib/websocket/intent-messages.ts`  
- **Widget (askable-ws) handling of display/navigation intents:** `apps/askable/src/widget/askable-ws.tsx`  
- **Demo dashboard UI:** `packages/ui/src/components/dashboard/customer-service/CustomerServiceDemoDashboard.tsx`  
- **Askable page for the demo:** `apps/askable/src/app/customer-service-demo/page.tsx`  
- **CMS for HappyInvestor demo data (Karthik & Aneesh):** `apps/askable/src/cms/customer-service-demo.js`  
- **Tests:**  
  - `apps/askable/src/__tests__/unit/lib/websocket/voice-proxy.test.ts`  
  - `apps/askable/src/__tests__/unit/widget/AskableWSWidgetComponent.test.tsx`  
  - `apps/askable/src/__tests__/unit/dashboard/CustomerServiceDemoDashboard.test.tsx`

## Customer/stakeholder–facing summary (forwardable)

We’ve added a **customer-service agent pattern** for Askable that can **understand individual customers, answer questions using their actual data, and bring the right dashboard view into focus while it speaks**.

For the HappyInvestor.in wealth‑management demo, the agent can:

- Pull up a client’s portfolio, performance, risk, transactions, and support tickets and use that context to answer questions like “What is my current allocation?”, “How risky is my portfolio?”, or “What’s the status of my last ticket?”.  
- Surface a **“jump to view”** button in the voice widget that opens the dashboard on the most relevant tab (e.g. Portfolio, Transactions, Tickets) so the customer or RM sees the same information the agent is describing.  
- Work for multiple demo customers (Karthik and Aneesh) whose data is pre‑configured in the CMS, making it easy to tailor the experience without code changes.

This v1 implementation is scoped to the HappyInvestor.in demo, but the underlying tools and patterns (customer context tool + navigation/display intents) are designed so we can plug in real knowledge sources, user‑data APIs, and dashboards for other tenants with minimal changes going forward.

