# Askable User Section Builder — Design Specification

**Version:** v0.2.0 (draft for review)  
**Last updated:** 2026-06-07  
**Feature ID:** `FEAT-0.3-ASKABLE-USER-SECTION-BUILDER`  
**Parent:** [feature-as-ws-system-prompts-design.md](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) (§7 User Section, §10 context builder)  
**Build plan:** [Askable-Platform-Phase-1-Build-Plan.md](../Askable-Platform-Phase-1-Build-Plan.md) — **§P1X-6**, **P1X-7**, **P1X-8**

---

## 1. Summary

This design specifies the **User Section builder** for Askable voice and WS agents. The **System Section prompt builder is already complete** (`apps/askable/src/prompts/builder.ts`); this document does **not** redefine system prompt content. It covers:

1. **User Section construction** — tenant config, real-time details, and context (long-term memory, short-term workflow state, agent knowledge from KG).
2. **Sizing and reporting** — per-section token/word counts compared against prescribed budgets; **overflow emits warning logs only** (no trimming in Phase 1).
3. **Transformers** — mostly **stubs** in Phase 1; **ShortTerm Context** and **Agent Knowledge** get rules-based structure formatting only.

**Prescribed token budgets** (Phase 1 defaults; `ceil(chars / 4)` heuristic):

| Area | Budget | Scope |
|------|--------|-------|
| **System Section** (reporting only) | **5,500** | Principles, voice, tools, values, compliance — excludes guardrails |
| **Guardrails** (reporting only) | **1,500** | `[GUARDRAILS]` block at end of system prompt assembly |
| **User Section** (this design) | **4,000** | Tenant + RealTime + ContextSection combined |
| ↳ **Tenant + RealTime** | **800** | Agent/tenant config and current date/time (shared pool) |
| ↳ **Agent Knowledge** (KG) | **2,000** | Business, products, services from Knowledge Graph |
| ↳ **Agent Mem** (long + short term) | **1,200** | User preferences, facts, past conversations, workflow state |

Sub-budgets sum to **4,000** (800 + 2,000 + 1,200). Overflow at any level is **warn-only** in Phase 1.

---

## 2. Scope

### 2.1 In scope

- User Section module: **construct → size → report** for each block.
- Data **retrieval handlers** (Askable app) for tenant DB, AgentMem (**P1X-8**), Knowledge Graph (**P1X-7**).
- **`reportSystemPromptSizing()`** wrapper around existing `buildSystemSection()` — word/token counts + warnings; **no changes to prompt text**.
- Session-init orchestrator **`buildUserSection()`** composing blocks for WS / Exotel / widget flows.

### 2.2 Out of scope (Phase 1)

- Rewriting System Section prompt files or `buildSystemSection()` composition logic.
- Runtime **trimming**, LLM summarization, or lossy resize on overflow (future phase).
- **Task**, **Conversation**, and **QueryContext** user blocks — remain in legacy `buildFullSystemPrompt` until a follow-on design; this spec covers **Tenant**, **RealTime**, and **ContextSection** only.
- Industry-specific real-time enrichment (stubbed; interface reserved for agentic search + summary queries).

---

## 3. Prompt assembly context

The full prompt presented to the model remains three logical parts. Only **User Section** is built by this module.

```text
+------------------------------------------------------------------+
| [SYSTEM_SECTION]              EXISTING · report if > 5,500 tokens |
|  SystemPrinciples · VoiceGuidelines · ToolCallBehaviors           |
|  AgentValues · Compliance (optional)                              |
+------------------------------------------------------------------+
| [GUARDRAILS]                  EXISTING · report if > 1,500 tokens |
+------------------------------------------------------------------+
| [GUARDRAILS BOUNDARY]                                             |
+------------------------------------------------------------------+
| [USER_SECTION]                THIS DESIGN · report if > 4,000     |
|  1. TenantSection            DB · agent/tenant config (≤800 w/ RT) |
|  2. RealTimeDetails          general + industry (≤800 w/ Tenant)  |
|  3. ContextSection                                                |
|     c.1 LongTermContext       Agent Mem · user + last 5 convos    |
|     c.2 ShortTermContext      Agent Mem · workflow state          |
|     c.3 AgentKnowledge        KG · business / products / services |
+------------------------------------------------------------------+
```

