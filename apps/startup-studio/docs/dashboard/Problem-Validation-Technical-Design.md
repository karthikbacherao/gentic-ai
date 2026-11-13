# Problem Validation (Phase 4) — Technical Design

**App:** `apps/startup-studio`  
**Scope / build plan:** [Problem-Validation-Scope-Build-Plan.md](./Problem-Validation-Scope-Build-Plan.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Upstream contracts:** Phase 1 master · Phase 2 master · [Market-Research-Technical-Design.md](./Market-Research-Technical-Design.md)  
**Status:** MVP complete  
**Last status update:** 2026-11-13

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Inherit, don’t re-ask | Load Phase 1–3 facts; generate ICPs/scripts from locked context |
| Same UX spine | `SectionFlow`: explainer → form/board → report |
| Experiments not chats | Every Top-5 ICP is `E1`–`E5` with quotas, funnel targets, falsifiable H |
| Mom Test non-negotiable | Past behavior, hard anchors, talk-ratio discipline |
| **Validation Board (MVP)** | No SaaS connectors for funnel; founder enters funnel metrics; **every interview requires** notes/transcript/summary upload or paste |
| Extract → evidence row (MVP) | LLM/stub extract from source text proposes Mom Test fields; founder HITL confirm before row counts |
| Dual-layer artifacts | Typed JSON source of truth; memo derived |
| Server-enforced gates | Client cannot lock Phase 4 if thresholds fail; interview cannot pass without source + checklist |
| Persist everything | Drafts, locked artifacts, mandatory interview source uploads in Postgres |
| Agent-readable memory | Project `validation.*` / `gate.*` facts |
| Tenant isolation | `tenantId` + `userId` on all rows/APIs |
| CMS copy | `src/cms/problem-validation.ts` |
| Charts | `@mui/x-charts` from typed rollups only |
| Hide internals | Pass % math in `lib/problem-validation/*` |

---

## 2. System context

```
Phase 3 lock (Market Research)
  → FounderStageProgress.validation = active
  → hypothesis remains locked until Phase 4 complete
        │
        ▼
 /validation  →  ProblemValidationSectionFlow (4 sections)
        │
        ├── artifacts: icp_prioritization → discovery_playbook → validation_board → phase4_master
        ├── mandatory interview source (paste and/or file) → extract → confirmed evidence row
        ├── optional workflow-artifact uploads (Excel/templates)
        └── unlock Hypothesis when phase4_master locked
```

### 2.1 Unlock gate

```ts
canEnterValidation =
  phase3Artifact.status === 'locked' &&
  phase3.master.phase4Gateway.status === 'UNLOCKED';

canEnterHypothesis =
  phase4Artifact.status === 'locked' &&
  phase4.master.phase5Gateway.status === 'UNLOCKED';
```

Extend `syncMarketResearchUnlock` (or add `syncValidationUnlock`) so Phase 3-locked sessions keep Validation active; Phase 4-locked sessions activate `hypothesis` and complete `validation`.

### 2.2 Progress model

| Field | Validation usage |
| --- | --- |
| `stageId` | `validation` |
| `status` | `locked` \| `active` \| `complete` |
| `currentStep` | `icp` \| `playbook` \| `board` \| `synthesis` |
| `currentScreen` | `explainer` \| `form` \| `board` \| `report` |

---

## 3. Module layout

```
apps/startup-studio/src/
  cms/problem-validation.ts
  components/problem-validation/
    ProblemValidationSectionFlow.tsx
    IcpPrioritizationSection.tsx
    DiscoveryPlaybookSection.tsx
    ValidationBoardSection.tsx          # Stage 3 — board
    InterviewIntake.tsx                 # mandatory paste/upload
    InterviewEvidenceEditor.tsx         # HITL confirm extract
    FunnelMetricsEditor.tsx
    JtbdSynthesisSection.tsx
    ExitGateReport.tsx
    charts/
      FunnelRatesChart.tsx
      QualityPassChart.tsx
      BeachheadPainChart.tsx
  lib/problem-validation/
    artifacts/
      keys.ts
      icp-schema.ts
      playbook-schema.ts
      board-schema.ts
      phase4-master-schema.ts
    ingest/phase1-2-3-ingest.ts
    icp/generate-candidates.ts          # LLM + stub
    playbook/generate-playbook.ts       # LLM + stub
    board/quality-checklist.ts          # pure: checklist + source → momTestPass
    board/rollups.ts                    # pure: interviews+funnel → telemetry
    extract/interview-source.ts         # file/paste → plain text
    extract/mom-test-evidence.ts        # LLM + stub → evidence draft
    synthesis/jtbd-from-interviews.ts
    gate/exit-gate.ts                   # pure thresholds
    project.ts
    prerequisites.ts
    sync-unlock.ts
  app/(dashboard)/validation/page.tsx   # replace placeholder
  app/api/problem-validation/
    state/route.ts
    steps/icp/route.ts
    steps/playbook/route.ts
    steps/board/route.ts
    steps/board/extract/route.ts        # run extract on interview source
    steps/synthesis/route.ts
    uploads/route.ts                    # interview notes/transcripts + artifacts
```

---

## 4. Artifact schemas (Zod contracts)

### 4.1 Keys

```ts
export const VALIDATION_STAGE_ID = 'validation' as const;

export const VALIDATION_ARTIFACT_KEYS = {
  icp: 'stage_4_1_icp_hypothesis_prioritization',
  playbook: 'stage_4_2_discovery_experiment_playbook',
  board: 'stage_4_3_validation_board_log',
  phase4Master: 'phase_4_problem_validation_master',
} as const;
```

### 4.2 Stage 1 — ICP prioritization

```ts
falsifiableHypothesisSchema = z.object({
  statement: z.string().min(1),
  passThresholdPercent: z.number().min(0).max(100),
});

icpCandidateSchema = z.object({
  segmentId: z.string(), // ICP-01 …
  segmentName: z.string(),
  firmographics: z.string(),
  triggerProblem: z.string(),
  observablePriorBehavior: z.string(),
  economicBuyer: z.string(),
  blocker: z.string().optional(),
  hypothesis: falsifiableHypothesisSchema,
  sourceRefs: z.array(z.string()).default([]), // phase2/phase3 fact keys
});

prioritizedSegmentSchema = icpCandidateSchema.extend({
  priorityRank: z.number().int().min(1).max(5),
  experimentId: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  targetInterviewQuota: z.number().int().positive(),
});

stage41IcpArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.1.0'),
  guardrailsActive: z.object({
    lockIdeTab: z.literal(true),
    mandateOutOfNetworkMinRatio: z.number().min(0).max(1).default(0.5),
    interviewFloor: z.number().int().positive(), // from Phase 1
  }),
  prioritizedSegments: z.array(prioritizedSegmentSchema).length(5),
  reserveBacklogSegmentIds: z.array(z.string()).default([]),
  totalTargetInterviews: z.number().int().positive(),
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.3 Stage 2 — Discovery playbook

```ts
funnelTargetsSchema = z.object({
  openRateMinPercent: z.number(),
  replyRateMinPercent: z.number(),
  bookingRateMinPercent: z.number(),
  targetCalls: z.number().int().positive(),
});

discoveryExperimentSchema = z.object({
  experimentId: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  segmentId: z.string(),
  plannedLeadVolume: z.number().int().nonnegative(),
  channels: z.array(z.string()).min(1),
  outreachAngle: z.string(),
  cadenceDays: z.array(z.number().int().positive()).min(1),
  funnelTargets: funnelTargetsSchema,
  outreachScripts: z.array(
    z.object({
      touch: z.number().int().positive(),
      channel: z.string(),
      subject: z.string().optional(),
      body: z.string(),
    }),
  ),
  momTestQuestions: z.array(z.string()).min(3),
  evidenceChecklist: z.array(z.string()).min(1),
});

stage42PlaybookArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.1.0'),
  icpRef: z.string(),
  totalPlannedOutreachLeads: z.number().int().nonnegative(),
  totalTargetInterviews: z.number().int().positive(),
  experiments: z.array(discoveryExperimentSchema).length(5),
  antiBiasRules: z.array(z.string()).default([
    'NO_SOLUTION_PITCHING',
    'PAST_BEHAVIOR_ANCHOR_ONLY',
    'FOUNDER_TALK_RATIO_MAX_35_PERCENT',
    'MANDATORY_ARTIFACT_REQUEST',
  ]),
  executiveMemoMarkdown: z.string().optional(),
});
```

### 4.4 Stage 3 — Validation Board log (mandatory source + extract)

```ts
networkTypeSchema = z.enum(['cold_out_of_network', 'warm']);

