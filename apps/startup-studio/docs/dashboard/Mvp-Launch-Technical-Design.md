# MVP Launch (Phase 7.2) — Technical Design

**App:** `apps/startup-studio` (+ bridge `apps/gentic-studio`)  
**Scope / build plan:** [Mvp-Launch-Scope-Build-Plan.md](./Mvp-Launch-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream:** [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md)  
**Studio API:** [Mvp-App-Build-API.md](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md)  
**Status:** Not started — design for implementation  
**Last status update:** 2026-11-17

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit 7.1 | Prefill from locked `phase_7_1_mvp_scoping` + boundary; never invent domain samples |
| Homepage before build | No Studio create until homepage artifact locked |
| Studio owns agents | LaunchOS orchestrates; Cursor Cloud Agent runs inside Studio |
| Skip questionnaire | Seed PRD / agents / homepage artifacts on create |
| Tenant schema | `provisionPlatformTenant` → unique `pgSchema` per MVP app |
| Founder-first progress | Map `PIPELINE_STAGES` → CMS milestones; hide raw agent noise by default |
| Homepage-only metrics v1 | `mvp_page_view` · `mvp_signup` · `mvp_login` + retention derived |
| CMS | All founder copy in `src/cms/mvp-launch.ts` |
| Dry-run default | Live only with `LAUNCHOS_STUDIO_MVP_LIVE=1` + Studio credentials |
| Celebrate wins | CMS congratulatory alerts on homepage lock, MVP live, and soft-launch baseline lock |

---

## 2. System context

```
Phase 7.1 lock
  → FounderStageProgress.mvp = complete
  → FounderStageProgress.mvp_launch = active
        │
        ▼
 /mvp-launch  →  MvpLaunchSectionFlow (4 sections)
        │
        ├── stage_7_2_1_homepage_copy
        ├── stage_7_2_2_mvp_build          ──► Studio POST /api/mvp-apps
        ├── stage_7_2_3_build_progress     ◄── Studio GET  /api/mvp-apps/:id
        └── phase_7_2_mvp_launch           ◄── events + cohort + retention
```

### 2.1 Unlock gates

```ts
canEnterMvpLaunch =
  phase71.status === 'locked' &&
  phase71.master.phase72Gateway?.status === 'UNLOCKED';

canLockHomepage =
  sections.length >= 5 &&
  sections.length <= 9 &&
  sections.some((s) => s.kind === 'final_cta') &&
  sections.every((s) => s.headline.trim() && s.body.trim());

canStartBuild =
  homepage.status === 'locked' &&
  !buildInFlight;

canContinueFromProgress =
  studio.status === 'ready' || Boolean(studio.appUrl) || dryRunComplete;

canLockSoftLaunchBaseline =
  readiness.homepageLive &&
  readiness.ingestHealthy &&
  cohort.activatedCount >= minActivated &&
  retention.day14 !== null; // Day-30 optional for lock (see scope O4)
```

### 2.2 Progress model

| Field | Values |
| --- | --- |
| `stageId` | `mvp_launch` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `homepage` \| `build` \| `progress` \| `measure` |
| `currentScreen` | `explainer` \| `process` \| `report` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/mvp-launch.ts
  cms/dashboard.ts                         # nav item mvp_launch
  lib/constants.ts                         # DASHBOARD_STAGE_IDS += mvp_launch
  lib/mvp-launch/
    artifacts/keys.ts
    artifacts/schemas.ts                   # homepage, build, progress, master
    ingest/phase71-ingest.ts               # load locked 7.1 + boundary + ICPs
    homepage/section-count.ts              # 5–9 complexity rule
    homepage/validate.ts
    provider/types.ts | stub | gemini      # homepage prefill
    studio/mvp-app-client.ts               # LaunchOS → Studio bridge
    progress/map-founder-milestones.ts
    measure/funnel.ts                      # views/signups/logins
    measure/retention.ts                   # D14 / D30
    measure/cohort.ts
    sync-unlock.ts
    prerequisites.ts
  components/mvp-launch/
    MvpLaunchSectionFlow.tsx
    MvpLaunchBreadcrumbs.tsx
    HomepageCopySection.tsx
    HomepageSectionEditor.tsx
    StartBuildSection.tsx
    BuildProgressSection.tsx
    LaunchMeasureSection.tsx
    UsageCharts.tsx
    CohortTable.tsx
    RetentionChips.tsx
  app/(dashboard)/mvp-launch/page.tsx
  app/api/mvp-launch/
    state/route.ts
    steps/homepage/route.ts
    steps/build/route.ts
    steps/progress/route.ts
    steps/measure/route.ts
    events/route.ts                        # public ingest

apps/gentic-studio/src/
  app/api/mvp-apps/route.ts
  app/api/mvp-apps/[id]/route.ts
  app/api/mvp-apps/[id]/advance/route.ts
  app/api/mvp-apps/[id]/publish/route.ts
  lib/mvp-apps/
    auth.ts                                # service token (share w/ experiments-landing)
    service.ts                             # create + seed + pipeline hooks
    founder-progress.ts                    # stage → founder milestone
    types.ts
```

---

## 4. Schemas (sketch)

### 4.1 Homepage draft

```ts
type HomepageSectionKind =
  | 'hero'
  | 'problem'
  | 'solution'
  | 'features'
  | 'proof'
  | 'audience'
  | 'onboarding'
  | 'faq'
  | 'final_cta';

type HomepageSection = {
  id: string;
  kind: HomepageSectionKind;
  headline: string;
  body: string;
  ctaLabel?: string;
  ctaHrefHint?: string; // e.g. /signup
  bullets?: string[];
};

type HomepageCopyDraft = {
  processStep: 'edit' | 'approve' | 'locked';
  releaseName: string;
  sectionCountTarget: 5 | 6 | 7 | 8 | 9;
  sections: HomepageSection[];
  sourceArtifactKeys: string[]; // phase_7_1_mvp_scoping, …
  approvedAt?: string;
};
```

### 4.2 Build + progress

```ts
type MvpBuildDraft = {
  processStep: 'confirm' | 'started' | 'failed';
  studioProjectId?: string;
  studioSlug?: string;
  pgSchema?: string;
  dryRun: boolean;
  startedAt?: string;
  lastError?: string;
  briefHash?: string; // hash of PRD+homepage for idempotency
};

type FounderMilestoneId =
  | 'workspace'
  | 'design'
  | 'plan'
  | 'build'
  | 'publish'
  | 'live';

type BuildProgressView = {
  milestoneId: FounderMilestoneId;
  label: string;
  status: 'pending' | 'active' | 'done' | 'error';
  studioStage?: string;
  appUrl?: string;
  technical?: {
    githubUrl?: string;
    agentId?: string;
    lastMessage?: string;
  };
};
```

### 4.3 Measure / master

```ts
type SoftLaunchCohortMember = {
  id: string;
  emailBlindIndex?: string; // encrypted email via existing envelope
  invitedAt: string;
  activatedAt?: string;
  lastLoginAt?: string;
  retainedD14?: boolean;
  retainedD30?: boolean;
};

type MvpLaunchMaster = {
  releaseName: string;
  urls: { homepage?: string; signup?: string; login?: string };
  studioProjectId: string;
  pgSchema: string;
  funnelSummary: {
    views: number;
    signups: number;
    logins: number;
    windowStart: string;
    windowEnd: string;
  };
  retention: {
    day14Rate: number | null; // activated → return by D14
    day30Rate: number | null;
    targetMin: number; // 0.30
    targetStretch: number; // 0.40
  };
  cohort: SoftLaunchCohortMember[];
  readiness: {
    homepageLive: boolean;
    authWorks: boolean;
    ingestHealthy: boolean;
    minActivatedMet: boolean;
    retentionWindowStarted: boolean;
  };
  lockedAt: string;
};
```

---

## 5. Upstream ingest

`loadPhase71Ingest({ tenantId, userId })` returns:

| Field | Source |
| --- | --- |
| `prd` | `phase_7_1_mvp_scoping` locked payload |
| `prdMarkdown` | master `prdMarkdown` / `executiveMemoMarkdown` |
| `boundary` | `stage_7_1_1_boundary_calibration` (wedge, landing claims) |
| `features` / `journeys` | PRD slices |
| `beachheadIcps` | Phase 6 Final ICPs filtered by `beachheadIcpIds` |
| `landingPromiseClaims` | boundary claims |
| `telemetryHints` | PRD `nfr.telemetryEvents` (mapped to homepage-only set for v1) |

Halt APIs with `409` if Phase 7.1 not locked.

---

## 6. Homepage generation

### 6.1 Section count

```ts
function targetSectionCount(input: {
  mustHaveCount: number;
  journeyCount: number;
}): 5 | 6 | 7 | 8 | 9 {
  const score = input.mustHaveCount + input.journeyCount;
  if (score <= 5) return 5;
  if (score <= 7) return 6;
  if (score <= 9) return 7;
  if (score <= 11) return 8;
  return 9;
}
```

### 6.2 Provider

- `LAUNCHOS_MVP_LAUNCH_PROVIDER=stub|gemini` (default stub in test; gemini when credentials exist).
- Input: Phase71 ingest pack + target count.
- Output: `HomepageSection[]` ending with `final_cta`.
- Stub: deterministic sections from `releaseName`, first journey aha, Must-Have names.

---

## 7. Studio bridge

### 7.1 Client (`mvp-app-client.ts`)

Mirror `painted-door/studio-client.ts`:

| Env | Role |
| --- | --- |
| `GENTIC_STUDIO_BASE_URL` | Studio origin |
| `GENTIC_STUDIO_SERVICE_TOKEN` | Bearer |
| `LAUNCHOS_STUDIO_MVP_LIVE=1` | Enable live create/advance/publish |
| `LAUNCHOS_PUBLIC_BASE_URL` | Ingest callback origin for MVP app env |
| `LAUNCHOS_STUDIO_*_TIMEOUT_MS` | Timeouts |

`launchOsProjectId = `${tenantId}:${userId}`` (same pattern as experiment landings).

### 7.2 Create brief (LaunchOS → Studio)

```ts
type MvpAppCreateBrief = {
  launchOsProjectId: string;
  title: string;
  pitch: string; // wedge + validated learning
  tier: 'mvp';
  slugHint?: string;
  skipQuestionnaire: true;
  prdMarkdown: string;
  homepage: { sections: HomepageSection[] };
  features: Array<{ featId: string; name: string; moscow: string; valueSummary: string }>;
  journeys: Array<{ ujId: string; persona: string; ahaOutcome: string; featIds: string[] }>;
  nfrNotes?: string;
  measurement: {
    ingestUrl: string;
    ingestToken: string;
    events: Array<'mvp_page_view' | 'mvp_signup' | 'mvp_login'>;
  };
};
```

### 7.3 Idempotency

Persist `briefHash` on `stage_7_2_2_mvp_build`. Re-POST with same hash returns existing `studioProjectId` (Studio also keys on `launchOsProjectId` + hash).

### 7.4 Progress mapping

| Studio `stage` | Founder `milestoneId` |
| --- | --- |
| `intake` / `scaffold` | `workspace` |
| `research` … `db_contract` | `design` |
| `build_plan` … `test_specs` | `plan` |
| `implement` | `build` |
| `publish` (running) | `publish` |
| ready + `appUrl` | `live` |

---

## 8. Measurement

### 8.1 Ingest

`POST /api/mvp-launch/events` — public, ingest-token auth (reuse `verifyIngestToken` pattern).

Body:

```ts
{
  event: 'mvp_page_view' | 'mvp_signup' | 'mvp_login';
  occurredAt?: string;
  properties?: {
    path?: string;
    userBlindId?: string; // client-stable anon / account hash
    cohortInviteId?: string;
  };
}
```

Published MVP app receives `MVP_INGEST_URL` + `MVP_INGEST_TOKEN` env (Studio publish inject).

### 8.2 Funnel & retention

- **Funnel:** count distinct / totals for views → signups → logins in window.  
- **Activation:** first `mvp_login` (or signup if product is waitlist-like — prefer login for “real” MVP).  
- **Day-14 retained:** activated user has ≥1 login in days 2–14 after activation.  
- **Day-30 retained:** ≥1 login in days 15–30 (or any return by day 30 — document choice in implement; default **any login on day 2–30 for D30 rate**, separate D14 window).  

Targets: `targetMin = 0.30`, `targetStretch = 0.40`.

### 8.3 Charts UI

Reuse chart primitives already used in painted-door report where possible; keep CMS labels. No CR_High / survey events in 7.2 v1.

---

## 9. Sync unlock

Extend `syncMvpUnlock` (or add `syncMvpLaunchUnlock` called from it):

```
phase71 locked → mvp complete, mvp_launch active
phase72 master locked → mvp_launch complete
phase71 missing → mvp_launch forced locked
```

Ensure `DASHBOARD_STAGE_IDS` includes `mvp_launch` so `ensureFounderStageProgress` seeds the row.

Dashboard layout continues to call the tip of the unlock chain.

---

## 10. Security

| Edge | Auth |
| --- | --- |
| Founder → LaunchOS APIs | Session (`getSessionUser`) + stage prerequisites |
| LaunchOS → Studio | Service Bearer token + tenant/founder claims |
| MVP app → LaunchOS events | Ingest token (not session cookie) |
| PII | Emails encrypted at rest (existing LaunchOS envelope); charts use counts / blind ids |

---

## 11. Testing

| Layer | Cases |
| --- | --- |
| Unit | section count · homepage validate · milestone map · retention math · brief hash |
| Integration | homepage lock → build dry-run → progress poll → event ingest → measure snapshot |
| Studio unit | create skips questionnaire · seeds PRD · founderProgress mapping |
| Lint/build | keep prefer-const / unused clean (Cloud Build fails on ESLint errors) |

---

## 12. Implementation sequence

1. Nav + `syncMvpLaunchUnlock` + empty `/mvp-launch` shell (**M0/M1**).  
2. Homepage schemas + stub prefill + lock (**M2**).  
3. Studio `/api/mvp-apps` (**M3**) + LaunchOS client dry-run (**M4**).  
4. Advance/publish + progress UI (**M5**).  
5. Events + charts + cohort + retention (**M6–M7**).  
6. Master lock + wipe + tests (**M8–M9**).

---

## 13. References

- [Mvp-Launch-Scope-Build-Plan.md](./Mvp-Launch-Scope-Build-Plan.md)  
- [Mvp-Scoping-Technical-Design.md](./Mvp-Scoping-Technical-Design.md)  
- [Pretotyping-Technical-Design.md](./Pretotyping-Technical-Design.md)  
- [Experiment-Landing-API.md](../../../gentic-studio/docs/design-docs/Experiment-Landing-API.md)  
- [Mvp-App-Build-API.md](../../../gentic-studio/docs/design-docs/Mvp-App-Build-API.md)  
- `apps/gentic-studio/src/lib/pipeline/orchestrator.ts` (`advancePipeline`, `defaultPrd`)  
- `apps/startup-studio/src/lib/pretotyping/painted-door/studio-client.ts`