**Existing entry point:** `buildSystemSection(context)` in `apps/askable/src/prompts/builder.ts` — unchanged.

**New entry point:** `buildUserSection(input)` — replaces ad hoc User Section string assembly in `buildFullSystemPrompt` over time.

---

## 4. Cross-cutting contracts

### 4.1 Section result shape

Every user block (and the system sizing reporter) returns:

```ts
interface SectionBuildResult {
  sectionId: string;
  marker: string;              // e.g. '[TENANT_SECTION]', '[LONG_TERM_CONTEXT]'
  text: string;
  wordCount: number;
  estimatedTokens: number;     // ceil(charCount / 4)
  budgetTokens: number;
  overflowTokens: number;      // max(0, estimatedTokens - budgetTokens)
  warnings: SectionWarning[];
}

interface SectionWarning {
  code: 'SECTION_OVERFLOW' | 'SUBSECTION_OVERFLOW' | 'EMPTY_SECTION';
  sectionId: string;
  message: string;
  estimatedTokens: number;
  budgetTokens: number;
}
```

### 4.2 Overflow behavior (Phase 1)

When `estimatedTokens > budgetTokens`:

- Emit structured **warning log** (see §9).
- **Do not truncate**, drop content, or call an LLM.
- Return full constructed text unchanged.

### 4.3 Transformer stub contract

Each block exports `transformXSection(built: SectionBuildResult): SectionBuildResult`.

| Block | Phase 1 transform |
|-------|-------------------|
| TenantSection | **Stub** — pass-through |
| RealTimeDetails | **Stub** — pass-through |
| LongTermContext | **Stub** — pass-through |
| ShortTermContext | **Rules-based** — structure as recent state + next actions (§7.2) |
| AgentKnowledge | **Rules-based** — format KG payload into labeled sections (§7.3) |
| UserSection (orchestrator) | **Stub** — concatenate sub-blocks; aggregate sizing |

Future phases may replace stubs with summarization and trim pipelines without changing the public `build*` / `transform*` API.

### 4.4 Token estimation

Phase 1: `estimatedTokens = Math.ceil(text.length / 4)`.  
Also record `wordCount = text.split(/\s+/).filter(Boolean).length` for logs and dashboards.

---

## 5. System & Guardrails — sizing report only

The prompt builder stays as-is. Add a thin reporting layer:

**File:** `apps/askable/src/prompts/report-system-sizing.ts`

```ts
export function reportSystemPromptSizing(context: AgentPromptContext): SystemSizingReport;
```

**Behavior:**

1. Build sub-sections individually (same functions `buildSystemSection` uses):
   - `buildSystemPrinciples`, `buildVoiceAgentGuidelines`, `buildToolCallBehaviors`, `buildAgentValues`, optional `buildCompliance`.
2. Build `buildGuardrails()` separately.
3. Measure each + combined:
   - **System body** (items 1–5): warn if `> 5_500` tokens.
   - **Guardrails**: warn if `> 1_500` tokens.
4. Return `SystemSizingReport` with per-sub-section counts; log warnings via shared logger.

**No mutation** of prompt strings. Call sites (WS connect, widget session) may invoke after `buildSystemSection()` for observability.

---

## 6. Module layout

```text
packages/lib/src/gentic/user-section/          # pure build/transform/size (no I/O)
├── index.ts
├── types.ts                                   # SectionBuildResult, budgets, warnings
├── sizing-config.ts                           # default budgets (§8)
├── sizing-report.ts                           # measure + warn helper
├── build-user-section.ts                      # orchestrator
│
├── tenant/
│   ├── build-tenant-section.ts
│   └── transform-tenant-section.ts            # stub
│
├── realtime/
│   ├── build-realtime-section.ts              # general block
│   ├── build-industry-realtime.ts             # stub + config hook
│   └── transform-realtime-section.ts          # stub
│
└── context/
    ├── build-context-section.ts               # composes c.1–c.3
    ├── long-term/
    │   ├── build-long-term-context.ts
    │   └── transform-long-term-context.ts     # stub
    ├── short-term/
    │   ├── build-short-term-context.ts
    │   └── transform-short-term-context.ts    # rules-based (§7.2)
    └── agent-knowledge/
        ├── build-agent-knowledge.ts
        └── transform-agent-knowledge.ts       # rules-based (§7.3)

apps/askable/src/lib/user-section/             # data retrieval + session wiring
├── fetch-tenant-section.ts                    # DB handlers (§6.1)
├── fetch-realtime-section.ts
├── fetch-long-term-context.ts                 # AgentMem (§6.3)
├── fetch-short-term-context.ts                # AgentMem + workflow state
├── fetch-agent-knowledge.ts                 # KG query (§6.4)
├── build-agent-session-user-section.ts        # P1X-6d orchestrator
└── adapters/
    ├── agent-mem-client.ts
    └── kg-query-client.ts
```

