# Askable SEO Readiness Task Plan

This document is the implementation task plan to make Askable by Gentic AI SEO-ready and improve ranking potential for askable.gentic.in.

## Goals

- Fix crawlability and indexing reliability for all core marketing pages.
- Improve trust signals for regulated industries (BFSI, Real Estate) with explicit security and compliance messaging.
- Strengthen product branding consistency as Askable by Gentic AI, Voice AI Platform.
- Increase search visibility through structured data, search-intent page updates, and content hub strategy.
- Improve conversion and authority flow from gentic.in to askable.gentic.in.
- Improve discoverability for answer engines and LLM retrieval systems (GEO/AEO).

## Implementation Tracker

| Task | Phase | Status |
| --- | --- | --- |
| Add progress tracking table and update after each completed implementation step | Governance | Completed |
| Ensure robots.txt is accessible from app router metadata route | Phase 1 | Completed |
| Reference sitemap.xml in robots.txt metadata route | Phase 1 | Completed |
| Add SEO health check script for robots, sitemap, and key landing pages | Phase 1 | Completed |
| Add npm script hook for SEO health checks in CI/deploy pipelines | Phase 1 | Completed |
| Add GitHub Actions workflow to enforce `seo:health-check` as a CI gate | Phase 1 | Completed |
| Validate no browser-only globals in prerender-critical pages | Phase 1 | Completed |
| Create Trust Security Safety homepage component with startup-style roadmap CTA | Phase 3 | Completed |
| Add CMS-driven branding block with Askable by Gentic AI naming | Phase 3 | Completed |
| Apply Askable by Gentic AI branding to header and footer | Phase 3 | Completed |
| Expand structured data coverage for service and FAQ pages | Phase 2 | Completed |
| Enforce canonical metadata helper usage on key commercial pages (agents, pricing, integrations, contact) | Phase 2 | Completed |
| Create llms.txt with marketing and sales oriented content map | Phase 8 | Completed |
| Add blog page with server-side fetch from gentic.in askable filter | Phase 5 | Completed |
| Build multi-agent workflows landing page at /multi-agent-workflows | Phase 5 | Completed |
| Build PDF to Voice AI Agent landing page at /pdf-to-voice-ai-agent | Phase 5 | Completed |
| Build localization landing pages for Hindi, Marathi, and Tamil at /hi, /mr, /ta | Phase 5 | Completed |
| Add hreflang alternates for localized pages (/hi, /mr, /ta) with English x-default mapping | Phase 5 | Completed |
| Add visible cross-language internal links between localized pages (/hi, /mr, /ta) | Phase 5 | Completed |
| Add llms-full.txt long-form public context route with CMS-managed content | Phase 8 | Completed |
| Add /changelog route with CMS-managed release updates | Phase 8 | Completed |
| Add RSS feeds for /blog and /changelog with root feed index | Phase 8 | Completed |
| Update default v2 homepage navigation/resources to link new SEO routes (/changelog, /multi-agent-workflows, /pdf-to-voice-ai-agent) | Phase 5 | Completed |
| Add contextual in-page v2 homepage links to key SEO pages (multi-agent workflows, document champion, changelog) | Phase 5 | Completed |
| Add reusable LeadershipQuoteStrip component and integrate into all industry pages with LinkedIn profile links | Phase 4 | Completed |
| Update industry hero H1 targets for BFSI, Real Estate, E-commerce, and refocus Travel for OTAs/operators | Phase 4 | Completed |
| Add pricing bill estimator to compare monthly/annual spend with modeled annual savings | Phase 6 | Completed |
| Add AI Consultation Request form below contact voice-led options with industry and challenge dropdowns | Phase 6 | Completed |
| Add footer-level Last updated timestamp across Askable pages | Phase 8 | Completed |
| Add reusable answer-first snippet component and integrate into homepage, pricing, and industry pages | Phase 8 | Completed |
| Add reusable glossary definition component for core voice AI terms and integrate into homepage, pricing, and industry pages | Phase 8 | Completed |
| Build trust and compliance evidence page at /trust-security-safety | Phase 8 | Completed |
| Build methodology and benchmark caveats page at /methodology | Phase 8 | Completed |
| Publish crawl policy and content usage page at /crawl-policy for crawler clarity | Phase 8 | Completed |
| Create SEO and GEO operations runbook for WAF, GSC, CI gate, and monthly scorecard process | Governance | Completed |
| Publish parent-domain authority flow implementation plan for gentic.in internal linking | Phase 7 | Completed |
| Add public Askable product profile endpoint for parent-domain rendering | Phase 7 | Completed |
| Add public products list endpoint for future multi-product rendering | Phase 7 | Completed |
| Implement parent-domain links on gentic.in product, nav, and footer surfaces | Phase 7 | External dependency (gentic.in repo) |
| Capture referral/ranking uplift from parent-domain linking in monthly reports | Phase 7 | External dependency (ops/reporting) |
| Validate AI crawler allowlist in production logs and alerting | Phase 8 | External dependency (WAF/ops) |
| Complete GSC URL inspection evidence capture for key pages | Phase 1 | External dependency (GSC/manual) |
| Run recurring GEO scorecard and prompt audit process | Phase 8 | External dependency (ops/analytics) |

