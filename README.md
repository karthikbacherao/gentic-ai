<p align="center">
  <img src="docs/assets/gentic-logo.png" alt="@gentic — agentic AI wordmark" width="360" />
</p>

<h1 align="center">Gentic AI</h1>

<p align="center">
  <strong>Agentic platform for sales, support, and operations.</strong>
  <br />
  <em>@gentic</em> — agents that converse, retrieve, remember, and act under guardrails.
</p>

<p align="center">
  <a href="https://www.gentic.in"><img alt="Website" src="https://img.shields.io/badge/website-gentic.in-0EA5E9" /></a>
  <a href="https://askable.gentic.in/"><img alt="Askable" src="https://img.shields.io/badge/product-Askable-14B8A6" /></a>
  <img alt="Node.js" src="https://img.shields.io/badge/node-%3E%3D20-22C55E" />
  <img alt="Turbo" src="https://img.shields.io/badge/monorepo-Turbo-0EA5E9" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-14B8A6" />
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-22C55E" /></a>
</p>

---

## About

**Gentic AI** builds agentic systems that hold structured conversations, retrieve grounded knowledge, execute durable workflows, and coordinate with one another under explicit policy. The name is a play on **agentic** — `@gentic`.

Gentic AI has launched a core agentic platform and solutions built on that platform.

### Core platform

The platform gives agents conversation, retrieval, memory, durable workflows, and operator control under explicit policy.

| Component | Description | Links |
|-----------|-------------|-------|
| **Knowledge Graph** | Graph schema, policy gates, hybrid retrieval, authorization, and reconstruction so agents answer from grounded organizational knowledge. | [Platform arch spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) · [KG README](./packages/lib/src/gentic/kg/README.md) · [Knowledge service](./apps/knowledge-source/README.md) |
| **Agent Memory** | Redis-backed memory nodes and links: retrieval, embeddings, reinforcement, and recency sweeps for multi-turn context. | [Platform arch spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) · [README](./apps/agent-mem/README.md) |
| **Workflow Manager** | Durable workflow definitions, instances, human-in-the-loop steps, and Workflow-as-a-Service APIs. | [Platform arch spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) · [README](./apps/workflow-manager/README.md) |
| **Agent Runtime** | Super / system / worker job runtime on NATS JetStream for queued agent and workflow work. | [Platform arch spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) · [README](./apps/agent-runtime/README.md) |
| **Operator dashboard** | Console for auth, tenancy, agents, knowledge, and workflows. | [Platform arch spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) · [README](./apps/dashboard/README.md) · [Build plan](./apps/dashboard/docs/Gentic-Dashboard-Build-Plan.md) |

### Solutions built with the platform

