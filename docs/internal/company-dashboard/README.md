### Askable Internal Company Dashboard

Internal dashboard for Askable sales/marketing and other teams to run **outreach, lead generation, and email workflows** using the existing askable app and shared infra.

This document tracks what has been implemented and what is still pending.

---

## Overview

- **App entry page**: `apps/askable/src/app/internal/company-dashboard/page.tsx`  
Simple internal page (no auth, no app bar) with a header + workflow cards sourced from CMS.
- **Workflows backend**: `apps/askable/src/lib/workflows/internal/company-workflows/`  
Contains modular workflow functions for:
  - `leads-generation` (business + initial people leads into internal DB only)
  - `lead-enrichment` (free-form enrichment into internal DB only)
  - `email-lead` (demo creation + email drafting, syncs drafts to Lemlist only)
- **API routes**:
  - `apps/askable/src/app/api/internal/company-dashboard/leads-generation/route.ts`
  - `apps/askable/src/app/api/internal/company-dashboard/lead-enrichment/route.ts`
  - `apps/askable/src/app/api/internal/company-dashboard/email-leads/route.ts`
  - `apps/askable/src/app/api/internal/company-dashboard/debug/prompt/route.ts`
- **Database (Prisma via @repo/database)**:
  - `AskCdBusinessLead` ⇒ `ask-cd-business-leads`
  - `AskCdPersonLead` ⇒ `ask-cd-person-leads` (now includes `leadScore` for engagement)
  - `AskCdEmailEvent` ⇒ `ask-cd-email-events`
- **Integrations**:
  - MailerLite (for legacy/demo flows) in `apps/askable/src/lib/integrations/mailerlite.ts`
  - HubSpot (optional CRM sync) in `apps/askable/src/lib/integrations/hubspot.ts`
  - **Lemlist** (primary outbound + engagement) in `apps/askable/src/lib/integrations/lemlist.ts`
    - Webhook handler: `apps/askable/src/app/api/internal/lemlist/webhook/route.ts`

---

## Tasks

### 1. Pages & Routing

- **Create `/internal/company-dashboard` page in askable app**
  - Location: `apps/askable/src/app/internal/company-dashboard/page.tsx`
  - Current behavior: simple Client Component with a **criteria textarea + button** that posts to `/api/internal/company-dashboard/leads-generation` and shows the raw JSON result.
- **Add a richer dashboard homepage that lists and starts workflows**
  - Original goal: show all workflows (e.g. `leads-generation`, `email-lead`) with copy coming from CMS and allow starting them.
  - Status: earlier version existed; current simplified UI focuses on the leads-generation form only. Re-introduce a minimal list of workflows when needed.
- **Create layout wrapper for internal dashboard**
  - Location: `apps/askable/src/app/internal/company-dashboard/layout.tsx`
  - Behavior: **no auth, no app bar**; just a centered `Box` with reasonable max width.
- **Create `/internal/company-dashboard/workflows` page (list workflows)**
  - Location: `apps/askable/src/app/internal/company-dashboard/workflows/page.tsx`
  - Uses CMS (`apps/askable/src/cms/company-dashboard.js`) to list all configured workflows and link to their runner pages.
- **Create `/internal/company-dashboard/workflows/[workflow]` page (workflow runner)**
  - Location: `apps/askable/src/app/internal/company-dashboard/workflows/[workflow]/page.tsx`
  - For `leads-generation`:
    - Step 1: form for criteria → calls leads-generation API.
    - Step 2: displays suggested businesses in a table with selection + “save & generate people” action.
    - Step 3: displays people leads table with selection + “start email workflow” button.
  - For `email-lead`: explains that it is triggered from the leads-generation UI.

### 2. Workflows (`/lib/workflows/internal/company-workflows/`)

- **Implement `leads-generation` workflow**
  - File: `leads-generation.ts`
  - `runLeadsGenerationWorkflow({ tenantId, userId, criteria })`:
    - Uses Gemini (via `WORKFLOW_AI_CONFIG.leadsGeneration`) to search for businesses matching the criteria.
    - Instructs model to return **strict JSON** with key business fields.
    - Stores results in the generic `Workflow` system and returns `{ workflowId, businesses }`.
- **Parse model result into structured JSON**
  - `leads-generation.ts` parses JSON (including code-fenced output) into `GeneratedBusinessLead[]`.
- **Persist selected businesses into `ask-cd-business-leads`**
  - `saveBusinessLeads({ tenantId, userId, criteria, businesses })` creates `AskCdBusinessLead` rows with:
    - Name, website, industry, geo, revenue/employee ranges, and `rawData`.