## Phase 0: Audit and Tracking Setup

- Create SEO baseline dashboard:
  - indexed pages, crawl errors, Core Web Vitals, top landing pages, non-brand clicks.
- Confirm ownership and setup in:
  - Google Search Console (GSC), Bing Webmaster Tools, GA4.
- Add recurring weekly SEO health check:
  - robots.txt status, sitemap freshness, server 4xx/5xx, JS rendering checks.
- Define KPI targets by quarter:
  - indexed page growth, non-brand impressions, top-10 keywords, lead conversion from organic.

## Phase 1: Crawlability and Indexing (Highest Priority)

- Validate and fix robots and indexing access:
  - ensure robots.txt is always accessible.
  - ensure sitemap.xml is accessible and referenced in robots.txt.
- Whitelist Googlebot and Bingbot in security layer and WAF rules.
- Ensure no bot-blocking side effects from strict headers/CDN/firewall rules.
- Run GSC URL inspection for:
  - homepage, pricing, contact, agents, industries, blog, document champion page.
- Add build/deploy check to fail if key pages return non-200 or noindex.
- Confirm server-side render availability for key landing pages:
  - avoid browser-only globals in prerender paths.

Deliverables:
- Crawlability report with before/after screenshots from URL Inspection.
- Automated health check script for robots/sitemap/key pages.

## Phase 2: Technical SEO Foundation

- Metadata and canonicals:
  - enforce unique title and meta description per key page.
  - ensure canonical URLs are correct on subdomain pages.
- Structured data JSON-LD rollout:
  - SoftwareApplication schema on homepage (Askable as conversational voice AI platform).
  - Service schema on industry pages (Lead Qualification Agent, Customer Support Agent).
  - FAQ schema on industry pages and pricing/contact FAQ sections.
  - Organization schema linking Askable by Gentic AI to gentic.in entity.
- Improve internal linking graph:
  - homepage -> agents, industries, pricing, contact, document champion.
  - industry pages -> pricing tool, consultation form, relevant workflow pages.
- Improve Core Web Vitals:
  - defer heavy demo scripts below fold or behind interaction.
  - optimize LCP components and image/script loading.

Deliverables:
- Structured data implementation checklist and validator outputs.
- Core Web Vitals optimization ticket list with owners.

## Phase 3: Branding and Trust Messaging Components

- CMS-driven branding block:
  - add CMS section for:
    - brandName: Askable
    - brandSubscript: by Gentic AI
    - platformTagline: Voice AI Platform
  - use in header and footer.
- Homepage trust/security/safety section:
  - create dedicated component above fold/mid-page:
    - SOC 2 readiness statement
    - GDPR controls
    - data residency roadmap
    - startup-style contact CTA: Contact us to review security roadmap
- Industry trust variants:
  - BFSI and Real Estate pages get expanded trust cards with explicit compliance claims and proof points.

Deliverables:
- New CMS config block for branding and trust content.
- Reusable Trust Security Safety component + industry-specific variants.

## Phase 4: Content and Keyword Intent Optimization

- Update industry H1 and intro copy for intent keywords:
  - BFSI: Automated Voice AI for Retail Banking
  - Real Estate: AI Lead Qualification for Indian Real Estate
  - E-commerce: AI Sizing Assistant for E-commerce
  - Travel: refocus for OTAs and tour operators, not airlines.
