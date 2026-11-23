import type { AppTier } from '@/lib/constants';
import type { StudioAnswerRecord, StudioProjectRecord } from '@/lib/db/types';

function answersBlock(answers: StudioAnswerRecord[]): string {
  if (answers.length === 0) return '(no answers)';
  return answers
    .map((a) => {
      const choices =
        a.choiceIds?.length > 0 ? a.choiceIds.join(', ') : a.choiceId ?? 'other';
      return `- ${a.questionId}: choices=[${choices}] text=${a.freeText ?? ''}`;
    })
    .join('\n');
}

function agentNativeRequirements(tier: AppTier): string {
  return `
## Agent-native product requirements (mandatory)

This app is **agent-native**. Artifacts and implementation MUST define:

1. **Agents** — named agents with roles, system prompts, and enabled capabilities
2. **Knowledge sources** — collections / crawl / uploads each agent may query
3. **Tools** — HTTP/MCP/domain tools each agent may call (with tenancy)
4. **Workflow specs** — durable workflow definitions (steps, triggers, human-in-the-loop)

Tier: **${tier}**
- MVP: 1 primary agent, 1 knowledge collection, 2–4 tools, 1 sample workflow
- Startup: multi-tenant agents, multiple knowledge sources, tool catalog, scheduled + event workflows
- Enterprise: SSO/RBAC on agents/tools, audit of tool calls, governed knowledge, SLA-oriented workflows

Output files should include machine-readable specs under:
- \`docs/agents/agents.spec.json\`
- \`docs/knowledge/knowledge.spec.json\`
- \`docs/tools/tools.spec.json\`
- \`docs/workflows/workflows.spec.json\`
alongside markdown docs.
`.trim();
}

export function buildPrdPrompt(project: StudioProjectRecord, answers: StudioAnswerRecord[]): string {
  return `
You are researching and drafting a PRD for an **agent-native** Gentic product.

# Idea
Title: ${project.title}
Pitch: ${project.pitch}
Tier: ${project.tier}
Slug: ${project.slug}
Postgres schema (dedicated): ${project.pgSchema}

# Intake answers
${answersBlock(answers)}

Use these answers to thoroughly specify agents, knowledge sources, tools, and workflows.
If an answer is incomplete, call out open questions in the PRD Risks section — do not invent enterprise policy.

${agentNativeRequirements(project.tier)}

# Deliverable
Write \`docs/product/PRD.md\` with sections:
1. Problem & users
2. Agent map (primary + supporting agents)
3. Knowledge sources
4. Tools & integrations
5. Workflows
6. In-scope / out-of-scope
7. MVP cut
8. Risks
9. Success metrics

Also write stub JSON specs under docs/agents, docs/knowledge, docs/tools, docs/workflows as listed above.
Open a PR if possible. Do not invent secrets.
`.trim();
}

export function buildArchitecturePrompt(
  project: StudioProjectRecord,
  answers: StudioAnswerRecord[],
): string {
  return `
Draft a comprehensive architecture spec for this agent-native app.

# Context
Title: ${project.title}
Tier: ${project.tier}
Slug: ${project.slug}
Repo: ${project.githubRepo ?? `gentic-ai/${project.slug}`}
Dedicated Prisma schema: ${project.pgSchema}
Shared Gentic Postgres + platform thin client preferred.

# Intake
${answersBlock(answers)}

${agentNativeRequirements(project.tier)}

# Deliverable
Write \`docs/architecture/${project.title.replace(/\s+/g, '-')}-Architecture.md\` covering:
- System context (Studio, Cursor Cloud Agents, Askable platform APIs: agent/memory/workflow/knowledge/db)
- Agent runtime wiring (how agents bind knowledge + tools + workflows)
- Data model in schema \`${project.pgSchema}\` (tenantId + userId on every table)
- Auth / tenancy (${project.tier} depth)
- Observability
- Explicit **Shared DB contract** section (never use public/gentic_starter/askable schemas)

Update AGENTS.md with agent-native + schema rules.
`.trim();
}

