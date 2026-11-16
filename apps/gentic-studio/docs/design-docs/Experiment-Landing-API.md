# Experiment Landing API — Design & Spec

**App:** `apps/gentic-studio`  
**Base path:** `/api/experiments-landing`  
**Consumers:** LaunchOS Pretotyping §6.3 Painted Door (`apps/startup-studio`)  
**Upstream scope:** [Pretotyping-Scope-Build-Plan.md](../../../startup-studio/docs/dashboard/Pretotyping-Scope-Build-Plan.md) · [Pretotyping-Technical-Design.md](../../../startup-studio/docs/dashboard/Pretotyping-Technical-Design.md)  
**Status:** Implemented — dry-run by default; live GitHub + Cloud Agent + Vercel when `STUDIO_EXPERIMENT_LANDING_DRY_RUN=0` and credentials set  
**Last status update:** 2026-11-16

---

## A) Introduction and scope

Thin Studio API to **scaffold, agent-build, and publish** measurement-ready painted-door landing apps for LaunchOS experiments.

### In scope

- Create an experiment landing project from monorepo **`packages/mvp-app-template`**
- Inject approved copy + path/UTM arms + SEO/GEO/AEO + event ingest contract
- Launch Cursor Cloud Agent (`launchCloudAgent`) with a fixed prompt pack
- Publish to Vercel and return `appUrl` + status
- Service-token auth from LaunchOS (tenant-scoped)

### Out of scope

- Full Studio product pipeline (intake → PRD → architecture → DB contract → implement stages)
- Scaffolding from `gentic-starter` / agent-native platform surface
- Paid ads, Stripe deposits, IDE unlock
- Owning CR_High analytics (LaunchOS event ingest owns measurement)

---

## B) Dependencies

| Dependency | Purpose |
| --- | --- |
| `packages/mvp-app-template` | Lightweight Next.js landing scaffold (SEO/GEO/AEO stubs, waitlist form, event client) |
| `launchCloudAgent` | Cursor Cloud Agent build step |
| GitHub scaffold helpers | Create/publish repo from template package contents |
| Vercel publish (`triggerVercelPublish` pattern) | Live `appUrl` |
| LaunchOS | Approved copy brief, ingest URL + ingest token (env for landing) |

---

## C) Core design

### C.1 Flow

```
LaunchOS (copy approved)
  → POST /api/experiments-landing          (brief + arms + ingest)
  → POST /api/experiments-landing/:id/build
  → POST /api/experiments-landing/:id/publish
  → GET  /api/experiments-landing/:id      (poll until ready)
  → LaunchOS stores appUrl + deploy artifact
```

### C.2 Isolation model (MVP)

**Path + UTM** on a **single** published app:

| Arm field | Example |
| --- | --- |
| `path` | `/e/ICP-01A.1` |
| `utmCampaign` | `exp-ICP-01A.1` |
| `expId` / `icpId` / `hypId` | Traceability ids from LaunchOS |

Do **not** create one Vercel project per ICP in MVP.

### C.3 Template rules

Agent **must not** invent product features beyond waitlist / concierge / CR_High survey.  
Ship SEO title/meta/OG, robots/sitemap, locale/hreflang when geo-bound, AEO FAQ from approved copy, Beta Waitlist / Concierge disclosure.

### C.4 Auth

| Edge | Auth |
| --- | --- |
| LaunchOS → Studio | Service token (`Authorization: Bearer <studioServiceToken>`), tenant + founder scoped claims |
| Landing → LaunchOS events | Separate **ingest token** (minted by LaunchOS; injected into landing env as `EXPERIMENT_INGEST_TOKEN`) |

Studio never stores waitlist emails. LaunchOS encrypts emails at rest (reversible) + blind index.

---

## D) API specification

### D.1 Types