- **Generate people/contacts for selected businesses**
  - `generatePeopleForBusinessLeads({ tenantId, userId, businessLeadIds })`:
    - Calls Gemini with a list of saved businesses.
    - Requests JSON contacts (Head of Growth/Marketing/Sales/CX, etc.).
    - Maps them back to `AskCdBusinessLead` by name and writes `AskCdPersonLead` rows.
    - **No longer pushes directly into HubSpot or Lemlist**; keeps data internal.
- **Lead enrichment workflow (`lead-enrichment`)**
  - File: `lead-enrichment.ts`
  - `runLeadEnrichmentWorkflow({ tenantId, userId, freeForm })`:
    - Uses Gemini (via `WORKFLOW_AI_CONFIG.leadEnrichment`) to parse free-form text (email, notes, website, etc.).
    - Upserts/creates `AskCdBusinessLead` and `AskCdPersonLead` records with enriched data.
    - **No longer upserts into HubSpot**—enrichment stays in internal DB.
- **Email workflow (`email-lead`)**
  - File: `email-lead.ts`
  - `runEmailLeadWorkflow({ tenantId, userId, personLeadIds })`:
    - For each selected `AskCdPersonLead`:
      1. Builds `LeadData` (email, name, website, business name).
      2. Calls `createDemoForLead` (re-uses `/api/create-customer-demo`; always produces a production URL via `LEAD_WORKFLOW_BASE_URL` or `https://askable.gentic.in`).
      3. Calls `draftSalesEmail` **three times** to produce **plain-text** drafts:
        - Initial email, follow-up, and final follow-up.
        - Each email contains exactly one plain-text demo URL (no HTML formatting).
      4. Ensures a Lemlist lead exists **just-in-time**:
        - If `lastProvider === 'lemlist'` and `lastProviderId` is set, reuse it.
        - Otherwise, calls `createLemlistLeadInCampaign` with:
          - Campaign ID from `LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID`
          - Email, first/last name, company name, company domain, role, LinkedIn, phone, and an `icebreaker` (relevance reason).
        - Updates `AskCdPersonLead.lastProvider` / `lastProviderId` with the Lemlist lead id.
      5. Calls `addLemlistLeadVariables(leadId, {...})` to sync the three drafts as custom variables:
        - `initialEmailSubject`, `initialEmailBody`
        - `followupEmailSubject`, `followupEmailBody`
        - `finalEmailSubject`, `finalEmailBody`
      6. Updates `AskCdPersonLead.status` to `email-sent` (actual sending is handled by Lemlist sequences).

### 3. Database (Prisma via `@repo/database`)

- **Use `@repo/database` and `ask-cd-` prefix**
  - All new tables live in `packages/database/prisma/schema.prisma` and use `ask-cd-` via `@@map`.
- **Create business leads table**
  - `AskCdBusinessLead` ⇒ `ask-cd-business-leads`:
    - `tenantId`, `userId` (multi-tenant, user-aware).
    - `criteria` (original natural language query).
    - Business fields: `name`, `website`, `industry`, `subIndustry`, `country`, `region`, `city`, `revenueMin`, `revenueMax`, `employeeCount`.
    - `rawData` (Json) for full model output, `status`, `source`.
- **Create people/contacts leads table**
  - `AskCdPersonLead` ⇒ `ask-cd-person-leads`:
    - `tenantId`, `userId`, `businessLeadId`.
    - Contact profile: `fullName`, `roleTitle`, `seniority`, `department`, `email`, `phoneNumber`, `linkedinUrl`, `twitterHandle`, `relevanceReason`, `rawData`.
    - `status` (e.g. `new`, `email-sent`, `opened`, `clicked`, `interested`, `not-interested`, etc.).
    - `lastProvider`, `lastProviderId` for outbound provider metadata (e.g. Lemlist lead id).
    - `leadScore` (Int): aggregate engagement score computed from Lemlist events.
- **Create email events table**
  - `AskCdEmailEvent` ⇒ `ask-cd-email-events`:
    - Normalizes provider events (`sent`, `opened`, `clicked`, `unsubscribed`, `bounced`, etc.).
    - Links back to `AskCdPersonLead` with `personLeadId`.

### 4. APIs for Workflows

- **Leads-generation API**
  - Endpoint: `POST /api/internal/company-dashboard/leads-generation`
  - Actions:
    - `action: 'generate-businesses'` ⇒ `runLeadsGenerationWorkflow`
    - `action: 'save-business-leads'` ⇒ `saveBusinessLeads`
    - `action: 'generate-people'` ⇒ `generatePeopleForBusinessLeads`
  - `tenantId` + `userId` resolved from body / headers / env for internal usage.
- **Email-leads API**
  - Endpoint: `POST /api/internal/company-dashboard/email-leads`
  - Body: `{ personLeadIds, tenantId?, userId? }`
  - Calls `runEmailLeadWorkflow` and returns `{ workflowId, processedLeadIds }`.

