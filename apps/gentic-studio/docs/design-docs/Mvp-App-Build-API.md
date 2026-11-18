# MVP App Build API — Design & Spec

**App:** `apps/gentic-studio`  
**Base path:** `/api/mvp-apps`  
**Consumers:** LaunchOS MVP Launch §7.2 (`apps/startup-studio`)  
**Upstream scope:** [Mvp-Launch-Scope-Build-Plan.md](../../../startup-studio/docs/dashboard/Mvp-Launch-Scope-Build-Plan.md) · [Mvp-Launch-Technical-Design.md](../../../startup-studio/docs/dashboard/Mvp-Launch-Technical-Design.md)  
**Related:** [Experiment-Landing-API.md](./Experiment-Landing-API.md) (painted-door; **different** template + lifecycle)  
**Status:** In progress — create/get/advance/publish shipped (dry-run default); live path seeds Studio project + preserves LaunchOS PRD on scaffold  
**Last status update:** 2026-11-17

---

## A) Introduction and scope

Service API for LaunchOS to **create, agent-build, and publish** a full MVP application from a locked PRD + approved homepage copy — using the **same Studio product lifecycle** as operator-built apps (`gentic-starter` → pipeline stages → Cloud Agent implement → Vercel), **without** the Studio intake questionnaire.

### In scope

- Create a Studio project from a LaunchOS brief (`skipQuestionnaire: true`)
- Seed `docs/product/PRD.md`, homepage copy artifact, and minimal agents/knowledge/tools/workflows specs from the brief (do **not** wait for questionnaire answers)
- Provision **tenant-isolated** Postgres schema (`provisionPlatformTenant` / `pgSchema`)
- Advance pipeline through scaffold → … → implement (Cloud Agent)
- Publish to Vercel; return `appUrl`
- Expose **founderProgress** milestones for LaunchOS UI (hide raw agent detail by default)
- Inject homepage measurement env (`MVP_INGEST_URL`, `MVP_INGEST_TOKEN`) for views / signups / logins

### Out of scope

- Painted-door / `mvp-app-template` landings (use `/api/experiments-landing`)
- Founder-facing Studio dashboard UX
- Owning retention analytics (LaunchOS ingest owns measurement)
- Forcing RSI daily releases (optional project flag later)
- Custom domains UI

---

## B) Why not reuse Experiment Landing API?

| | Experiment Landing | MVP App Build |
| --- | --- | --- |
| Template | `packages/mvp-app-template` | `gentic-starter` (full app) |
| Pipeline | Fixed landing agent prompt | Full `PIPELINE_STAGES` |
| Schema | Shared / landing-only | Per-app `pgSchema` + platform token |
| Product surface | Waitlist + survey | Auth + homepage + Must-Have MVP |
| Questionnaire | N/A | Explicitly skipped |

Keep APIs separate so LaunchOS clients and agent instruction packs stay clear.

---

## C) Dependencies

| Dependency | Purpose |
| --- | --- |
| `gentic-starter` scaffold | Full Next.js + platform tables |
| `advancePipeline` / `PIPELINE_STAGES` | Orchestration |
| `provisionPlatformTenant` | Isolated schema + access token |
| `launchCloudAgent` | Implement (and earlier design stages as today) |
| Vercel publish helpers | Live `appUrl` |
| Service token auth | Same pattern as experiments-landing |

---

## D) Auth

| Edge | Auth |
| --- | --- |
| LaunchOS → Studio | `Authorization: Bearer <STUDIO_SERVICE_TOKEN>`; claims include `tenantId`, `founderUserId` / `launchOsProjectId` |
| Dry-run | When `STUDIO_MVP_APP_DRY_RUN=1` (default) or missing GitHub/Cursor/Vercel creds → synthetic ids + fake progress |

---

## E) Endpoints

### E.1 `POST /api/mvp-apps`

Create (or idempotently return) an MVP app project.

**Body (sketch):**

```json
{
  "launchOsProjectId": "gentic-startup-studio:user-123",
  "briefHash": "sha256:…",
  "title": "LeasePulse MVP v1.0",
  "pitch": "Wedge statement…",
  "tier": "mvp",
  "slugHint": "leasepulse-mvp",
  "skipQuestionnaire": true,
  "prdMarkdown": "# …",
  "homepage": {
    "sections": [
      { "id": "s1", "kind": "hero", "headline": "…", "body": "…", "ctaLabel": "Get started" }
    ]
  },
  "features": [{ "featId": "FEAT-1", "name": "…", "moscow": "must", "valueSummary": "…" }],
  "journeys": [{ "ujId": "UJ-1", "persona": "…", "ahaOutcome": "…", "featIds": ["FEAT-1"] }],
  "nfrNotes": "…",
  "measurement": {
    "ingestUrl": "https://launchos…/api/mvp-launch/events",
    "ingestToken": "…",
    "events": ["mvp_page_view", "mvp_signup", "mvp_login"]
  }
}
```

**Behavior:**

