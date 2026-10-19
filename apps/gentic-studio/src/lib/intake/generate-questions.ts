import { z } from 'zod';
import type { AppTier } from '@/lib/constants';
import type { IntakeChoice, IntakeQuestion, IntakeSelectionMode } from '@/cms/studio';
import { isDryRun } from '@/lib/db/config';
import { hashPrompt, launchCloudAgent } from '@/lib/cursor/client';

const choiceSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(200),
});

const questionSchema = z.object({
  id: z.string().min(1).max(64),
  prompt: z.string().min(8).max(400),
  choices: z.tuple([choiceSchema, choiceSchema, choiceSchema]),
  selection: z.enum(['single', 'multiple']).default('single'),
  freeFormHint: z.string().min(4).max(200),
  category: z
    .enum([
      'users',
      'agents',
      'knowledge',
      'tools',
      'workflows',
      'data',
      'ux',
      'integrations',
      'compliance',
      'success',
      'scope',
    ])
    .optional(),
});

const questionnaireSchema = z.object({
  questions: z.array(questionSchema).min(6).max(16),
});

export type GeneratedQuestionnaire = {
  dryRun: boolean;
  agentId?: string;
  questions: IntakeQuestion[];
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function buildIntakeQuestionsPrompt(input: {
  title: string;
  pitch: string;
  tier: AppTier;
}): string {
  const depth =
    input.tier === 'mvp'
      ? '6–8 questions (tight MVP cut)'
      : input.tier === 'startup'
        ? '8–12 questions (growth + multi-tenant)'
        : '10–14 questions (SSO/RBAC/audit/residency depth)';

  return `
You are the Gentic Studio intake architect for **agent-native** apps.

# App idea
Title: ${input.title}
Pitch: ${input.pitch}
Tier: ${input.tier}

# Mission
Generate a thorough questionnaire so downstream agents can fully spec:
1. Agents (roles, audiences, handoffs)
2. Knowledge sources (what to crawl/upload/query)
3. Tools (APIs, CRUD, notifications, external SaaS)
4. Workflow specs (triggers, human-in-the-loop, schedules)
5. Data / tenancy / schema boundaries
6. UX surfaces (chat, dashboard, admin)
7. Success metrics and non-goals
${input.tier === 'enterprise' ? '8. Compliance, SSO/RBAC, audit trails, residency\n' : ''}

Be specific to THIS idea — do not ask generic filler. Tailor every prompt and every choice label to "${input.title}" / the pitch.
Ask follow-the-spec questions: if the pitch mentions a domain (e.g. support, sales, ops), probe that domain's agents, knowledge, tools, and workflows deeply.

# Selection modes (required on every question)
Set \`"selection": "single"\` OR \`"selection": "multiple"\`:
- **single** — pick exactly one of the 3 choices (UI also offers Other free-form)
- **multiple** — pick **one or more** of the 3 choices (UI also offers Other free-form that can combine with choices)

Use **multiple** when several answers can be true at once (e.g. knowledge sources, tools, supporting agents, integrations, compliance controls).
Use **single** when options are mutually exclusive (e.g. primary agent job, tenancy model, primary UX surface).
Include a mix: at least 2–3 \`multiple\` questions covering knowledge/tools/agents when relevant.

# Output format
Return ONLY valid JSON (no markdown fences):
{
  "questions": [
    {
      "id": "kebab-case-id",
      "prompt": "question text",
      "selection": "single",
      "choices": [
        { "id": "a", "label": "option 1 tailored to the idea" },
        { "id": "b", "label": "option 2 tailored to the idea" },
        { "id": "c", "label": "option 3 tailored to the idea" }
      ],
      "freeFormHint": "what to type if Other",
      "category": "agents|knowledge|tools|workflows|users|data|ux|integrations|compliance|success|scope"
    }
  ]
}

Rules:
- Exactly 3 choices per question (UI always adds a fourth Other free-form)
- Every question MUST include \`"selection": "single"\` or \`"selection": "multiple"\`
- ${depth}
- Cover agents, knowledge, tools, and workflows at minimum
- IDs unique, stable kebab-case
- No secrets; no asking for API keys in free text
`.trim();
}

function slugToken(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(' ');
}

function q(
  partial: Omit<IntakeQuestion, 'selection'> & { selection?: IntakeSelectionMode },
): IntakeQuestion {
  return {
    ...partial,
    selection: partial.selection ?? 'single',
  };
}

/** Thorough local generator when Cloud Agent is unavailable — still idea+tier specific. */
export function generateQuestionsLocally(input: {
  title: string;
  pitch: string;
  tier: AppTier;
}): IntakeQuestion[] {
  const topic = slugToken(input.title) || 'this product';
  const pitchSnippet = input.pitch.trim().slice(0, 80);
  const choice = (id: string, label: string): IntakeChoice => ({ id, label });

  const base: IntakeQuestion[] = [
    q({
      id: 'primary-users',
      selection: 'multiple',
      prompt: `Which users of "${input.title}" should agents serve in v1? (select all that apply)`,
      choices: [
        choice('end-customers', `End customers / external users of ${topic}`),
        choice('internal-ops', `Internal operators running ${topic} day-to-day`),
        choice('partners', `Partners / vendors interacting with ${topic}`),
      ],
      freeFormHint: 'Describe additional personas',
    }),
    q({
      id: 'primary-agent',
      selection: 'single',
      prompt: `What should the primary agent for "${input.title}" optimize for?`,
      choices: [
        choice('resolve', `Resolve ${topic} requests end-to-end with tools`),
        choice('advise', `Advise using ${topic} knowledge; escalate to humans`),
        choice('orchestrate', `Orchestrate multi-step ${topic} workflows`),
      ],
      freeFormHint: 'Describe the primary agent job-to-be-done',
    }),
    q({
      id: 'supporting-agents',
      selection: 'multiple',
      prompt: `Which supporting agents should "${input.title}" include in v1? (select all that apply)`,
      choices: [
        choice('researcher', `Research / knowledge specialist for ${topic}`),
        choice('executor', `Tool-calling executor for ${topic} actions`),
        choice('supervisor', `Supervisor / router across ${topic} specialists`),
      ],
      freeFormHint: 'List other supporting agent roles',
    }),
    q({
      id: 'knowledge-sources',
      selection: 'multiple',
      prompt: `Which knowledge sources must ground "${input.title}" agents? (select all that apply)`,
      choices: [
        choice('docs', `Product docs / help center related to: ${pitchSnippet}…`),
        choice('uploads', `Uploaded manuals / PDFs / runbooks for ${topic}`),
        choice('live-data', `Live tenant DB / CRM records for ${topic}`),
      ],
      freeFormHint: 'List URLs, systems, or document types',
    }),
    q({
      id: 'knowledge-freshness',
      selection: 'single',
      prompt: `How should "${input.title}" keep knowledge fresh?`,
      choices: [
        choice('crawl', 'Scheduled website/docs crawl into collections'),
        choice('manual', 'Manual uploads + curator review'),
        choice('hybrid', 'Crawl + uploads + selective live queries'),
      ],
      freeFormHint: 'Describe refresh cadence / ownership',
    }),
    q({
      id: 'core-tools',
      selection: 'multiple',
      prompt: `Which tool categories are critical for "${input.title}" agents? (select all that apply)`,
      choices: [
        choice('domain-crud', `Tenant CRUD / domain APIs for ${topic}`),
        choice('comms', `Notifications / email / Slack around ${topic}`),
        choice('external', `External SaaS APIs required by ${topic}`),
      ],
      freeFormHint: 'List concrete tools / APIs',
    }),
    q({
      id: 'tool-guards',
      selection: 'single',
      prompt: `How should "${input.title}" gate risky tool calls?`,
      choices: [
        choice('confirm', 'Always require human confirmation before mutating tools'),
        choice('policy', 'Allowlisted tools auto-run; others need approval'),
        choice('autonomous', 'Trusted autonomous tools within policy limits'),
      ],
      freeFormHint: 'Describe approval / policy rules',
    }),
    q({
      id: 'workflow-shape',
      selection: 'multiple',
      prompt: `Which durable workflow patterns does "${input.title}" need? (select all that apply)`,
      choices: [
        choice('hitl', `Human-in-the-loop steps for ${topic} decisions`),
        choice('scheduled', `Scheduled / cron jobs for ${topic}`),
        choice('evented', `Event-triggered workflows for ${topic}`),
      ],
      freeFormHint: 'Describe workflow triggers and steps',
    }),
    q({
      id: 'ux-surface',
      selection: 'single',
      prompt: `What is the primary UX surface for "${input.title}"?`,
      choices: [
        choice('chat', 'Agent chat as the main product surface'),
        choice('dashboard', 'Dashboard + agent side panel'),
        choice('embedded', 'Embedded agent in an existing ops console'),
      ],
      freeFormHint: 'Describe screens / surfaces',
    }),
    q({
      id: 'success-metric',
      selection: 'single',
      prompt: `What success metric proves "${input.title}" works?`,
      choices: [
        choice('resolution', `Higher ${topic} resolution / completion rate`),
        choice('latency', `Faster time-to-answer / time-to-action for ${topic}`),
        choice('adoption', `Weekly active agent sessions for ${topic}`),
      ],
      freeFormHint: 'Define measurable success',
    }),
  ];

  if (input.tier === 'mvp') {
    base.push(
      q({
        id: 'mvp-cut',
        selection: 'single',
        prompt: `What is the hard MVP cut for "${input.title}"?`,
        choices: [
          choice('one-agent-one-kb', '1 agent + 1 knowledge collection + 2–4 tools'),
          choice('chat-crud', 'Agent chat UI + thin domain CRUD only'),
          choice('one-workflow', 'One end-to-end workflow demo, minimal UI'),
        ],
        freeFormHint: 'List must-have vs defer',
      }),
    );
  }

  if (input.tier === 'startup' || input.tier === 'enterprise') {
    base.push(
      q({
        id: 'tenancy',
        selection: 'single',
        prompt: `How should "${input.title}" isolate tenant data?`,
        choices: [
          choice('row', 'Shared schema with row-level tenantId'),
          choice('schema', 'Dedicated Postgres schema per product app'),
          choice('hybrid', 'Platform services in public + product schema for domain'),
        ],
        freeFormHint: 'Describe tenancy expectations',
      }),
      q({
        id: 'integrations',
        selection: 'multiple',
        prompt: `Which integrations are launch-critical for "${input.title}"? (select all that apply)`,
        choices: [
          choice('identity', 'Identity / SSO or workspace invites'),
          choice('billing', 'Usage or seat billing hooks'),
          choice('channel', 'Slack / email / webhook channel'),
        ],
        freeFormHint: 'List other launch integrations',
      }),
    );
  }

  if (input.tier === 'enterprise') {
    base.push(
      q({
        id: 'authz',
        selection: 'single',
        prompt: `What authZ model must "${input.title}" support?`,
        choices: [
          choice('sso', 'SSO (SAML/OIDC) required'),
          choice('rbac', 'RBAC on agents, tools, and knowledge'),
          choice('both', 'SSO + fine-grained RBAC'),
        ],
        freeFormHint: 'Describe enterprise auth requirements',
      }),
      q({
        id: 'compliance',
        selection: 'multiple',
        prompt: `Which compliance controls are mandatory for "${input.title}"? (select all that apply)`,
        choices: [
          choice('audit', 'Full agent/tool call audit trail'),
          choice('residency', 'Data residency / region constraints'),
          choice('retention', 'Retention / deletion policy for agent transcripts'),
        ],
        freeFormHint: 'Describe other compliance constraints',
      }),
    );
  }

  return base;
}

function normalizeQuestions(raw: IntakeQuestion[]): IntakeQuestion[] {
  return raw.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    choices: [question.choices[0], question.choices[1], question.choices[2]] as IntakeQuestion['choices'],
    selection: question.selection === 'multiple' ? 'multiple' : 'single',
    freeFormHint: question.freeFormHint || 'Describe your answer',
  }));
}

