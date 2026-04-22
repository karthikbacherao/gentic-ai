# Askable Homepage Wireframe v2 (ASCII)

## A/B Testing Config
Use a config key to select homepage variant:

```ts
export type HomepageVariant = "A" | "B";
export const HOMEPAGE_VARIANT: HomepageVariant = "A"; // "A" = current wireframe below, "B" = variant section at end
```

- Option A: keep the current wireframe exactly as-is (all sections below).
- Option B: apply only the variant overrides listed in `## Option B Overrides`.

## Purpose
This wireframe defines a conversion-first homepage for Askable in 2026.
It reframes the page as a "Conversion Architecture": each section removes decision friction for SME stakeholders by proving ROI, reliability, and fast time-to-value.

---

## 1) Global Header / Navigation

```text
+--------------------------------------------------------------------------------------------------+
| ASKABLE LOGO                                                                 [Founder Demo] [Try Live Demo] |
|--------------------------------------------------------------------------------------------------|
| Product | Solutions | Pricing | Integrations | Resources | Docs | Company                       |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Keep header intentionally minimal to reduce exits and cognitive load.
- CTA priority: `Start free trial` primary, `Talk to specialist` secondary.
- Avoid full navigation in campaign/landing contexts to keep users in the conversion flow.

---

## 2) Hero (Above the Fold)

```text
+--------------------------------------------------------------------------------------------------+
| LAUNCH Voice-Led AI AGENTS FOR YOUR WEBSITE AND PHONE LINES IN MINUTES                                    |
|--------------------------------------------------------------------------------------------------|
| Askable helps teams deploy website and telephony agents that answer instantly, qualify leads,   |
| book appointments, and hand off to humans with full context.                                    |
|                                                                                                  |
| [Try Agent Demo]   [Book Founder Demo]   [Get instant callback]                                   |
|                                                                                                  |
| Trusted by support, sales, and operations teams in fast-growing businesses.                     |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Position Askable as an outcome-driven agent platform, not just chat.
- Emphasize dual-channel capability: website + telephony.
- Lead with business outcomes, not AI feature language.


---

## 3) Progressive Disclosure: "How It Works in 30 Seconds"

```text
+------------------------------------------------------+  +------------------------------------------------------+
| TALK TO A WEBSITE AGENT                              |  | TALK TO A PHONE AGENT                                |
|------------------------------------------------------|  |------------------------------------------------------|
| Test a live embedded website agent.                  |  | Call now or get an instant callback.                 |
|                                                      |  |                                                      |
| Agent Type: [Sales v]                                |  | Agent Type: [Inbound Receptionist v]                 |
|             [Support v]                              |  |             [Sales Qualifier v]                      |
|             [Onboarding v]                           |  |             [Support Triage v]                       |
|             [Booking v]                              |  |             [Reminder Agent v]                       |
|                                                      |  |                                                      |
| Optional Context URL: [__________________________]   |  | Phone Number: [______________________________]       |
|                                                      |  | Mode: ( ) Call now    ( ) Callback me in 30 sec     |
|                                                      |  |                                                      |
| [Start Web Chat Demo]                                |  | [Connect Me Now]                                     |
+------------------------------------------------------+  +------------------------------------------------------+
```

### Messaging
- Introduce complexity gradually: goal -> channel -> demo.
- Keep interaction low-friction for first-time visitors.
- Highlight instant callback to demonstrate telephony readiness.

---

## 4) Agent Templates (Choose Your Agent Type - Industry + Usecase fit)

```text
+--------------------------------------------------------------------------------------------------+
| BUILT FOR HOW SMEs ACTUALLY OPERATE                                                               |
|--------------------------------------------------------------------------------------------------|
| [Sales Agent]            [Support Agent]          [Onboarding Agent]                            |
| Qualify leads, answer    Resolve common issues,   Guide new users to activation and value.      |
| product questions, and   create tickets, and                                                   |
| book demos.              escalate with context.                                                 |
|                                                                                                  |
| [Appointment Agent]      [Collections/Reminder]   [Custom Workflow Agent]                        |
| Handle scheduling,       Send smart reminders     Tailored scripts, routing, and integrations.  |
| reminders, reschedules.  and renewal nudges.                                                    |
|                                                                                                  |
|                               [Explore All Agent Templates]                                      |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Communicate prebuilt templates with clear business outcomes
- Help each stakeholder quickly answer: "Will this work for my business?"
- Prioritize relevance and outcomes over taxonomy of features.

---

## 5) Value Architecture (ROI, Barrier, Reliability)

```text
+--------------------------------------------------------------------------------------------------+
| WHY TEAMS CHOOSE ASKABLE                                                                         |
|--------------------------------------------------------------------------------------------------|
| [Launch fast]          [Omnichannel]          [Human handoff]                                   |
| Go live quickly with   Website + telephony    Escalate to live teams with full context.         |
| guided setup.          on one platform.                                                      |
|                                                                                                  |
| [Configurable behavior][Analytics built-in]    [Enterprise-ready]                               |
| Prompts, guardrails,   Track conversions,      Multi-tenant controls, roles, and auditability.  |
| and role-based logic.  resolution, quality.                                                     |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Mirror the real buying criteria of SME executives.
- Keep proof and credibility higher than technical jargon.