- Add FAQ blocks per industry for rich snippets:
  - focus on cost reduction, lead conversion, response latency, compliance.
- Add leadership credibility component:
  - direct leadership quotes + LinkedIn links.
  - reuse on About and Industry pages.

Deliverables:
- Revised SEO copy map for each industry page.
- Leadership credibility component integrated into About and Industry templates.

## Phase 5: New SEO Landing Pages and Hubs

- Build Voice AI Knowledge Center in Askable:
  - create /blog page on askable.gentic.in.
  - ingest/filter from www.gentic.in/blog?filter=askable.
- Build strategic moat page:
  - PDF to Voice AI Agent (Document Champion landing page).
  - include technical mechanism overview: chunking/embedding/governed retrieval.
- Build localization SEO landing pages:
  - Hindi voice agent page.
  - Marathi voice agent page.
  - Tamil voice agent page.
  - add hreflang strategy for localization where applicable.
- Build Multi-Agent Workflows page:
  - route: /multi-agent-workflows.
  - position RX + CS + LQ collaborative workflows.

Deliverables:
- New route set and CMS content entries for all landing pages.
- Internal linking from homepage/industries/pricing to these pages.

## Phase 6: Pricing and Contact Conversion SEO

- Pricing page improvements:
  - add interactive bill estimator (minutes -> projected cost).
  - show annual savings vs plan spend in one view.
  - clarify voice cloning scope and pricing transparency.
- Contact page improvements:
  - keep voice-led options.
  - add AI Consultation Request form below options.
  - include challenge dropdown and industry selector (BFSI, Real Estate, E-commerce, Travel, etc.).

Deliverables:
- Interactive ROI and bill estimator component.
- Enhanced contact form component with SEO-safe static content around it.

## Phase 7: Authority Flow from Parent Domain

- Create/expand Products page on gentic.in with strong links to askable.gentic.in:
  - keyword-rich anchor text, multiple contextual links.
- Add sitewide internal links from gentic.in to Askable pages:
  - homepage, product nav, footer, relevant blog posts.
- Publish co-branded references:
  - Askable by Gentic AI consistency in title tags and entity mentions.

Deliverables:
- Cross-domain internal linking plan and launch checklist.
- Monthly report of referral traffic and ranking uplift from parent-domain links.

## Phase 8: GEO and AEO for LLM and Answer Engines

This phase is focused on Generative Engine Optimization and Answer Engine Optimization so Askable content can be discovered, trusted, and cited by ChatGPT, Anthropic, Perplexity, Gemini, and similar systems.

### 8.1 Crawl and Access Policy for AI Crawlers

- Verify robots policy explicitly allows major AI/user-agent crawlers where desired:
  - GPTBot, ChatGPT-User, CCBot, ClaudeBot, PerplexityBot, Google-Extended, Bingbot.
- Confirm security and WAF layers do not block these bots unintentionally.
- Add a monitored allowlist and incident alerts for crawler blocking events.
- Publish clear crawl policy and content usage policy page to reduce ambiguity for AI indexers.

### 8.2 LLM-Friendly Discovery Files

- Add llms.txt at root with:
  - concise product summary
  - key page map (homepage, industries, pricing, trust/security, workflows, document champion)
  - canonical source links for each topic.
- Add llms-full.txt or equivalent long-form structured context file for deeper retrieval.
- Ensure sitemap.xml includes all canonical SEO pages and updates quickly after publishes.
- Add RSS/Atom feeds for blog and changelog pages to accelerate recrawl patterns.

### 8.3 Entity and Trust Signals for Citation Confidence

- Strengthen Organization and Product entity graph:
  - Askable by Gentic AI relationship
  - sameAs links (LinkedIn, GitHub, parent brand, docs).
- Add author/reviewer metadata for high-value pages:
  - leadership quote pages, compliance pages, and technical explainers.
- Add explicit content freshness signals:
  - last reviewed date, changelog linkage, version stamp.
- Add source-backed claims format:
  - where metrics are directional, mark as modeled/benchmark clearly.

### 8.4 Answer-Ready Content Architecture

- Reformat core pages with answer-first sections:
  - direct question heading
  - short answer paragraph
  - expanded explanation
  - proof or implementation detail.
- Add FAQ blocks with high-intent operational questions for each industry page.
- Add glossary and definition blocks for domain terms:
  - voice AI latency, warm transfer, data residency, lead qualification.