talkRatioBandSchema = z.enum(['under_35', '35_to_50', 'over_50']);

manualQualityChecklistSchema = z.object({
  talkRatioBand: talkRatioBandSchema,
  noPitchAttestation: z.boolean(),
  hasQuantifiedPastAnchor: z.boolean(),
  networkTypeRecorded: z.boolean(),
  founderNotes: z.string().optional(),
});

/** Extracted / founder-confirmed Mom Test evidence fields */
momTestEvidenceFieldsSchema = z.object({
  meetingSummary: z.string().min(1),
  verifiablePastAction: z.string().min(1),
  hardCostNotes: z.string().optional(),
  hardCostUsd: z.number().optional(),
  hardHours: z.number().optional(),
  workaroundTools: z.string().min(1),
  verbatimQuote: z.string().optional(),
  icpFit: z.enum(['strong', 'weak', 'disqualified', 'invalid']),
  pitchLeakageHints: z.array(z.string()).default([]), // advisory from extract
});

interviewSourceSchema = z.object({
  /** At least one of pastedText (non-empty) or uploadIds must be present — enforced in evaluate */
  pastedText: z.string().optional(),
  uploadIds: z.array(z.string()).default([]),
  extractedPlainText: z.string().optional(), // server-normalized text used for extract
  sourceKind: z.enum(['paste', 'file', 'paste_and_file']).optional(),
});