---

## 6) Interactive Demo Split (Voice First)

```text
+--------------------------------------------------------------------------------------------------+
| HOW ASKABLE WORKS                                                                                |
|--------------------------------------------------------------------------------------------------|
| 1) Configure       --->      2) Connect       --->      3) Optimize                             |
| Define goals, tone,         Add website widget,         Monitor transcripts, conversion,         |
| and workflows.              phone lines, CRM/helpdesk.  and improve continuously.               |
|                                                                                                  |
|                               [See 5-minute setup walkthrough]                                   |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Make onboarding appear simple, guided, and measurable.

---

## 7) Feature Split: Website vs Telephony

```text
+------------------------------------------------------+  +------------------------------------------------------+
| WEBSITE AGENTS                                       |  | TELEPHONY AGENTS                                     |
|------------------------------------------------------|  |------------------------------------------------------|
| - Embedded chat experiences                          |  | - Inbound call answering                              |
| - Guided qualification flows                         |  | - Instant outbound callback                           |
| - Lead capture + CRM sync                            |  | - Smart routing + disposition tagging                 |
| - Context handoff to humans                          |  | - Call summaries and transcripts                      |
|                                                      |  |                                                      |
| [View Website Agent Features]                        |  | [View Telephony Agent Features]                       |
+------------------------------------------------------+  +------------------------------------------------------+
```

### Messaging
- Show both channels as first-class, equally mature product areas.
- Pre-answer objections that commonly delay SME buying decisions.

---

## 8) Social Proof + Case Study

```text
+--------------------------------------------------------------------------------------------------+
| [LOGO] [LOGO] [LOGO] [LOGO] [LOGO]                                                               |
|--------------------------------------------------------------------------------------------------|
| "Askable reduced missed calls by 62% and doubled qualified inbound demos in 6 weeks."           |
|                                                                                                  |
|                                           [Read customer stories]                                |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- Every testimonial should include measurable outcomes and time window.
- Prefer "before vs after" metrics over generic praise.

---

## 9) Pricing Preview

```text
+---------------------------+  +---------------------------+  +---------------------------+
| STARTER                   |  | GROWTH                    |  | ENTERPRISE                |
|---------------------------|  |---------------------------|  |---------------------------|
| For small teams           |  | For scaling operations    |  | For large organizations   |
| - Agent seats             |  | - Higher volume limits    |  | - Custom security/compliance |
| - Conversations/month     |  | - Voice minute bundles    |  | - Dedicated support       |
| - Basic integrations      |  | - Advanced integrations   |  | - SLA + governance        |
|                           |  |                           |  |                           |
| [See pricing]             |  | [See pricing]             |  | [Talk to sales]           |
+---------------------------+  +---------------------------+  +---------------------------+
```

### Messaging
- Keep detailed pricing for a dedicated page; this is a conversion teaser.

---

## 10) FAQ (Risk Removal)

```text
+--------------------------------------------------------------------------------------------------+
| FAQ                                                                                              |
|--------------------------------------------------------------------------------------------------|
| Q: How quickly can I launch?                                                                     |
| Q: Can I use my existing phone number?                                                           |
| Q: How does instant callback work?                                                               |
| Q: Can agents transfer to humans?                                                                |
| Q: Which integrations are supported?                                                             |
| Q: How is my data secured?                                                                       |
+--------------------------------------------------------------------------------------------------+
```

---

## 11) Final CTA Band

```text
+--------------------------------------------------------------------------------------------------+
| READY TO LAUNCH YOUR FIRST ASKABLE AGENT TODAY?                                                  |
|--------------------------------------------------------------------------------------------------|
| [Try Agent Demo]       [Book Founder Demo]           [Get instant callback]                      |
+--------------------------------------------------------------------------------------------------+
```

### Messaging
- End with three intent-based options: Try Agent Demo, Book Founder Demo, Get instant callback.

---

## 12) Footer

```text
+--------------------------------------------------------------------------------------------------+
| Product | Solutions | Pricing | Docs | API | Security | Status                                  |
| Company | Careers | Partners | Contact                                                        |
| Privacy | Terms | DPA | Cookie Policy                                                          |
| Social: LinkedIn | X | YouTube                                                                 |
+--------------------------------------------------------------------------------------------------+
```