/**
 * Generate intake questions from app idea + tier.
 * Prefers Cursor Cloud Agent; falls back to thorough local generator.
 */
export async function generateIntakeQuestions(input: {
  title: string;
  pitch: string;
  tier: AppTier;
}): Promise<GeneratedQuestionnaire> {
  const dryRun = isDryRun() || !readEnv('CURSOR_API_KEY');
  const prompt = buildIntakeQuestionsPrompt(input);

  if (dryRun) {
    return {
      dryRun: true,
      questions: normalizeQuestions(generateQuestionsLocally(input)),
    };
  }

  const repoUrl =
    readEnv('STUDIO_INTAKE_REPO_URL') ||
    `https://github.com/${readEnv('GITHUB_ORG') || 'gentic-ai'}/${readEnv('GITHUB_TEMPLATE_REPO') || 'gentic-starter'}`;

  const result = await launchCloudAgent(
    {
      repoUrl,
      prompt: `${prompt}\n\nRespond with JSON only in your final message.`,
      env: {},
      stage: 'intake_questions',
    },
    { dryRun: false },
  );

  if (result.status === 'error' || !result.resultText) {
    return {
      dryRun: true,
      agentId: result.agentId,
      questions: normalizeQuestions(generateQuestionsLocally(input)),
    };
  }

  const jsonMatch = result.resultText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      dryRun: true,
      agentId: result.agentId,
      questions: normalizeQuestions(generateQuestionsLocally(input)),
    };
  }

  try {
    const parsed = questionnaireSchema.parse(JSON.parse(jsonMatch[0]));
    const questions: IntakeQuestion[] = parsed.questions.map((item) => ({
      id: String(item.id),
      prompt: String(item.prompt),
      selection: item.selection === 'multiple' ? 'multiple' : 'single',
      choices: [
        { id: String(item.choices[0].id), label: String(item.choices[0].label) },
        { id: String(item.choices[1].id), label: String(item.choices[1].label) },
        { id: String(item.choices[2].id), label: String(item.choices[2].label) },
      ],
      freeFormHint: String(item.freeFormHint),
    }));
    return {
      dryRun: false,
      agentId: result.agentId,
      questions: normalizeQuestions(questions),
    };
  } catch {
    return {
      dryRun: true,
      agentId: result.agentId,
      questions: normalizeQuestions(generateQuestionsLocally(input)),
    };
  }
}

export { hashPrompt };