**Rationale:** `packages/lib` holds testable construction and transform logic; `apps/askable` owns Prisma/HTTP fetches and passes normalized DTOs into builders.

---

## 7. User Section blocks

### 7.1 Tenant Section

**Purpose:** Tenant and agent configuration the model needs for this session — brand, business details, role/persona overlays, language instructions, optional e-commerce capabilities. Mirrors parent design **TenantSection** / `[AGENT_CONTEXT]`.

**Construction (`build-tenant-section.ts`):**

```ts
export interface TenantSectionInput {
  tenantId: string;
  agentId: string;
  /** Pre-fetched from DB by apps/askable handler */
  agentConfig: {
    businessContext?: string;
    rolePersona?: string;
    languageInstructions?: string;
    toolBehaviors?: string;
    eCommerceCapabilities?: string;
  };
}

export function buildTenantSection(input: TenantSectionInput): SectionBuildResult;
```

**Data retrieval (`fetch-tenant-section.ts`):**

- Load `askbAgent` (+ related tenant/website config) by `tenantId` + `agentId`.
- Map `configuration` JSON → `TenantSectionInput.agentConfig`:
  - **BusinessContext** — brand name, services, website copy fields (existing agent context sources).
  - **RolePersona** — role, agent type, persona tags, voice/TTS alignment from config.
  - **LangInstrns** — `getLanguageInstruction(languageCode)` output + locale overlays.
  - **ToolBehaviors** — optional e-commerce / industry capability blocks from config flags.
- If no agent row: emit `[TENANT_SECTION: agent configuration unavailable.]` stub (empty-section warning, no hallucination).

**Sizing:** Contributes to **Tenant + RealTime 800** shared pool; no separate sub-cap.

**Transform:** `transformTenantSection` — **stub** (pass-through).

---

### 7.2 Real Time Details

**Purpose:** Current date, time, timezone, day — plus optional industry/business timely updates.

**Construction (`build-realtime-section.ts`):**

```ts
export interface RealTimeSectionInput {
  now: Date;
  timezone?: string;           // default: agent/tenant timezone or UTC
  industry?: string;           // from AgentPromptContext
  industryRealtime?: string;   // pre-fetched; empty in Phase 1 stub
}

export function buildRealTimeSection(input: RealTimeSectionInput): SectionBuildResult;
```

**General block** — port logic from existing `getRealTimeDetails()` in `system-prompt.ts`:

```text
[REAL_TIME_DETAILS]
- Date: YYYY-MM-DD (DayOfWeek)
- Time: HH:MM:SS (Timezone)
- ISO: ...
```

**Industry block (`build-industry-realtime.ts`) — Phase 1 stub:**

```ts
export interface IndustryRealtimeConfig {
  enabled: boolean;
  /** Future: agentic search + summary query endpoints */
  searchQueryTemplate?: string;
  summaryQueryTemplate?: string;
}

export function buildIndustryRealTimeBlock(
  input: RealTimeSectionInput,
  config: IndustryRealtimeConfig,
): string;
```

- Default: `enabled: false` → emit `[INDUSTRY_REAL_TIME: not configured.]`.
- When enabled (future): run configured KG/agentic queries for seasonal offers, regulatory dates, industry events; append summarized bullet list.
- Interface is **configurable per agent** via `configuration.realtime.industry` on agent config.

**Sizing:** Contributes to **Tenant + RealTime 800** shared pool.

**Transform:** `transformRealTimeSection` — **stub** (pass-through).

---

### 7.3 Context Section

Composed of three sub-blocks. Orchestrator `build-context-section.ts` concatenates with markers and rolls up sizing.