interviewExtractSchema = z.object({
  status: z.enum(['pending', 'ready', 'failed', 'confirmed']),
  draft: momTestEvidenceFieldsSchema.partial().optional(),
  confirmed: momTestEvidenceFieldsSchema.optional(),
  model: z.string().optional(),
  error: z.string().optional(),
  extractedAt: z.string().datetime().optional(),
  confirmedAt: z.string().datetime().optional(),
});

funnelMetricsSchema = z.object({
  experimentId: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  leadsContacted: z.number().int().nonnegative().default(0),
  messagesSent: z.number().int().nonnegative().default(0),
  opensCount: z.number().int().nonnegative().default(0),
  repliesCount: z.number().int().nonnegative().default(0),
  callsBooked: z.number().int().nonnegative().default(0),
  callsHeld: z.number().int().nonnegative().default(0),
  decision: z
    .enum(['in_progress', 'scale_lock', 'lock', 'hold', 'kill_pivot'])
    .default('in_progress'),
});

interviewRecordSchema = z.object({
  id: z.string(),
  experimentId: z.enum(['E1', 'E2', 'E3', 'E4', 'E5']),
  segmentId: z.string(),
  respondentAlias: z.string(),
  networkType: networkTypeSchema,
  /** Mandatory interview source (notes / transcript / summary) */
  source: interviewSourceSchema,
  extract: interviewExtractSchema,
  /** Denormalized from extract.confirmed after HITL — used for board table + JTBD */
  evidence: momTestEvidenceFieldsSchema.optional(),
  artifactShared: z.boolean().default(false),
  artifactUploadIds: z.array(z.string()).default([]),
  pilotOptIn: z.boolean().default(false),
  nextStepNotes: z.string().optional(),
  qualityChecklist: manualQualityChecklistSchema.optional(),
  /** Server-computed — never trusted from client alone */
  momTestPass: z.boolean(),
  rejectionReason: z.string().optional(),
  conductedAt: z.string().datetime().optional(),
});