- Ensure each major page has a concise summary block near top for snippet extraction.

### 8.5 Retrieval-Friendly Page Structure

- Improve chunkability for LLM retrieval:
  - stable H2/H3 hierarchy
  - short semantically complete paragraphs
  - avoid critical meaning inside interactive-only UI.
- Ensure key content is server-rendered HTML and not hidden behind client-only components.
- Use canonical URLs and avoid duplicate near-identical pages across v1/v2 routes.
- Add internal links using descriptive anchor text for topic association.

### 8.6 Machine-Readable Product and Service Context

- Expand JSON-LD coverage:
  - SoftwareApplication on homepage
  - Service on industry and workflow pages
  - FAQPage where Q/A content exists
  - Organization across brand-critical pages.
- Add speakable-style summary sections where relevant for concise voice answers.
- Add pricing and offer schema where compliant with plan presentation.

### 8.7 Evidence and Proof Assets for LLM Citation

- Create dedicated trust and compliance evidence page:
  - SOC2 status, GDPR posture, data residency roadmap, security contact path.
- Create benchmark methodology page:
  - how latency/ROI numbers are calculated and caveats.
- Create multi-agent workflow architecture page with plain-language diagrams and text fallback.
- Link every claim-heavy page to a source or method page to improve citation reliability.

### 8.8 Monitoring for Answer Engine Visibility

- Track referrals and mentions from AI answer surfaces where available.
- Build monthly GEO scorecard:
  - indexed answer-ready pages
  - citation mentions
  - top prompts where Askable appears or is missing.
- Run recurring prompt audits:
  - compare Askable visibility vs competitors across BFSI, real estate, and e-commerce intents.

Deliverables:
- llms.txt and long-form LLM context file.
- AI crawler access validation report.
- Answer-ready page template and FAQ framework.
- GEO monitoring dashboard and monthly audit checklist.

## Component and CMS Task Breakdown

- CMS additions:
  - branding section (name, subscript, platform descriptor).
  - trust/security/safety section content + roadmap CTA.
  - keyword-optimized hero/intro content for each industry page.
  - knowledge center feed settings and featured topics.
  - answer-first summary fields and FAQ schema content blocks for GEO/AEO.
- New components:
  - TrustSecuritySafetySection
  - LeadershipQuoteStrip
  - BillEstimator
  - AIConsultationRequestForm
  - MultiAgentWorkflowShowcase
  - KnowledgeCenterFeed
  - AnswerSnippetBlock
  - MethodologyEvidenceCard
- Route additions:
  - /blog
  - /changelog
  - /crawl-policy
  - /multi-agent-workflows
  - /pdf-to-voice-ai-agent (or equivalent slug)
  - /hi/*, /mr/*, and /ta/* localization landing routes
  - /trust-security-safety
  - /methodology
  - /llms.txt
  - /llms-full.txt
  - /rss.xml
  - /blog/rss.xml
  - /changelog/rss.xml

## Quality Gates Before Release

- Technical SEO checks:
  - no blocked critical pages
  - valid canonicals
  - valid JSON-LD on target pages
  - passing robots/sitemap checks
  - llms.txt accessible and accurate
  - AI crawler allowlist validated in production logs
- Content checks:
  - one primary keyword intent per page
  - no duplicated title/description across core pages
  - trust claims reviewed by compliance/legal owner
  - answer-first summaries present on all pillar pages
- Performance checks:
  - acceptable LCP/INP/CLS on mobile for homepage and top landing pages

## Suggested Execution Order (Sprint Plan)

- Sprint 1:
  - Phase 1 + Phase 2 essentials (crawlability, schema, indexing).
- Sprint 2:
  - Phase 3 + Phase 4 (trust/security components, branding, keyword refresh).
- Sprint 3:
  - Phase 5 + Phase 6 (content hub, new pages, pricing/contact conversion tools).
- Sprint 4:
  - Phase 7 + tuning (authority transfer and iterative optimization).

## Notes for Implementation

- Keep all visible copy CMS-driven for reuse and rapid SEO updates.
- Ensure all new pages are App Router metadata-complete (title, description, canonical, open graph).
- Prefer server-rendered content for SEO-critical sections; avoid client-only rendering for primary copy.