```text
[CONTEXT_SECTION]

[LONG_TERM_CONTEXT]
...

[SHORT_TERM_CONTEXT]
...

[AGENT_KNOWLEDGE]
...
```

#### c.1 LongTerm Context (Agent Mem — budget 1,500 tokens)

**Purpose:** Stable picture of **who this user is** — preferences, facts, and distilled summaries of the **last five conversations**.

**Data retrieval (`fetch-long-term-context.ts`):**

- AgentMem session-init profile (**P1X-8**), spaces:
  - `profile:preferences` — user preferences.
  - `conversation:distilled` — per-conversation summaries (fetch **most recent 5** by `updatedAt`).
  - Stable facts from profile / outcomes nodes tagged as long-lived.
- Strip raw `raw_turn` payloads; never inject full transcripts here.

**Construction (`build-long-term-context.ts`):**

```ts
export interface LongTermContextInput {
  userId: string;
  tenantId: string;
  userSummary?: string;              // optional one-line user profile summary
  conversationSummaries: Array<{     // max 5, newest first
    conversationId: string;
    endedAt?: string;
    summary: string;
  }>;
  stableFacts: Array<{
    id: string;
    text: string;
    importance?: 'high' | 'normal';
  }>;
}

export function buildLongTermContext(input: LongTermContextInput): SectionBuildResult;
```

**Output structure:**

```text
[LONG_TERM_CONTEXT]

User summary:
- ...

Stable facts and preferences:
- ...

Recent conversations (last 5):
1. [2026-06-01] ...
2. ...
```

**Sizing:** `budgetTokens: 1_200` (Agent Mem allocation — LongTerm + ShortTerm share this pool). Warn if overflow; do not trim.

**Transform:** `transformLongTermContext` — **stub** (pass-through).

---

#### c.2 ShortTerm Context (Agent Mem — within 1,500 Mem budget)

**Purpose:** **Current workflow execution state** — active workflow instance, pending steps, last tool results relevant to this session.

**Data retrieval (`fetch-short-term-context.ts`):**

- AgentMem space `session:short-term` for current session.
- Workflow Manager instance status when **`sessionId`** maps to an active workflow (**P1X-9** integration point).
- Optional: outstanding questions / micro-steps from distilled session nodes.

**Construction (`build-short-term-context.ts`):**

```ts
export interface ShortTermContextInput {
  sessionId: string;
  workflowState?: {
    workflowName: string;
    instanceId: string;
    status: string;
    currentStep?: string;
    pendingActions: string[];
    lastUpdatedAt: string;
  };
  sessionNotes: Array<{
    id: string;
    text: string;
    updatedAt: string;
  }>;
}

export function buildShortTermContext(input: ShortTermContextInput): SectionBuildResult;
```

**Transform (`transform-short-term-context.ts`) — rules-based (only active transformer besides Agent Knowledge):**

Reorder and label content for agent consumption **without dropping fields**:

1. Sort `sessionNotes` by `updatedAt` descending.
2. Emit fixed template:

```text
[SHORT_TERM_CONTEXT]

Most recent state:
- <latest session note or workflow status line>

Active workflow:
- Name: ...
- Status: ...
- Current step: ...
- Pending: ...

What the agent should do next:
- <derived from pendingActions[0..n] or explicit next-step field>
- If no workflow: "Respond to the user's current request using available tools."
```

3. Re-measure tokens; warn if combined LongTerm + ShortTerm exceeds **1,200** Mem budget (subsection warning).

**Sizing:** Shares **Agent Mem 1,200** with LongTerm; report both sub-block overflows and combined Mem overflow.

---

#### c.3 Agent Knowledge (KG — budget 2,000 tokens)

**Purpose:** Business, product, and service knowledge retrieved from the **Knowledge Graph** for this tenant/agent — not user-specific Mem content.

**Data retrieval (`fetch-agent-knowledge.ts`):**

- KG session-init query (**P1X-7**): `queryMode: initial_prompt_context`.
- Returns regional digests: `community_summary`, optional `regional_learnings`, product/service region snippets scoped to agent profile.
- Normalized to typed blocks before build.

**Construction (`build-agent-knowledge.ts`):**