stage43ValidationBoardSchema = z.object({
  status: z.enum(['draft', 'COMPLETED & LOCKED']),
  schemaVersion: z.literal('4.1.0'),
  playbookRef: z.string(),
  funnelByExperiment: z.array(funnelMetricsSchema).length(5),
  interviews: z.array(interviewRecordSchema).default([]),
  /** Derived on save/lock via rollups.ts */
  rollups: z
    .object({
      callsCompleted: z.number().int().nonnegative(),
      passedMomTestCount: z.number().int().nonnegative(),
      rejectedCount: z.number().int().nonnegative(),
      outOfNetworkPassedCount: z.number().int().nonnegative(),
      outOfNetworkRatioPercent: z.number(),
      strongPainPercentAmongPassed: z.number(),
      artifactsSecuredCount: z.number().int().nonnegative(),
      pilotOptInCount: z.number().int().nonnegative(),
      disqualifiedSegmentIds: z.array(z.string()).default([]),
    })
    .optional(),
  /** Allowed when < 3 artifacts; UI recommends providing 3 */
  artifactWaiver: z.object({ reason: z.string().min(1) }).optional(),
  /** Founder-confirmed annual status-quo loss range (economic pain path b) */
  founderConfirmedAnnualLossUsd: z
    .object({ min: z.number().nonnegative(), max: z.number().nonnegative() })
    .optional(),
  executiveMemoMarkdown: z.string().optional(),
});
```

**Source present + quality checklist → pass (pure TS):**

```ts
function hasInterviewSource(source: InterviewSource): boolean {
  const paste = (source.pastedText ?? '').trim().length > 0;
  const files = (source.uploadIds ?? []).length > 0;
  return paste || files;
}

function evaluateMomTestPass(input: {
  source: InterviewSource;
  extractConfirmed: boolean;
  evidence?: MomTestEvidenceFields;
  checklist: ManualQualityChecklist;
}): { pass: boolean; reason?: string } {
  if (!hasInterviewSource(input.source)) {
    return { pass: false, reason: 'MISSING_INTERVIEW_NOTES_OR_TRANSCRIPT' };
  }
  if (!input.extractConfirmed || !input.evidence) {
    return { pass: false, reason: 'EXTRACT_NOT_CONFIRMED' };
  }
  if (input.checklist.talkRatioBand === 'over_50') {
    return { pass: false, reason: 'FOUNDER_TALK_RATIO_OVER_50' };
  }
  if (!input.checklist.noPitchAttestation) {
    return { pass: false, reason: 'PITCH_OR_HYPOTHETICALS_ATTESTED' };
  }
  const hasAnchor =
    input.checklist.hasQuantifiedPastAnchor ||
    input.evidence.hardCostUsd != null ||
    input.evidence.hardHours != null ||
    Boolean(input.evidence.hardCostNotes?.trim());
  if (!hasAnchor) return { pass: false, reason: 'NO_QUANTIFIED_PAST_ANCHOR' };
  if (!input.checklist.networkTypeRecorded) {
    return { pass: false, reason: 'NETWORK_TYPE_MISSING' };
  }
  return { pass: true };
}
```

### 4.5 Stage 4 — Phase 4 master

```ts
frictionPointSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  switchingTrigger: z.string(),
  jtbdDimensions: z.array(z.enum(['functional', 'emotional', 'social'])).default([]),
});

statusQuoAlternativeSchema = z.object({
  name: z.string(),
  adoptionSharePercent: z.number().optional(),
  functionalFailureMode: z.string(),
  emotionalFriction: z.string().optional(),
  socialFriction: z.string().optional(),
});

exitGateCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  required: z.string(),
  actual: z.string(),
  passed: z.boolean(),
});

phase4MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.1.0'),
  icpRef: z.string(),
  playbookRef: z.string(),
  boardRef: z.string(),
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(exitGateCriterionSchema).min(6),
    qualityGatedInterviews: z.number().int(),
    outOfNetworkRatioPercent: z.number(),
    unpromptedPainConfirmationPercent: z.number(),
    universalFrictionPointsCount: z.number().int(),
    workflowArtifactsSecured: z.number().int(),
  }),
  validatedIcpBeachheads: z.array(
    z.object({
      segmentId: z.string(),
      name: z.string(),
      painConfirmationPercent: z.number(),
      quantifiedStatusQuoLoss: z.string(),
      pilotOptInCount: z.number().int(),
    }),
  ),
  jtbdStatusQuoSynthesis: z.object({
    primaryAlternatives: z.array(statusQuoAlternativeSchema).min(1),
    universalFrictionPoints: z.array(frictionPointSchema).min(3),
    fourForces: z.object({
      push: z.string(),
      pull: z.string(),
      anxiety: z.string(),
      habit: z.string(),
    }),
    criticalAdoptionAnxiety: z.string().optional(),
  }),
  phase5Handoff: z.object({
    unlockedPhase: z.literal('PHASE_5_PROBLEM_SOLUTION_HYPOTHESIS_AND_LEAN_CANVAS'),
    lockIdeTabRemainsActive: z.literal(true),
    designPartnerWarmPoolSize: z.number().int().nonnegative(),
    mandatorySolutionGuardrails: z.array(z.string()).default([]),
  }),
  phase5Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('hypothesis'),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});