1. Validate service token + body.  
2. If `(launchOsProjectId, briefHash)` exists → return existing project.  
3. `createProject` with title/pitch/tier/`pgSchema` from slug — **no** questionnaire/answers required.  
4. Upsert artifacts:
   - `prd` → `docs/product/PRD.md` (**LaunchOS markdown**, not `defaultPrd(pitch)` alone)
   - `homepage_copy` → `docs/product/homepage-copy.json`
   - Seed agents/knowledge/tools/workflows from brief-aware defaults (may still call Cloud Agents later to refine)
5. Store measurement contract on project metadata / env template for publish.  
6. Return `{ id, slug, pgSchema, stage, founderProgress, dryRun }`.

**Agent instruction delta (scaffold / implement):**

- Build a **fully functional MVP** for the seeded PRD + homepage.  
- Homepage must render the approved sections (5–9) including final CTA → signup/login.  
- Implement Must-Have features only; Concierge/WoZ rows → stub + ops notes.  
- Platform tables remain `starter-users` / `starter-sessions` / `starter-items` (never product-prefixed).  
- Emit homepage measurement events only (`mvp_page_view`, `mvp_signup`, `mvp_login`).  
- Run `db:migrate`, seed demo login, `npm run build` before publish (same as Studio Build app rules).

### E.2 `POST /api/mvp-apps/:id/advance`

Wraps `advancePipeline` (and/or auto-loop until `implement` complete / blocked).

**Query/body options:**

- `until=implement` (default for LaunchOS Start build)  
- `until=publish` (optional; LaunchOS may prefer explicit publish)

Returns updated project + `founderProgress[]`.

### E.3 `POST /api/mvp-apps/:id/publish`

Triggers Vercel publish; injects `MVP_INGEST_*`, `DATABASE_URL` / schema, platform token. Returns `appUrl`.

### E.4 `GET /api/mvp-apps/:id`

```json
{
  "success": true,
  "project": {
    "id": "…",
    "slug": "…",
    "stage": "implement",
    "status": "running",
    "pgSchema": "app_leasepulse_mvp",
    "githubUrl": "…",
    "appUrl": null,
    "founderProgress": [
      { "milestoneId": "workspace", "label": "Setting up your app workspace", "status": "done" },
      { "milestoneId": "design", "label": "Designing the product shape", "status": "done" },
      { "milestoneId": "plan", "label": "Planning the build", "status": "done" },
      { "milestoneId": "build", "label": "Building your MVP", "status": "active" },
      { "milestoneId": "publish", "label": "Going live", "status": "pending" },
      { "milestoneId": "live", "label": "Your MVP is live", "status": "pending" }
    ],
    "technical": { "agentId": "…", "lastMessage": "…" }
  }
}
```

---

## F) Pipeline notes (skip questionnaire)

Today `advancePipeline` already moves `intake` → `scaffold` without requiring answers, then writes `defaultPrd(project)`.

**Required change for MVP apps:**

- If project flagged `source=launchos_mvp` (or artifacts already contain LaunchOS `prd`), **do not overwrite** with `defaultPrd`.  
- Prefer seeded homepage + feature/journey context in Cloud Agent prompts for research/architecture/implement stages.  
- Auto-advance policy for LaunchOS: after create, LaunchOS calls `advance?until=implement` (Studio may loop internally like `ProjectDashboard` auto-advance, but **stop before publish** unless requested).

---

## G) Dry-run

When dry-run:

- Return synthetic `id` / `slug` / `pgSchema`  
- Advance simulates milestone transitions on GET (time-based or counter)  
- `appUrl` = `https://example.com/dry-run/{slug}`  
- No GitHub / Cursor / Vercel side effects  

LaunchOS sets `LAUNCHOS_STUDIO_MVP_LIVE=1` only when ready; Studio may also require `STUDIO_MVP_APP_DRY_RUN=0`.

---

## H) Error model

| Code | When |
| --- | --- |
| 401 | Missing/invalid service token |
| 400 | Invalid body / missing `skipQuestionnaire` / empty PRD |
| 409 | Slug conflict (suggest alternate) |
| 502 | Upstream GitHub/Cursor/Vercel failure (include short message for LaunchOS technical details) |

---

## I) Implementation checklist

1. Auth helper shared or copied from experiments-landing.  
2. `POST /api/mvp-apps` create + seed + idempotency key.  
3. Flag project `source: 'launchos_mvp'`; patch scaffold PRD overwrite path.  
4. Founder progress mapper.  
5. Advance/publish routes.  
6. Unit tests: skip questionnaire, preserve seeded PRD, progress mapping.  
7. Contract test with LaunchOS dry-run client.

---

## J) References

- `apps/gentic-studio/src/lib/pipeline/orchestrator.ts`  
- `apps/gentic-studio/src/app/api/projects/route.ts`  
- `apps/gentic-studio/src/lib/experiments-landing/service.ts`  
- LaunchOS [Mvp-Launch-Technical-Design.md](../../../startup-studio/docs/dashboard/Mvp-Launch-Technical-Design.md)