```ts
export interface AgentKnowledgeInput {
  tenantId: string;
  agentId: string;
  regions: Array<{
    regionId: string;
    title: string;
    category?: 'business' | 'products' | 'services' | 'policies' | 'other';
    content: string;
    sourceRefs?: string[];
  }>;
}

export function buildAgentKnowledge(input: AgentKnowledgeInput): SectionBuildResult;
```

**Transform (`transform-agent-knowledge.ts`) — rules-based formatting:**

1. Group regions by `category` (default `other`).
2. Emit labeled sections:

```text
[AGENT_KNOWLEDGE]

About the business:
- ...

Products:
- ...

Services:
- ...

Policies and other:
- ...
```

3. Within each group, sort by `title`; prefix bullets with region title when content is long.
4. Re-measure; warn if `> 2_000` tokens.

**Sizing:** `budgetTokens: 2_000`. Warn only; no truncation.

---

### 7.4 User Section orchestrator

**File:** `build-user-section.ts`

```ts
export interface UserSectionInput {
  tenant: TenantSectionInput;
  realtime: RealTimeSectionInput;
  context: {
    longTerm: LongTermContextInput;
    shortTerm: ShortTermContextInput;
    agentKnowledge: AgentKnowledgeInput;
  };
  sizing?: UserSectionSizingConfig;
}

export interface UserSectionBuildResult {
  text: string;                    // full [USER_SECTION] markdown
  blocks: SectionBuildResult[];
  estimatedTokens: number;
  budgetTokens: number;            // 4000
  warnings: SectionWarning[];
}

export function buildUserSection(input: UserSectionInput): UserSectionBuildResult;

export function transformUserSection(
  built: UserSectionBuildResult,
): UserSectionBuildResult;         // Phase 1: run sub-transformers; stub at orchestrator level
```

**Assembly order:**

1. `[USER_SECTION]` header  
2. TenantSection  
3. RealTimeDetails  
4. ContextSection (LongTerm → ShortTerm → AgentKnowledge)  
5. Aggregate token count; warn if total `> 4_000`

---

## 8. Sizing configuration

```ts
// packages/lib/src/gentic/user-section/sizing-config.ts

export interface UserSectionSizingConfig {
  userSectionMaxTokens: number;           // 4000
  tenantRealTimeMaxTokens: number;        // 800  — Tenant + RealTime combined
  agentKnowledgeMaxTokens: number;        // 2000  — KG
  agentMemMaxTokens: number;              // 1200  — LongTerm + ShortTerm combined
}

export interface SystemPromptSizingConfig {
  systemSectionMaxTokens: number;         // 5500  — excluding guardrails
  guardrailsMaxTokens: number;            // 1500
}

export const DEFAULT_USER_SECTION_SIZING: UserSectionSizingConfig = {
  userSectionMaxTokens: 4_000,
  tenantRealTimeMaxTokens: 800,
  agentKnowledgeMaxTokens: 2_000,
  agentMemMaxTokens: 1_200,
};

export const DEFAULT_SYSTEM_SIZING: SystemPromptSizingConfig = {
  systemSectionMaxTokens: 5_500,
  guardrailsMaxTokens: 1_500,
};
```

**Budget relationship:**

| Check | When warned |
|-------|-------------|
| System body | System principles + voice + tools + values + compliance `> 5,500` |
| Guardrails | `[GUARDRAILS]` block `> 1,500` |
| Tenant + RealTime | Combined TenantSection + RealTimeDetails `> 800` |
| Agent Knowledge | AgentKnowledge block `> 2,000` |
| Agent Mem | LongTerm + ShortTerm combined `> 1,200` |
| User Section | Full user assembly `> 4,000` |

Warnings are **independent** — a session may log multiple subsection warnings plus a top-level User Section warning.

---

## 9. Observability

### 9.1 Warning log format

```ts
logger.warn('user_section.sizing.overflow', {
  sectionId: 'agent_knowledge',
  estimatedTokens: 2340,
  budgetTokens: 2000,
  overflowTokens: 340,
  tenantId,
  agentId,
  sessionId,
});
```

System sizing:

```ts
logger.warn('system_prompt.sizing.overflow', {
  sectionId: 'guardrails' | 'system_body',
  estimatedTokens,
  budgetTokens,
  overflowTokens,
  tenantId,
  agentId,
});
```

### 9.2 Build metadata (returned to callers)