export function buildDbContractPrompt(project: StudioProjectRecord): string {
  return `
Produce \`docs/architecture/DB-Contract.md\` for schema \`${project.pgSchema}\`.

Rules:
- Shared Gentic Postgres; app owns ONLY schema \`${project.pgSchema}\`
- Prefer \`STARTER_DB_MODE=platform\` + GENTIC_PLATFORM_* env from Studio
- All tables: tenantId + userId
- Document how agent/session/memory metadata is stored vs platform services
- Forbidden schemas: public, gentic_starter, gentic_studio, askable reserved

## Platform auth tables (mandatory — login will break if wrong)

When \`STARTER_DB_MODE=platform\`, Askable \`/api/platform/db/ops\` only accepts these **logical** table names for auth/items (they map to physical \`users\` / \`sessions\` / \`items\` in \`${project.pgSchema}\`):

- \`starter-users\` (alias: \`users\`) — **never** invent product-prefixed names like \`crm-users\` or \`${project.slug}-users\`
- \`starter-sessions\` (alias: \`sessions\`)
- \`starter-items\` (alias: \`items\`)

Keep \`src/lib/platform/platform-db-service.ts\` on \`starter-users\` | \`starter-sessions\` | \`starter-items\` (as in gentic-starter). Prisma \`@@map\` may still use physical \`users\`/\`sessions\`/\`items\`.

Also append a short "Database" section to AGENTS.md if missing.
`.trim();
}

export function buildBuildPlanPrompt(project: StudioProjectRecord): string {
  return `
Create a build plan for agent-native delivery of "${project.title}" (${project.tier}).

Write BOTH:
1. \`docs/progress/build-plan.md\` — markdown table: TaskKey | Title | OwnerAgent | Status
2. \`docs/progress/build-plan.json\` — JSON array: [{ "taskKey", "title", "ownerAgent", "status" }]

Mandatory task groups (adapt names to the product):
- agents-spec / knowledge-spec / tools-spec / workflows-spec
- auth-tenancy / prisma-schema
- agent-runtime-ui
- platform-wiring (agent, knowledge, workflow, memory APIs)
- design-docs / test-specs per major feature

Initial status for all: pending
`.trim();
}

export function buildDesignDocsPrompt(project: StudioProjectRecord): string {
  return `
For each major feature in docs/progress/build-plan.json, draft a design doc under docs/design-docs/
using the starter feature-design-doc structure.

Prioritize agent-native features: agent runtime, knowledge binding, tool registry, workflow runner.
Update build-plan.json statuses for design-doc tasks to done when finished.
`.trim();
}

export function buildTestSpecsPrompt(project: StudioProjectRecord): string {
  return `
For each major feature with a design doc, draft test specs under docs/testing/
covering unit, integration, and e2e for agent/knowledge/tool/workflow behavior.
Update build-plan.json accordingly.
App: ${project.title} (${project.tier})
`.trim();
}