```ts
type ExperimentLandingArm = {
  expId: string;
  icpId: string;
  hypId: string;
  path: string;           // must start with /
  utmCampaign: string;
  copy: {
    hero: string;
    subhead: string;
    proofBullets: string[];
    ctaLabel: string;
    waitlistFraming: string;
    surveyQuestions: [string, string, string];
    faqAeo: Array<{ q: string; a: string }>;
    seo: { title: string; description: string; ogImageHint?: string };
  };
};

type CreateExperimentLandingRequest = {
  tenantId: string;
  founderUserId: string;
  launchOsProjectId: string;       // LaunchOS correlation
  slug: string;                    // github / vercel slug hint
  title: string;
  arms: ExperimentLandingArm[];    // K = 2–3 typical
  eventIngestUrl: string;          // LaunchOS POST /api/pretotyping/events
  ingestToken: string;             // plaintext once; landing env only
  locale?: string;                 // default en
};

type ExperimentLandingStatus =
  | 'created'
  | 'scaffolding'
  | 'building'
  | 'publishing'
  | 'ready'
  | 'error';

type ExperimentLandingResource = {
  id: string;
  status: ExperimentLandingStatus;
  appUrl?: string;
  repoUrl?: string;
  vercelProjectId?: string;
  agentId?: string;
  runId?: string;
  errorMessage?: string;
  arms: Array<{ expId: string; path: string; utmCampaign: string }>;
  createdAt: string;
  updatedAt: string;
};
```

### D.2 Endpoints

#### `POST /api/experiments-landing`

Create resource; scaffold repo from `packages/mvp-app-template`; persist brief JSON into project.

**Request:** `CreateExperimentLandingRequest`  
**Response `201`:** `ExperimentLandingResource` (`status: created | scaffolding`)

**Errors:**

| Status | When |
| --- | --- |
| 401 | Missing/invalid service token |
| 400 | Invalid arms (empty, bad paths, missing copy fields) |
| 409 | Slug already exists |

#### `POST /api/experiments-landing/:id/build`

Launch Cloud Agent with prompt pack (copy, path/UTM plan, SEO/AEO checklist, ingest env wiring).

**Response `202`:** `ExperimentLandingResource` (`status: building`, `agentId`, `runId`)

#### `POST /api/experiments-landing/:id/publish`

Trigger Vercel publish after build quality gate (`npm run build` green).

**Response `202`:** `ExperimentLandingResource` (`status: publishing`)

#### `GET /api/experiments-landing/:id`

**Response `200`:** `ExperimentLandingResource`  
When `status === 'ready'`, `appUrl` is required.

---

## E) Agent prompt pack (contract)

The build agent receives:

1. Approved per-arm copy JSON (no freestyle product claims)
2. Path + UTM routing table
3. `eventIngestUrl` + env var name for ingest token
4. Required events: `page_view`, `cta_click`, `email_submit`, `survey_start`, `survey_complete`
5. SEO / GEO / AEO checklist
6. Explicit Beta Waitlist / Concierge labeling
7. Quality gate: `npm run build` must pass before publish

---

## F) LaunchOS integration notes

| LaunchOS concern | Owner |
| --- | --- |
| Copy generate / refine / approve | LaunchOS |
| Mint ingest token (store hash; pass plaintext once) | LaunchOS |
| Call Studio create/build/publish/poll | LaunchOS `POST …/painted-door/build` |
| Event ingest + CR_High funnel | LaunchOS |
| Hard sample N gate + test bypass | LaunchOS |
| Encrypted waitlist emails | LaunchOS at-rest encryption |
| ≥3 qualitative follow-ups | LaunchOS |
| Phase 6 master → MVP unlock | LaunchOS |

---

## G) Implementation checklist (Studio)

| ID | Work | Status |
| --- | --- | --- |
| EL1 | Ensure `packages/mvp-app-template` exists and is scaffoldable | Done |
| EL2 | Route handlers under `src/app/api/experiments-landing` | Done |
| EL3 | Service-token auth middleware | Done |
| EL4 | Scaffold from `mvp-app-template` → GitHub repo (`scaffoldGithubRepoFromFiles`) | Done |
| EL5 | Cloud Agent prompt pack + `launchCloudAgent` | Done |
| EL6 | Vercel publish (`triggerExperimentLandingPublish`) + ingest env | Done |
| EL7 | Dry-run mode for CI / demos | Done |

---

## H) References

- Studio architecture: [Gentic-Studio-Architecture.md](../architecture/Gentic-Studio-Architecture.md)  
- Existing pipeline (do **not** reuse full stages): [F1-Studio-Shell-and-Pipeline.md](./F1-Studio-Shell-and-Pipeline.md)  
- Cursor client: `apps/gentic-studio/src/lib/cursor/client.ts` (`launchCloudAgent`)  
- GitHub scaffold pattern: `apps/gentic-studio/src/lib/github/scaffold.ts` (extend with template-package path)  