```ts
interface UserSectionBuildMetadata {
  blocks: Array<{
    sectionId: string;
    wordCount: number;
    estimatedTokens: number;
    budgetTokens: number;
    overflowTokens: number;
  }>;
  totalEstimatedTokens: number;
  warningCount: number;
  durationMs: number;
}
```

Retain existing metric: `voice_agent_mem.setup.context_ms`.

---

## 10. Session-init pipeline

```text
  Session create (tenantId, agentId, userId, sessionId)
           │
           ├─ buildSystemSection(context)          [existing — unchanged]
           ├─ reportSystemPromptSizing(context)     [new — warn only]
           │
           ├─ parallel fetch ──► fetch-tenant-section (DB)
           ├─ parallel fetch ──► fetch-long-term-context (AgentMem)
           ├─ parallel fetch ──► fetch-short-term-context (AgentMem + WM)
           ├─ parallel fetch ──► fetch-agent-knowledge (KG)
           │
           ▼
  buildUserSection({ tenant, realtime, context })
           │
           ▼
  transformUserSection(result)
    · transformShortTermContext      [rules]
    · transformAgentKnowledge        [rules]
    · other blocks                   [stub pass-through]
           │
           ▼
  Attach to WS session / voice proxy prompt assembly
```

**File:** `apps/askable/src/lib/user-section/build-agent-session-user-section.ts`

---

## 11. Integration points

| Consumer | Change |
|----------|--------|
| `buildFullSystemPrompt` | Gradually delegate User Section to `buildUserSection`; keep Task/Conversation blocks inline until migrated |
| WS server / Exotel / widget session | Call session orchestrator; merge `[USER_SECTION]` from builder output |
| **P1X-7** | `fetch-agent-knowledge` → KG `initial_prompt_context` |
| **P1X-8** | `fetch-long-term-context` + `fetch-short-term-context` → AgentMem session profile |

---

## 12. Testing strategy

| Test | Assert |
|------|--------|
| Sizing report | Mock oversized guardrails text → `SECTION_OVERFLOW` warning; prompt unchanged |
| Tenant build | DB fixture → expected markers; empty config → stub, `EMPTY_SECTION` |
| LongTerm build | Five conversation cap; stable facts rendered |
| ShortTerm transform | Workflow pending actions → "What the agent should do next" bullets |
| Agent Knowledge transform | Regions grouped by category; overflow warning when `> 2000` tokens |
| User orchestrator | Sum of blocks matches total; User overflow warning when `> 3500` |
| No trim | Overflow fixtures still return full text length |

---

## 13. Implementation phases

| Phase | Deliverable | Build plan |
|-------|-------------|------------|
| **1** | `types`, `sizing-config`, `sizing-report`, system sizing reporter | P1X-6a |
| **2** | Tenant + RealTime builders + Askable fetch handlers | P1X-6b |
| **3** | Context sub-builders + ShortTerm / AgentKnowledge transforms | P1X-6b, P1X-7, P1X-8 |
| **4** | `buildUserSection` orchestrator + session wiring | P1X-6d, P1X-6e |

Transform stubs for Tenant, RealTime, LongTerm remain until a future **resize/summarize** design is approved.

---

## 14. Future work (explicitly deferred)

- Lossy resize and LLM summarization when over budget.
- Industry real-time agentic search + summary queries.
- Task, Conversation, QueryContext blocks in user-section module.
- Exact token counting (tiktoken) behind `TokenEstimator` interface.
- Channel-specific budget presets (phone vs website).

---

## 15. References

- [feature-as-ws-system-prompts-design.md §7](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) — User Section structure
- [feature-as-ws-system-prompts-design.md §10](../../../../rlse/v0.3.0/design-docs/feature-as-ws-system-prompts-design.md) — context builder pipeline
- [Askable-Agent-Mem-Design-Specification.md](./Askable-Agent-Mem-Design-Specification.md) — Mem spaces, session profile
- [Askable-Knowledge-Graph-Design-Specification.md](./Askable-Knowledge-Graph-Design-Specification.md) — session-init KG queries
- `apps/askable/src/prompts/builder.ts` — existing System Section builder

---

*Review focus: §7 block definitions, §8 budget table, Phase 1 warn-only overflow policy, and ShortTerm / AgentKnowledge transform rules.*