/** Launch Cloud Agent to implement the product from docs + specs. */
export function buildImplementPrompt(project: StudioProjectRecord): string {
  return `
You are a Cursor Cloud Agent implementing an **agent-native** Gentic app.

# Product
Title: ${project.title}
Pitch: ${project.pitch}
Tier: ${project.tier}
Slug / tenant: ${project.slug}
Dedicated Prisma schema: ${project.pgSchema}
Repo: ${project.githubRepo ?? `gentic-ai/${project.slug}`}

${agentNativeRequirements(project.tier)}

# Read first (repo already has these from Studio)
1. \`AGENTS.md\` — follow coding standards strictly
2. \`docs/product/PRD.md\`
3. \`docs/architecture/*\` including DB-Contract
4. \`docs/progress/build-plan.json\` and \`build-plan.md\`
5. \`docs/design-docs/*\`
6. \`docs/testing/*\` test specs
7. Machine-readable specs:
   - \`docs/agents/agents.spec.json\`
   - \`docs/knowledge/knowledge.spec.json\`
   - \`docs/tools/tools.spec.json\`
   - \`docs/workflows/workflows.spec.json\`

# Implementation goals
Implement the MVP slice end-to-end in this repo (forked from gentic-starter):

1. **Schema** — rename/migrate Prisma from \`gentic_starter\` to \`${project.pgSchema}\`; add domain tables with \`tenantId\` + \`userId\` per DB contract; keep migrations under \`prisma/migrations\` and ensure \`npm run db:migrate\` applies them cleanly. In \`prisma/schema.prisma\`, comments must use Prisma \`//\` only — **never** SQL \`--\` after attributes (e.g. \`@@schema("…") -- pragma…\` fails \`prisma validate\` with "not a valid field or attribute definition"). Put allowlist pragmas on their own \`//\` line or after the attribute as \`// pragma: allowlist secret\`.
2. **CMS / shell** — product copy, nav, and pages for the product UX described in the PRD (keep modular UI patterns). Login demo hint must use tenant \`${project.slug}\`, email \`demo@gentic.in\`, password \`demo-password\`.
   - **Public marketing homepage (required):** Keep \`/\` public (in middleware \`PUBLIC_PATHS\`). Put the authenticated product overview at \`/app\` (not \`/\`). Nav overview path must be \`/app\`. After login, default \`next\` is \`/app\`. **Auth redirects (critical):** \`src/app/login/page.tsx\` must \`redirect('/app')\` when a session already exists — **never** \`redirect('/')\` (that makes Log in appear to bounce straight back to the marketing homepage). Marketing CTAs must use \`/login?next=/app\` (not bare \`/login\`, not \`/signup\`, not \`next=/\`). Render LaunchOS/Studio homepage copy on the public \`/\` marketing page via the starter marketing templates (\`src/components/marketing/*\` + \`loadHomepageCopy()\`); do **not** redirect unauthenticated visitors from \`/\` to \`/login\`. Keep approved copy in **both** \`docs/product/homepage-copy.json\` (source of truth) and \`public/homepage-copy.json\` (required for Vercel — \`docs/\` alone is not enough at runtime). Reuse section kinds already supported (\`hero\`, \`problem\`, \`solution\`, \`features\`, \`proof\`, \`audience\`, \`onboarding\`, \`faq\`, \`final_cta\`) — keep the AppBar (Log in + primary CTA), gradient hero with \`HeroVisual\`, a single final CTA section, and the footer link **Build with Gentic AI**. Prefer editing CMS / homepage-copy.json over inventing one-off landing layouts.
3. **Platform wiring** — use \`STARTER_DB_MODE=platform\` + \`GENTIC_PLATFORM_*\` env (already injected); wire agent, knowledge, workflow, memory, db clients as needed
4. **Platform auth table names (critical)** — Askable platform db/ops allow-list is fixed. In \`src/lib/platform/platform-db-service.ts\` (and any platform client calls) you MUST keep logical table names:
   - \`starter-users\` / \`starter-sessions\` / \`starter-items\`
   - Short aliases \`users\` / \`sessions\` / \`items\` are also OK
   - **Do NOT** rename to product-prefixed names (\`crm-users\`, \`${project.slug}-users\`, \`finance-users\`, etc.). That makes login always return "Invalid tenant, email, or password" even when the row exists in \`${project.pgSchema}.users\`.
   - Physical Prisma models in schema \`${project.pgSchema}\` should \`@@map("users")\` / \`sessions\` / \`items\` (starter shape). Domain tables are separate.
5. **Agent runtime UI** — chat / copilot surface bound to primary agent from agents.spec.json
6. **Domain features** — implement pending build-plan tasks marked for ownerAgent \`impl\` (and related)
7. **Demo login seed (required before finish)** — after migrate succeeds, seed the platform demo operator so Vercel login works without a manual seed step:
   - Tenant id: \`${project.slug}\`
   - Email: \`demo@gentic.in\`
   - Password: \`demo-password\` (or \`STARTER_DEMO_PASSWORD\` if set)
   - **Password hashing (critical — do not reinvent):**
     - **Import and call** \`hashPassword\` from \`src/lib/auth/password.ts\` (same helper \`verifyPassword\` / login use).
     - Prefer \`prisma/seed.ts\` or a small script that does \`import { hashPassword } from '../src/lib/auth/password'\` (or the equivalent path) — **never** copy-paste a parallel \`scryptSync\` helper.
     - Wrong pattern (breaks login): \`const salt = randomBytes(16); scryptSync(password, salt, 64)\` then store \`salt.toString('hex')\` — that hashes with a **Buffer** salt while login verifies with a **hex-string** salt.
     - Correct pattern (matches \`password.ts\`): \`const salt = randomBytes(16).toString('hex'); scryptSync(password, salt, 64)\` → store \`\${salt}:\${hashHex}\`, or simply \`hashPassword(password)\`.
   - Prefer calling Askable with the injected \`GENTIC_PLATFORM_BASE_URL\` + \`GENTIC_PLATFORM_ACCESS_TOKEN\`:
     1. \`POST /api/platform/db/bootstrap\` (creates users/sessions/items in \`${project.pgSchema}\` if missing)
     2. \`POST /api/platform/db/ops\` with \`{ "operation":"create", "table":"starter-users", "data":{ "email":"demo@gentic.in", "name":"Demo User", "passwordHash": hashPassword("demo-password"), "role":"admin" } }\` (if user exists, \`update\` by \`where.email\` to reset the password hash using the same \`hashPassword\`)
   - After seeding, verify with a \`read\` on \`starter-users\` where \`email=demo@gentic.in\`, and ideally exercise \`verifyPassword('demo-password', storedHash)\` (or a one-line script using \`password.ts\`) so a mismatched hash cannot ship.
   - Also keep \`ensureDemoUser()\` on sign-in working with \`starter-users\` so first login self-heals when possible (it already uses \`hashPassword\` — do not change that path to a custom hasher).
   - Document the demo credentials in CMS login hint and README
8. **Tests** — add/update unit + integration (+ e2e stubs) for new behavior
9. **Progress** — update \`docs/progress/build-plan.json\` task statuses, \`progress.md\`, and \`CHANGELOG.md\`

# Mandatory quality gate (do this before you finish — **before any deployment**)
Studio / Vercel deploy assumes the dedicated Postgres schema already has migrations applied **and** a demo user exists for platform login.
**Do not open/merge a PR, and do not tell operators to publish/deploy, until these pass:**

1. \`npm install\` — postinstall runs \`db:generate\`. If \`DIRECT_URL\` is unset, scripts must default it to \`DATABASE_URL\` (see \`scripts/prisma-migrate.mjs\` / generate).
2. \`npm run db:migrate\` — **required before deployment**. Runs \`prisma migrate deploy\` against schema \`${project.pgSchema}\`. Studio injects \`DATABASE_URL\` and \`DIRECT_URL\` into this agent (DIRECT defaults to DATABASE_URL). If migrate fails (P1012 missing env, connection, or migration SQL), fix it — do **not** skip and ship.
3. **Seed demo user** — bootstrap + create/update \`demo@gentic.in\` via platform db/ops (\`starter-users\`) using **\`hashPassword\` from \`src/lib/auth/password.ts\` only** (no custom scrypt). Verify with a \`read\` on \`starter-users\` where \`email=demo@gentic.in\`, confirm the stored hash verifies with \`verifyPassword('demo-password', …)\`, then run \`npm run auth:verify-demo\` (or \`npx tsx scripts/verify-demo-login.ts\`).
4. \`npm run typecheck\` — zero TypeScript errors
5. \`npm run lint\` — zero errors (warnings that fail CI / Next build must be fixed; prefer fixing unused vars rather than disabling rules)
6. \`npm run build\` — **must succeed** (Next.js production build). This is the same command Vercel runs.

Order matters: **migrate → seed demo user → typecheck/lint → build**. A green build without migrate + demo seed is not done — Vercel login will fail.

Fix CMS/id mismatches (e.g. \`starterIds.*.foo\` must exist on the typed CMS object), unused imports/vars, and broken imports before declaring done.
If this app was scaffolded from gentic-starter as a **standalone** repo (not inside the Gentic monorepo), ensure \`next.config.mjs\` does **not** set \`outputFileTracingRoot\` to \`../../\` unconditionally — that breaks Vercel with \`/vercel/path0/vercel/path0/.next/...\`. Detect monorepo vs standalone (or use project root).
If \`db:migrate\`, demo seed, or \`build\` fails, keep iterating until all pass — migrations + demo login + production build are part of the implement (Build app) stage, not optional polish.

# Constraints
- Do not invent secrets; use env vars only
- Never write to forbidden schemas (public, gentic_starter, gentic_studio, askable)
- Never invent platform logical table names outside the starter allow-list
- Prefer small focused commits / one PR with a clear summary
- If blocked, document open questions in the PR description — do not invent enterprise policy
- Do **not** tell operators to deploy until \`npm run db:migrate\`, demo user seed, **and** \`npm run build\` are all green

Open a PR when a meaningful vertical slice is ready **and** migrate + demo seed + build succeed.
`.trim();
}