```

---

## 5. Engines (pure TypeScript)

| Module | Responsibility |
| --- | --- |
| `extract/interview-source.ts` | Paste/file → normalized plain text (`.txt`/`.md`/`.vtt`/docx/pdf best-effort) |
| `extract/mom-test-evidence.ts` | Source text → Mom Test evidence draft (stub + LLM); never auto-confirms |
| `board/quality-checklist.ts` | Source + confirmed extract + checklist → `momTestPass` / rejection reason |
| `board/rollups.ts` | Interviews + funnel → board rollups & chart series |
| `board/reallocate-quota.ts` | On `kill_pivot`, auto-split remaining quota across active experiments |
| `gate/exit-gate.ts` | Compare rollups + JTBD draft vs thresholds; ≥3 workflow artifacts required |
| `icp/generate-candidates.ts` | Context pack → 6 ICP candidates (stub fixtures for CI) |
| `playbook/generate-playbook.ts` | Locked Top 5 → scripts/cadences (stub + LLM) |
| `synthesis/jtbd-from-interviews.ts` | Passed interviews (confirmed evidence) → draft alternatives/frictions |

### 5.1 Exit gate defaults

```ts
const DEFAULTS = {
  minPassedInterviews: 15,
  minOutOfNetworkRatio: 0.5,
  minStrongPainAmongPassed: 0.6,
  minFrictionPoints: 3,
  minArtifacts: 3,
};
// interviewFloor = max(DEFAULTS.minPassedInterviews, phase1.interviewFloor)
```

Economic pain check: **either** (a) aggregate structured `hardCostUsd` / annualized `hardHours` from confirmed extracts **or** (b) founder-confirmed annual loss range — pass if either meets `phase3.targetAcvFloorUsd`.

Artifact criterion: `artifactsSecuredCount >= 3` (required; no waiver).

**Kill/pivot reallocation (pure TS):** when an experiment decision → `kill_pivot`, distribute its remaining quota (`targetInterviewQuota - callsHeld`) across non-killed experiments proportional to open quota; write updated quotas; founder may override via board PUT.

**Post Stage-3-lock interviews:** board status may be `COMPLETED & LOCKED` while `interviews[]` still accepts appends until Phase 4 master lock; each append recomputes rollups and invalidates a stale exit-gate draft if present.
---

## 6. APIs

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/problem-validation/state` | Progress + drafts/locks |
| PUT/POST | `/api/problem-validation/steps/icp` | Save draft / lock Stage 1 |
| PUT/POST | `/api/problem-validation/steps/playbook` | Generate/edit / lock Stage 2 |
| PUT | `/api/problem-validation/steps/board` | Upsert funnel + interviews (recompute rollups); appends allowed after Stage 3 lock until Phase 4 master lock |
| POST | `/api/problem-validation/steps/board` | Lock Stage 3 board (does **not** freeze interview appends) |
| POST | `/api/problem-validation/steps/board/reallocate` | Apply/confirm auto quota reallocation after `kill_pivot` |
| POST | `/api/problem-validation/steps/board/extract` | Run extract on interview source → evidence draft |
| PUT | `/api/problem-validation/steps/board/extract` | Confirm/edit evidence → board result row |
| PUT/POST | `/api/problem-validation/steps/synthesis` | JTBD draft / lock Phase 4 master |
| POST | `/api/problem-validation/uploads` | **Required** interview notes/transcripts; optional workflow artifacts |