| Solution | Description | Links |
|----------|-------------|-------|
| **Askable** | Voice and text agents for websites and telephony: support, lead qualification, scheduling, and catalog-grounded journeys, with human handoff. | [README](./apps/askable/README.md) · [Live product](https://askable.gentic.in/) |
| **LaunchOS** | AI startup co-pilot that takes early-stage founders from idea to paying customers with a step-by-step launch checklist and Founder Fit workspace. | [README](./apps/startup-studio/README.md) · [Live product](https://launchos.gentic.in/) |

This repository is the Gentic platform monorepo. It ships the core platform services and the solutions that run on them.

Askable deploys voice and text agents on websites and telephony for:

- Customer support with human handoff
- Lead qualification, pre-sales, and scheduling
- Multilingual conversations (including Indian languages)
- Catalog-grounded e-commerce journeys (discovery, order status, returns, size & fit)
- Vertical packs for BFSI / wealth and residential real estate

**Live product:** [askable.gentic.in](https://askable.gentic.in/) · **Company:** [gentic.in](https://www.gentic.in)

---

## Documentation

Canonical platform architecture lives under Askable docs. Product requirements, release notes, and feature design docs live at the repository root in [`docs/`](./docs) and [`rlse/`](./rlse).

**New Cloud Agents repo:** use [`apps/gentic-starter`](./apps/gentic-starter) as the extractable template. Its [README](./apps/gentic-starter/README.md) is the docs hub (architecture, design docs, version/progress, test plans). Agents must follow [`apps/gentic-starter/AGENTS.md`](./apps/gentic-starter/AGENTS.md). Launch Cloud Agents from this IDE or [cursor.com/agents](https://cursor.com/agents) — [setup](./apps/gentic-starter/docs/cloud-agents/setup.md) · [extract](./apps/gentic-starter/docs/cloud-agents/extraction.md).

### Architecture

| Document | Description |
|----------|-------------|
| [Askable by Gentic AI Platform Architecture Spec](./apps/askable/docs/architecture-voice-led-agents/Askable-Gentic-AI-Platform-Architecture-Spec.md) | Canonical architecture for agents, guardrails, memory, knowledge, workflows, runtime, and multimodal voice |
| [Phase 1 Build Plan](./apps/askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md) | Ordered delivery plan aligned with the architecture spec |
| [Gentic Dashboard Build Plan](./apps/dashboard/docs/Gentic-Dashboard-Build-Plan.md) | Operator console at `apps/dashboard` (auth, tenancy, agents, knowledge, workflows) |
| [Live API Multimodal](./apps/askable/docs/architecture-voice-led-agents/Live-API-Multimodal-README.md) | Voice, text, and multimodal session runtime |
| [Askable platform overview](./apps/askable/Askable.md) | Product-component status for website, widget, WS server, knowledge, dashboard, and ops |

### Design docs — platform

Core design documents that implement the architecture spec (B1–B9 and supporting specs):

| Area | Document |
|------|----------|
| Agents & governance | [B1 Agent Definitions and Governance](./apps/askable/docs/architecture-voice-led-agents/design-docs/B1-Agent-Definitions-and-Governance-Design.md) · [Admin page](./apps/askable/docs/architecture-voice-led-agents/design-docs/B1-Task-B-Gentic-Admin-Page-Design.md) · [Activity & scheduler logs](./apps/askable/docs/architecture-voice-led-agents/design-docs/B1-Task-B-Activity-and-Scheduler-Logs-Design.md) |
| Guardrails | [B2 Guardrails and Alignment](./apps/askable/docs/architecture-voice-led-agents/design-docs/B2-Guardrails-and-Alignment-Design.md) |
| Memory | [B3 Agent Memory Architecture](./apps/askable/docs/architecture-voice-led-agents/design-docs/B3-Agent-Memory-Architecture-Design.md) · [AgentMem spec](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Agent-Mem-Design-Specification.md) · [Mem graph schema](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Agent-Mem-Phase-3-Graph-Schema-Design.md) |
| Knowledge | [B4 Organizational Knowledge](./apps/askable/docs/architecture-voice-led-agents/design-docs/B4-Organizational-Knowledge-Architecture-Design.md) · [Knowledge graph](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Knowledge-Graph-Design-Specification.md) · [Ingestion](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Knowledge-Ingestion-Design-Specification.md) · [B8 Knowledge & ingestion](./apps/askable/docs/architecture-voice-led-agents/design-docs/B8-Knowledge-and-Ingestion-Architecture-Design.md) |
| Workflows | [B5 Workflow Architecture](./apps/askable/docs/architecture-voice-led-agents/design-docs/B5-Workflow-Architecture-Design.md) · [Workflow Manager spec](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Workflow-Manager-Design-Specification.md) |
| Runtime | [B6 Runtime Execution](./apps/askable/docs/architecture-voice-led-agents/design-docs/B6-Runtime-Execution-Architecture-Design.md) · [B7 Agent Execution Runtime](./apps/askable/docs/architecture-voice-led-agents/design-docs/B7-Agent-Execution-Runtime-Architecture-Design.md) |
| Interaction | [B9 Multimodal Orchestration](./apps/askable/docs/architecture-voice-led-agents/design-docs/B9-Multimodal-Orchestration-and-Interaction-Model-Design.md) · [Context builder](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Context-Builder-Design-Specification.md) |
| Registry & skills | [Agent registry](./apps/askable/docs/architecture-voice-led-agents/design-docs/Agent-Registry-Design-Doc.md) · [Model registry](./apps/askable/docs/architecture-voice-led-agents/design-docs/Model-Registry-Design-Doc.md) · [Agent skills](./apps/askable/docs/architecture-voice-led-agents/design-docs/Agent-Skills-Design-Doc.md) |
| Integrations | [Integrations spec](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Design-Specification.md) · [Integrations management](./apps/askable/docs/architecture-voice-led-agents/design-docs/Askable-Integrations-Management-Plan.md) |

All platform design docs: [`apps/askable/docs/architecture-voice-led-agents/design-docs/`](./apps/askable/docs/architecture-voice-led-agents/design-docs)

### Product requirements

| Version | PRD | Notes |
|---------|-----|--------|
| v0.1.0 | [PRD](./docs/v0.1/prd-v0.1.0.md) | Voice-first website agent, widget, knowledge service, baseline dashboard |
| v0.2.0 | [PRD](./docs/v0.2/prd-v0.2.0.md) | Handoff, leads, specialized flows, widget analytics |
| v0.4.0 | [PRD](./rlse/v0.4.0/prd-v0.4.0.md) | Context, memory, secure capture, integration contracts |
| v0.5.0 | [PRD](./rlse/v0.5.0/prd-v0.5.0.md) | BFSI / wealth and residential real estate voice packs |
| v0.6.0 | [PRD](./rlse/v0.6.0/prd-v0.6.0.md) | E-commerce: discovery, WISMO, returns, size & fit |

Release documents for each version (scope, features, and ship notes) live in [`rlse/`](./rlse).

### Feature design docs (releases)

| Location | Description |
|----------|-------------|
| [v0.2.0 design docs](./rlse/v0.2.0/design-docs) | Widget, sales handoff, LeadsQual, PreSales, customer service, e-commerce, summary email |
| [v0.3.0 design docs](./rlse/v0.3.0/design-docs) | Redis cache, DB query optimisation, VAD, noise reduction, perf framework |
| [Future design docs](./rlse/v0.future/design-docs) | Avatar / Protoface, Twilio handoff completion, WS VAD |

### Testing, security, and operations

| Document | Description |
|----------|-------------|
| [Test spec v0.1](./docs/v0.1/test-spec-doc-v0.1.md) | Test specification |
| [Integration test plan v0.1](./docs/v0.1/integration-test-plan-v0.1.md) | Integration testing |
| [Regression test plan v0.1](./docs/v0.1/regression-test-plan-v0.1.md) | Regression testing |
| [Coverage report v0.1](./docs/v0.1/coverage-report.md) · [v0.2](./docs/v0.2/coverage-report.md) | Coverage snapshots |
| [Askable SECURITY](./apps/askable/SECURITY.md) | Widget and session security |
| [DPA template](./apps/askable/DPA.md) | Data processing agreement |
| [Integrations runbooks](./packages/integrations/docs/runbooks/README.md) | CRM, calendar, email, telephony, secrets |
| [GKE worker runtime](./apps/askable/docs/architecture-voice-led-agents/k8s/GKE-Super-System-Worker-Runtime-Options-and-Config.md) | Super / system / worker deployment options |

### Release notes

- [Public release notes](./rlse/release-notes.md)
- [v0.1.0](./rlse/v0.1.0/rlse-doc.md) · [v0.2.0](./rlse/v0.2.0/rlse-doc.md) · [v0.3.0](./rlse/v0.3.0/rlse-doc.md) · [v0.4.0](./rlse/v0.4.0/rlse-doc.md) · [v0.5.0](./rlse/v0.5.0/rlse-doc.md) · [v0.6.0](./rlse/v0.6.0/rlse-doc.md)

---

## Repository layout

Turbo + npm workspaces. Apps stay thin; shared UI, lib, database, and integrations live in `packages/`.

```text
apps/
  askable/                 Voice AI product — website, widgets, telephony, admin
  dashboard/               Gentic operator console (app.gentic.in)
  agent-runtime/           Super / system / worker job runtime (NATS JetStream)
  agent-mem/               Agent memory API (Redis-backed nodes and links)
  workflow-manager/        Durable workflow definitions, instances, HITL
  knowledge-source/        Ingestion, crawl, vector + graph knowledge
  onboarding-agent/        Voice-led onboarding experiences
  onboard-voice-agent/     Onboarding voice agent app
  gentic-starter/          Extractable Cloud Agents app template (Askable/Dashboard standards)
  askable-widget-docs/     Embeddable widget documentation
packages/
  ui/                      Shared MUI components and layouts
  lib/                     Shared platform lib (mem, KG, WM, registry)
  database/                Prisma schema (multi-tenant Postgres / Supabase)
  integrations/            CRM, calendar, email, telephony adapters
  themes/                  Theming
docs/                      Product requirements and test plans
rlse/                      Release docs, PRDs, and feature design docs
```

### Apps

| App | README |
|-----|--------|
| Askable | [apps/askable/README.md](./apps/askable/README.md) |
| Dashboard | [apps/dashboard/README.md](./apps/dashboard/README.md) |
| Agent runtime | [apps/agent-runtime/README.md](./apps/agent-runtime/README.md) |
| Agent mem | [apps/agent-mem/README.md](./apps/agent-mem/README.md) |
| Workflow manager | [apps/workflow-manager/README.md](./apps/workflow-manager/README.md) |
| Knowledge source | [apps/knowledge-source/README.md](./apps/knowledge-source/README.md) |
| Widget docs | [apps/askable-widget-docs/README.md](./apps/askable-widget-docs/README.md) |
| Onboarding agent | [apps/onboarding-agent/README.md](./apps/onboarding-agent/README.md) |
| Gentic Starter (Cloud Agents template) | [apps/gentic-starter/README.md](./apps/gentic-starter/README.md) |

### Packages

| Package | README |
|---------|--------|
| UI | [packages/ui/README.md](./packages/ui/README.md) |
| Database | [packages/database/README.md](./packages/database/README.md) |
| Integrations | [packages/integrations/README.md](./packages/integrations/README.md) |
| Knowledge graph (`@repo/lib`) | [packages/lib/src/gentic/kg/README.md](./packages/lib/src/gentic/kg/README.md) |

---

## Getting started

**Requirements:** Node.js 20+, npm 9+, and PostgreSQL for Prisma apps.
Redis is required only for features that use it.

Production Gentic and Askable services (`*.gentic.in`) are out of scope for
a local clone. Do not point a development checkout at production credentials.

Copy placeholder env files and fill them locally (never commit real values):

```bash
cp packages/database/.env.example packages/database/.env.development
cp apps/askable/.env.example apps/askable/.env.development
# repeat for other apps you run; see each app README
```

```bash
npm install
npm run db:migrate:dev
npm run db:seed:dev
npm run tmux:dev    # or: npm run dev
```

`apps/gentic-starter` can start with `STARTER_DB_MODE=memory` and does not
need Postgres for a first run.

See [CONTRIBUTING.md](./CONTRIBUTING.md), [SECURITY.md](./SECURITY.md),
and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

Useful scripts from the repo root:

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start all apps via Turbo |
| `npm run tmux:dev` | Dev session (`scripts/tmux/gentic-dev-session.sh`) |
| `npm run test:unit` | Askable unit tests |
| `npm run test:integration` | Integration tests |
| `npm run test:ci` | Integration + smoke (CI subset) |
| `npm run env:audit:all` | Audit required environment variables |

App-specific setup, env vars, and deploy notes are in each app README.

---

## License

Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.

This repository is licensed under the [MIT License](./LICENSE). See also
[COPYRIGHT](./COPYRIGHT) and [NOTICE](./NOTICE) for third-party attributions.
