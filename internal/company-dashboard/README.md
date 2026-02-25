### Askable Internal Company Dashboard

Internal dashboard for Askable sales/marketing and other teams to run **outreach, lead generation, and email workflows** using the existing askable app and shared infra.

This document tracks what has been implemented and what is still pending.

---

## Overview

- **App entry page**: `apps/askable/src/app/internal/company-dashboard/page.tsx`  
  Simple internal page (no auth, no app bar) with a header + form that calls the leads-generation workflow and shows the raw JSON result.
- **Workflows backend**: `apps/askable/src/lib/workflows/internal/company-workflows/`  
  Contains modular workflow functions for:
  - `leads-generation` (business leads)
  - `generate-people` (contact/person leads per business)
  - `email-lead` (email selected contacts with Askable demos via MailerLite)
- **API routes**:
  - `apps/askable/src/app/api/internal/company-dashboard/leads-generation/route.ts`
  - `apps/askable/src/app/api/internal/company-dashboard/email-leads/route.ts`
- **Database (Prisma via @repo/database)**:
  - `AskCdBusinessLead` ⇒ `ask-cd-business-leads`
  - `AskCdPersonLead` ⇒ `ask-cd-person-leads`
  - `AskCdEmailEvent` ⇒ `ask-cd-email-events`
- **MailerLite integration**:
  - Core client and helpers in `apps/askable/src/lib/integrations/mailerlite.ts`
  - Webhook handler: `apps/askable/src/app/api/internal/mailerlite/webhook/route.ts`

---

## Tasks

### 1. Pages & Routing

- [x] **Create `/internal/company-dashboard` page in askable app**
  - Location: `apps/askable/src/app/internal/company-dashboard/page.tsx`
  - Current behavior: simple Client Component with a **criteria textarea + button** that posts to `/api/internal/company-dashboard/leads-generation` and shows the raw JSON result.
- [ ] **Add a richer dashboard homepage that lists and starts workflows**
  - Original goal: show all workflows (e.g. `leads-generation`, `email-lead`) with copy coming from CMS and allow starting them.
  - Status: earlier version existed; current simplified UI focuses on the leads-generation form only. Re-introduce a minimal list of workflows when needed.
- [x] **Create layout wrapper for internal dashboard**
  - Location: `apps/askable/src/app/internal/company-dashboard/layout.tsx`
  - Behavior: **no auth, no app bar**; just a centered `Box` with reasonable max width.
- [x] **Create `/internal/company-dashboard/workflows` page (list workflows)**
  - Location: `apps/askable/src/app/internal/company-dashboard/workflows/page.tsx`
  - Uses CMS (`apps/askable/src/cms/company-dashboard.js`) to list all configured workflows and link to their runner pages.
- [x] **Create `/internal/company-dashboard/workflows/[workflow]` page (workflow runner)**
  - Location: `apps/askable/src/app/internal/company-dashboard/workflows/[workflow]/page.tsx`
  - For `leads-generation`:
    - Step 1: form for criteria → calls leads-generation API.
    - Step 2: displays suggested businesses in a table with selection + “save & generate people” action.
    - Step 3: displays people leads table with selection + “start email workflow” button.
  - For `email-lead`: explains that it is triggered from the leads-generation UI.

### 2. Workflows (`/lib/workflows/internal/company-workflows/`)

- [x] **Implement `leads-generation` workflow**
  - File: `leads-generation.ts`
  - `runLeadsGenerationWorkflow({ tenantId, userId, criteria })`:
    - Uses Gemini to search for businesses matching the criteria.
    - Instructs model to return **strict JSON** with key business fields.
    - Stores results in the generic `Workflow` system and returns `{ workflowId, businesses }`.
- [x] **Parse model result into structured JSON**
  - `leads-generation.ts` parses JSON (including code-fenced output) into `GeneratedBusinessLead[]`.
- [x] **Persist selected businesses into `ask-cd-business-leads`**
  - `saveBusinessLeads({ tenantId, userId, criteria, businesses })` creates `AskCdBusinessLead` rows with:
    - Name, website, industry, geo, revenue/employee ranges, and `rawData`.
- [x] **Generate people/contacts for selected businesses**
  - `generatePeopleForBusinessLeads({ tenantId, userId, businessLeadIds })`:
    - Calls Gemini with a list of saved businesses.
    - Requests JSON contacts (Head of Growth/Marketing/Sales/CX, etc.).
    - Maps them back to `AskCdBusinessLead` by name and writes `AskCdPersonLead` rows.
- [x] **Email workflow (`email-lead`)**
  - File: `email-lead.ts`
  - `runEmailLeadWorkflow({ tenantId, userId, personLeadIds })`:
    - For each selected `AskCdPersonLead`:
      1. Builds `LeadData` (email, name, website, business name).
      2. Calls existing `createDemoForLead` helper (re-uses `/api/create-customer-demo` endpoint to generate a demo & URL).
      3. Calls existing `draftSalesEmail` to create a personalized HTML email that:
         - Introduces Askable as **voice-led agentic automation**.
         - Embeds the demo URL and a “schedule demo” link.
      4. Sends email via MailerLite integration (see below).
      5. Updates `AskCdPersonLead.status` to `email-sent`.

### 3. Database (Prisma via `@repo/database`)

- [x] **Use `@repo/database` and `ask-cd-` prefix**
  - All new tables live in `packages/database/prisma/schema.prisma` and use `ask-cd-` via `@@map`.
- [x] **Create business leads table**
  - `AskCdBusinessLead` ⇒ `ask-cd-business-leads`:
    - `tenantId`, `userId` (multi-tenant, user-aware).
    - `criteria` (original natural language query).
    - Business fields: `name`, `website`, `industry`, `subIndustry`, `country`, `region`, `city`, `revenueMin`, `revenueMax`, `employeeCount`.
    - `rawData` (Json) for full model output, `status`, `source`.