export type RsiFeaturePromptItem = {
  featureKey: string;
  title: string;
  description: string;
};

export function buildRsiFeatureBacklogPrompt(project: StudioProjectRecord): string {
  return `
You are planning Recursive Self Improvement for **${project.title}** (\`${project.slug}\`).

# Product
Pitch: ${project.pitch}
Tier: ${project.tier}
Schema: \`${project.pgSchema}\`

# Task
Propose a backlog of **12–20** concrete future product features that would meaningfully improve this agent-native app over successive daily releases.

Return **only** a JSON array (no markdown fences) of objects:
[
  {
    "featureKey": "kebab-case-id",
    "title": "Short title",
    "description": "1–3 sentences: user value + implementation sketch",
    "priority": 1
  }
]

Rules:
- Features must fit an agent-native product (agents, knowledge, tools, workflows, domain UX).
- Prefer shippable vertical slices (not vague "improve performance").
- priority: higher number = sooner (1–100).
- Do not include already-shipped MVP login/scaffold basics unless extending them.
`.trim();
}

export function buildRsiReleasePrompt(input: {
  project: StudioProjectRecord;
  version: number;
  features: RsiFeaturePromptItem[];
  releaseDocPath: string;
}): string {
  const featureList = input.features
    .map(
      (f, i) =>
        `${i + 1}. **${f.title}** (\`${f.featureKey}\`)\n   ${f.description || '(no description)'}`,
    )
    .join('\n');

  return `
You are running **Recursive Self Improvement release v${input.version}** for **${input.project.title}** (\`${input.project.slug}\`).

# Product
Pitch: ${input.project.pitch}
Tier: ${input.project.tier}
Schema: \`${input.project.pgSchema}\`
Repo should already be a published agent-native app (gentic-starter lineage).

# Features in this release (implement all of these)
${featureList}

# Software development steps (mandatory — follow in order)
Treat this like the Studio build pipeline for an incremental release:

1. **Design docs** — write/update \`docs/design-docs/\` for each feature (scope, UX, data, agents/tools/workflows impact).
2. **Test specs** — write/update \`docs/testing/\` with unit, integration, and e2e cases that must pass for this release.
3. **Implement** — ship the features in code (Prisma/\`${input.project.pgSchema}\` if needed, CMS, UI, platform wiring). Keep platform auth tables as \`starter-users\` / \`starter-sessions\` / \`starter-items\` (never product-prefixed).
4. **Release doc** — create/update \`${input.releaseDocPath}\` with:
   - Purpose of release v${input.version}
   - List of features included (keys + titles)
   - Release criteria (what "done" means)
   - Tests that must pass before merge/publish
   - Risks / rollback notes
5. **Quality gate** — **do not open or finish the PR until every step below passes locally** (Vercel runs the same \`npm run build\` on merge):
   - \`npm install\` (postinstall runs \`db:generate\`)
   - \`npm run db:migrate\` if schema changed
   - \`npm run typecheck\` — zero TypeScript errors (missing imports like calling \`seedDemoDomainData\` without an import will fail here and on Vercel)
   - \`npm run lint\` — zero errors
   - \`npm run build\` — **must succeed** (Next.js production build; same command Vercel uses)
   - Update \`docs/progress/CHANGELOG.md\` and \`docs/progress/progress.md\`
   - In the PR description, paste a short summary that typecheck, lint, and build all passed

   Order: **migrate (if needed) → typecheck → lint → build**. If any step fails, fix and re-run — do not declare done.

# Constraints
- One focused PR for this release
- Do not invent secrets; use existing env
- Never write outside schema \`${input.project.pgSchema}\` for app tables
- Prefer additive, backwards-compatible changes for a live published app
- Every function/type you reference must be imported or defined — no unresolved symbols
- Do **not** merge or ask operators to publish until \`npm run build\` is green

Open a PR only when design + tests + implementation + release doc + quality gate are complete **and build succeeded**.
`.trim();
}