---

## Tone and Content Guidelines
- Positioning: Voice-led, autonomous AI agents that improve SME revenue and efficiency.
- Tone: Clear, confident, empirically grounded, and operations-friendly.
- Emphasis: ROI metrics, implementation speed, reliability, and low onboarding overhead.
- Content rule: Replace technical feature labels with business outcome statements wherever possible.
- Information architecture: Apply progressive disclosure (What/Why -> How -> Fit -> Trust -> Act).
- Avoid: Navigation clutter, jargon-heavy copy, and unquantified claims.

---

## Option B Overrides

Apply these overrides only when `HOMEPAGE_VARIANT = "B"`.

### 2) Hero (Option B)

- Headline:
  - `LAUNCH Voice-Led AI AGENTS FOR YOUR WEBSITE AND PHONE LINES IN MINUTES`
  - becomes
  - `GROW REVENUE AND CUT RESPONSE COSTS WITH VOICE-LED AI AGENTS`

```text
+--------------------------------------------------------------------------------------------------+
| GROW REVENUE AND CUT RESPONSE COSTS WITH VOICE-LED AI AGENTS                                    |
|--------------------------------------------------------------------------------------------------|
| Askable helps SME teams handle inquiries in human-like voice and chat, qualify leads,           |
| and route high-intent buyers to humans with full context in seconds.                            |
|                                                                                                  |
| Outcome proof: Up to 60% fewer repetitive support tickets | Up to 25% higher lead conversion    |
|                                                                                                  |
| [Start free trial]   [Get instant callback demo]   [See 5-minute ROI walkthrough]               |
|                                                                                                  |
| Trusted by growth-focused support, sales, and operations teams.                                 |
+--------------------------------------------------------------------------------------------------+
```

### 3) Immediate Engagement (Option B)

```text
+--------------------------------------------------------------------------------------------------+
| SEE ASKABLE IN ACTION (NO SETUP REQUIRED)                                                        |
|--------------------------------------------------------------------------------------------------|
| Step 1: Pick your goal        Step 2: Choose channel       Step 3: Experience a live response   |
| [Qualify leads v]             [Voice + Web v]              [Run demo now]                        |
|                                                                                                  |
| [Play interactive demo]                         [Request guided walkthrough]                      |
+--------------------------------------------------------------------------------------------------+
```

### 4) Agent Templates (Option B)

- Section label:
  - `Choose Your Agent`
  - becomes
  - `BUILT FOR HOW SMEs ACTUALLY OPERATE`

```text
+--------------------------------------------------------------------------------------------------+
| [Healthcare] [Real Estate] [Education] [Home Services] [Ecommerce] [Financial Services]         |
|                                                                                                  |
| Example outcomes by segment:                                                                     |
| - Recover missed calls with instant callback workflows                                           |
| - Improve appointment show rates with voice reminders                                            |
| - Convert more website visitors with qualification agents                                        |
|                                                                                                  |
| [View industry playbooks]                                                                        |
+--------------------------------------------------------------------------------------------------+
```

### 4) Agent Templates Messaging (Option B)

- Help each stakeholder quickly answer: "Will this work for my business?"
- Prioritize relevance and outcomes over taxonomy of features.

### 5) Value Props / Value Architecture (Option B)

- Section label:
  - `Value Props (Why Askable)`
  - becomes
  - `5) Value Architecture (ROI, Barrier, Reliability)`

- Subheading:
  - `WHY TEAMS CHOOSE ASKABLE`
  - becomes
  - `WHY SME LEADERS CHOOSE ASKABLE`

```text
+--------------------------------------------------------------------------------------------------+
| [Immediate ROI]            [Low Barrier to Entry]          [Technical Reliability]               |
| Measure impact in weeks     Launch without large teams       Human-like latency, resilient       |
| with conversion and cost    or long training programs.       routing, and auditable workflows.  |
| metrics.                                                                                         |
|                                                                                                  |
| [Outcome dashboard preview]                                                                      |
+--------------------------------------------------------------------------------------------------+
```

### 9) Pricing Preview (Option B)

```text
+--------------------------------------------------------------------------------------------------+
| CHOOSE YOUR NEXT STEP                                                                            |
|--------------------------------------------------------------------------------------------------|
| [Try Agent Demo]   [Get instant callback demo]   [Book 20-min Founder call]                  |
|                                                                                                  |
| Microcopy: No long setup. Launch quickly. Keep your existing workflows.                         |
+--------------------------------------------------------------------------------------------------+
```