### 5. Lemlist Integration (Primary)

- **Core Lemlist client & helpers**
  - File: `apps/askable/src/lib/integrations/lemlist.ts`
  - Env config:
    - `LEMLIST_API_KEY` (or `LEMLIST_AUTH_HEADER` for precomputed Basic auth)
    - `LEMLIST_BASE_URL` (defaults to `https://api.lemlist.com/api`)
    - `LEMLIST_ASKABLE_DEMO_CAMPAIGN_ID` (campaign where leads are added for demo outreach)
- **Create/update Lemlist leads**
  - `createLemlistLeadInCampaign({ campaignId, email, firstName, lastName, companyName, jobTitle, linkedinUrl, phone, companyDomain, icebreaker })`:
    - Calls `POST /campaigns/{campaignId}/leads` with dedupe and enrichment flags from `LEMLIST_LEAD_CREATION_CONFIG`.
    - Returns Lemlist lead payload and logs creation.
  - Outbound lead sync now happens **only** in `email-lead`, right before drafting/syncing emails.
- **Custom variables on leads**
  - `addLemlistLeadVariables(leadId, variables)`:
    - Calls `POST /leads/{leadId}/variables` with variables encoded as query parameters.
    - Used to store:
      - `initialEmailSubject`, `initialEmailBody`
      - `followupEmailSubject`, `followupEmailBody`
      - `finalEmailSubject`, `finalEmailBody`
- **Webhook to update internal engagement + lead score**
  - Endpoint: `POST /api/internal/lemlist/webhook`
  - Handler: `recordLemlistWebhookEvent(payload)`:
    - Resolves lead by email to `AskCdPersonLead`.
    - Normalizes a wide range of Lemlist `type` values into internal `eventType` and `status`, e.g.:
      - `emailsSent` → `sent`, status `email-sent`
      - `emailsOpened` → `opened`, status `opened`
      - `emailsClicked` → `clicked`, status `clicked`
      - `emailsReplied` → `replied`, status `replied`
      - `emailsBounced` → `bounced`, status `bounced`
      - `emailsUnsubscribed` / `emailsNotInterested` → `unsubscribed` / `not-interested`
      - `contacted`, `hooked`, `attracted`, `warmed`, `interested`, `notInterested`
      - `paused`, `resumed`, `campaignComplete`
    - Writes an `AskCdEmailEvent` for each incoming event.
    - Updates `AskCdPersonLead.status` based on engagement stage.
    - **Computes and updates `AskCdPersonLead.leadScore`** using `LEMLIST_LEAD_SCORE_WEIGHTS`:
      - Email:
        - sent: `0`
        - opened: `+2`
        - clicked: `+2`
        - replied: `+3`
        - bounced: `-2`
        - unsubscribed / notInterested: `-100`
        - failed: `-2`
      - LinkedIn:
        - sent: `0`
        - invite accepted: `+4`
        - conversation / visit / open: `+2`
        - replied: `+3`
      - WhatsApp:
        - opened: `+2`
        - replied: `+3`
        - failed: `-100`
      - API:
        - unsubscribed / notInterested: `-100`
    - Score is maintained as an **incremental integer** (`leadScore += delta`) on each webhook.

### 6. MailerLite & HubSpot (Optional / Legacy)

- MailerLite integration (`mailerlite.ts`) and webhook (`/api/internal/mailerlite/webhook`) remain available but are **no longer used by the core internal workflows**; Lemlist is the primary outbound provider.
- HubSpot integration (`hubspot.ts`) is available for optional CRM sync:
  - `upsertHubspotContact` can be called from future workflows if we decide to sync enrichment data or email drafts into CRM.

### 7. Business Context & CMS

- **Document business context and product details**
  - `apps/askable/src/cms/company-dashboard.js`:
    - Describes Askable as **voice-led agentic automation** for sales, marketing, and support.
    - Explains what the internal dashboard is for.
    - Configures workflow metadata (ids, titles, descriptions, categories, example criteria) used by the UI.
- **Refine UX copy for outreach emails and follow-ups**
  - Current prompts and MailerLite docs capture the basics.
  - Sales/marketing can iterate on:
    - Value props for voice-led sales and support (conversion, CSAT, cost).
    - Experiment-specific messaging per vertical (e-commerce, BFSI, travel, real estate).

---

## Next Steps / Open Items

- Add light auth / access control so only internal users can access `/internal/company-dashboard`.
- Expose a simple “Leads & Campaigns” / “Lead Scoring” UI reading from:
  - `AskCdBusinessLead`
  - `AskCdPersonLead` (including `status` and `leadScore`)
  - `AskCdEmailEvent`
- Add more internal workflows (e.g. lead scoring views, re-engagement, NPS surveys) under `lib/workflows/internal/company-workflows/`.