All routes: session auth, `tenantId`+`userId`, re-validate Phase 3 unlock + prior stage locks.

**Extract flow:** upload/paste → normalize text → `mom-test-evidence` draft → founder PUT confirm → `evidence` denormalized onto interview → quality checklist can pass.

**Explicit non-goals for MVP APIs:** OAuth to Apollo/Calendly/Fireflies; inbound webhooks.

---

## 7. UI wiring

| Component | Data |
| --- | --- |
| ICP ranker + quota inputs | Stage 1 draft |
| Playbook accordion per `E*` | Stage 2 scripts (copy buttons) |
| **Validation Board** | Funnel editors + interview intake (mandatory paste/upload) + extract confirm + evidence table + checklist |
| Exit gate report | Criteria chips + JTBD matrix + beachhead summary |
| Charts | Rollups only |

Accessibility: tables have captions; checklist fields labeled via CMS ids.

---

## 8. Workspace fact projection

On locks, project at least:

- `validation.icp.top5_segment_ids`
- `validation.board.passed_interview_count`
- `validation.board.out_of_network_ratio`
- `validation.beachheads`
- `validation.friction_point_ids`
- `gate.phase5.unlocked`
- `gate.lock_ide_tab` (true)

---

## 9. Env

No new required env vars. Optional:

| Var | Purpose |
| --- | --- |
| `LAUNCHOS_VALIDATION_ICP_PROVIDER` | `stub` \| `gemini` (candidate generation) |
| `LAUNCHOS_VALIDATION_PLAYBOOK_PROVIDER` | `stub` \| `gemini` |
| `LAUNCHOS_VALIDATION_EXTRACT_PROVIDER` | `stub` \| `gemini` (Mom Test evidence extract — **MVP**) |

Reuse existing Gemini keys / upload storage.

---

## 10. Testing

| Layer | Cases |
| --- | --- |
| Unit | Checklist pass/fail matrix (incl. missing source / unconfirmed extract); rollups; exit gate boundary (14 vs 15 passed; 49% vs 51% OON) |
| Unit | Zod fixtures for 4.1–4.3 + master; extract stub → evidence draft |
| Scripted | Stub Top 5 → stub playbook → stub upload + extract confirm ×15 → gate pass → `phase5Gateway.UNLOCKED` |
| Component | Validation Board blocks pass without notes/transcript; extract confirm generates evidence row |

---

## 11. Resolved build decisions

| Topic | Resolution |
| --- | --- |
| Stage 3 naming | **Validation Board** everywhere in CMS/UI |
| Stage 3 MVP | Manual funnel; **no** SaaS connectors; **mandatory** interview notes/transcript/summary |
| Extract → row (MVP) | Upload/paste → extract agent → HITL confirm → Mom Test evidence table row |
| Source UX | Paste always available; file parse fail → CTA to paste |
| Quality gate MVP | Source present + extract confirmed + structured checklist; server computes `momTestPass` |
| Artifacts | ≥3 workflow artifacts required |
| Economic pain | Either extracted `$`/`hrs` annualized **or** founder-confirmed annual range |
| Board after lock | May add interviews after Stage 3 lock until Phase 4 master lock |
| Kill/pivot | **Auto-reallocate** remaining quota; founder can override |
| Nav labels | Keep short labels; rename later |
| Transcript SaaS / diarization auditor | Deferred (F3); audio ASR deferred (F4) |
| CRE examples | Docs/CMS illustrative only |
| Tab id | Keep `validation` / `/validation` |
| Next unlock | `hypothesis` stage |

### 11.1 Future items

See scope §6.1 (F1–F8): connectors, calendar sync, automated diarization auditor, ASR, CRM-lite, PDF export. **Manual upload + extract is in MVP — not deferred.**

---

## 12. References

- Product scope / build: [Problem-Validation-Scope-Build-Plan.md](./Problem-Validation-Scope-Build-Plan.md)  
- Upstream sizing handoff: [Market-Research-Technical-Design.md](./Market-Research-Technical-Design.md)  
- Shell / memory: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md) · [LaunchOS-Dashboard-MVP-Design.md](./LaunchOS-Dashboard-MVP-Design.md)