export function buildReleaseDocMarkdown(input: {
  project: StudioProjectRecord;
  version: number;
  features: RsiFeaturePromptItem[];
  timezone: string;
}): string {
  const featureBullets = input.features
    .map((f) => `- **${f.title}** (\`${f.featureKey}\`): ${f.description || '—'}`)
    .join('\n');
  return `# Release v${input.version} — ${input.project.title}

## Purpose
Daily Recursive Self Improvement release scheduled for 08:00 (${input.timezone}).
Ship a focused set of backlog features with full design → test → implement → verify discipline.

## Features included
${featureBullets || '- (none selected)'}

## Release criteria
- Design docs updated for each feature
- Test specs updated and covering happy path + failure modes
- Implementation merged via PR
- \`npm run typecheck\`, \`npm run lint\`, and \`npm run build\` succeed locally before merge (Vercel uses the same build command — TypeScript/import errors block deploy)
- \`npm run db:migrate\` succeeds if schema changed
- Demo login (\`demo@gentic.in\` / \`demo-password\`) still works on platform auth tables — if you touch seed scripts, keep using \`hashPassword\` / \`verifyPassword\` from \`src/lib/auth/password.ts\` (never a Buffer-salt \`scryptSync\` reimplementation)

## Tests that must pass
- Unit: new/changed domain + auth helpers
- Integration: platform db/ops / agent wiring touched by features
- E2E (or stubs): primary user journey for each shipped feature
- Production build: \`npm run build\`

## Rollback
Revert the release PR / redeploy previous Vercel production deployment if critical regressions appear.
`;
}