- [x] **Create people/contacts leads table**
  - `AskCdPersonLead` ⇒ `ask-cd-person-leads`:
    - `tenantId`, `userId`, `businessLeadId`.
    - Contact profile: `fullName`, `roleTitle`, `seniority`, `department`, `email`, `phoneNumber`, `linkedinUrl`, `twitterHandle`, `relevanceReason`, `rawData`.
    - `status` (e.g. `new`, `email-sent`, `opened`, `clicked`, etc.).
    - `lastProvider`, `lastProviderId` for outbound provider metadata.
- [x] **Create email events table**
  - `AskCdEmailEvent` ⇒ `ask-cd-email-events`:
    - Normalizes provider events (`sent`, `opened`, `clicked`, `unsubscribed`, `bounced`, etc.).
    - Links back to `AskCdPersonLead` with `personLeadId`.

### 4. APIs for Workflows

- [x] **Leads-generation API**
  - Endpoint: `POST /api/internal/company-dashboard/leads-generation`
  - Actions:
    - `action: 'generate-businesses'` ⇒ `runLeadsGenerationWorkflow`
    - `action: 'save-business-leads'` ⇒ `saveBusinessLeads`
    - `action: 'generate-people'` ⇒ `generatePeopleForBusinessLeads`
  - `tenantId` + `userId` resolved from body / headers / env for internal usage.
- [x] **Email-leads API**
  - Endpoint: `POST /api/internal/company-dashboard/email-leads`
  - Body: `{ personLeadIds, tenantId?, userId? }`
  - Calls `runEmailLeadWorkflow` and returns `{ workflowId, processedLeadIds }`.

### 5. MailerLite Integration

> The goal is to keep this **configurable and easy to update**. High-level behavior is documented at the top of `mailerlite.ts` so you can adjust MailerLite setup without touching other code.

- [x] **Core MailerLite client & helpers**
  - File: `apps/askable/src/lib/integrations/mailerlite.ts`
  - Env config:
    - `MAILERLITE_API_KEY`
    - `MAILERLITE_BASE_URL` (defaults to `https://connect.mailerlite.com/api`)
    - `MAILERLITE_DEMO_GROUP_ID` (group that triggers your 3-day/5-day automation)
    - `MAILERLITE_SINGLE_SEND_PATH` (optional, if you have a single-send / transactional endpoint)
    - `MAILERLITE_WEBHOOK_SECRET` (HMAC signing secret for webhooks)
- [x] **Send email**
  - `sendEmailViaMailerLite({ tenantId, userId, personLeadId, email, subject, htmlBody, textBody?, metadata? })`:
    - Calls `ensureDemoSubscriber` to upsert subscriber and attach them to the demo group.
    - Optionally calls `MAILERLITE_SINGLE_SEND_PATH` to send an initial email (if configured).
    - Creates a local `AskCdEmailEvent` with `eventType: 'sent'`.
- [x] **Set up automation (3-day and 5-day follow-ups)**
  - **Done via MailerLite UI**, documented in comments at the top of `mailerlite.ts`:
    - Create an automation triggered when a subscriber joins `MAILERLITE_DEMO_GROUP_ID`.
    - Inside the automation:
      - **Day 0**: (optional) send email or rely on Askable’s initial email.
      - **Day 3**: send follow-up 1 (reminder + value props about voice-led sales/support + demo link).
      - **Day 5**: send follow-up 2:
        - If recipient clicked the Askable demo link: invite them to **schedule a demo via Calendly**.
        - If not: send a compelling reminder focusing on outcomes (conversion lift, lower support costs, 24/7 multilingual coverage, etc.).
    - The exact copy, links (Askable demo URL, Calendly URL), and branching logic live inside MailerLite and can be edited there by non-engineers.
- [x] **Webhook to update leads database**
  - Endpoint: `POST /api/internal/mailerlite/webhook`
  - Flow:
    - Verifies `X-MailerLite-Signature` using `MAILERLITE_WEBHOOK_SECRET` (can be relaxed for local testing).
    - Parses payload and calls `recordMailerLiteWebhookEvent(payload)`:
      - Expects `fields.askable_lead_id` and `fields.tenant_id` on the subscriber to map back to `AskCdPersonLead`.
      - Writes `AskCdEmailEvent` rows.
      - Updates `AskCdPersonLead.status` for engagement events (opened, clicked, unsubscribed, bounced).

### 6. Business Context & CMS

- [x] **Document business context and product details**
  - `apps/askable/src/cms/company-dashboard.js`:
    - Describes Askable as **voice-led agentic automation** for sales, marketing, and support.
    - Explains what the internal dashboard is for.
    - Configures workflow metadata (ids, titles, descriptions, categories, example criteria) used by the UI.
- [ ] **Refine UX copy for outreach emails and follow-ups**
  - Current prompts and MailerLite docs capture the basics.
  - Sales/marketing can iterate on:
    - Value props for voice-led sales and support (conversion, CSAT, cost).
    - Experiment-specific messaging per vertical (e-commerce, BFSI, travel, real estate).

---

## Next Steps / Open Items

- [ ] Add light auth / access control so only internal users can access `/internal/company-dashboard`.
- [ ] Expose a simple “Leads & Campaigns” listing UI reading from `AskCdBusinessLead`, `AskCdPersonLead`, and `AskCdEmailEvent`.
- [ ] Add more internal workflows (e.g. follow-up campaigns, re-engagement, NPS surveys) under `lib/workflows/internal/company-workflows/`.

