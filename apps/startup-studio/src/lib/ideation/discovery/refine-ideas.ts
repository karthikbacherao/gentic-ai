import type { OpportunityGridSpec } from '@/lib/ideation/artifacts/boundary-schema';
import type {
  IdeaFlag,
  ProblemIdea,
} from '@/lib/ideation/artifacts/backlog-schema';
import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';

export type RefineDiscoveryInput = {
  ideas: ProblemIdea[];
  probes: Array<{ id: string; prompt: string; answer?: string }>;
  frameworkId: IdeationFrameworkId;
  frameworkLabel: string;
  grid: Pick<
    OpportunityGridSpec,
    'acvFloorUsd' | 'disqualifiedCategories' | 'allowedModels' | 'targetVertical' | 'targetBuyerClass'
  >;
};

const TARPIT_PATTERNS: Array<{ re: RegExp; message: string }> = [
  {
    re: /\b(social\s*network|marketplace for everyone|two[- ]sided marketplace|consumer app|dating app|ad[- ]supported)\b/i,
    message: 'Classic tarpit pattern (network effects / consumer / ads) — high failure rate for early founders.',
  },
  {
    re: /\b(uber for|airbnb for|platform for all)\b/i,
    message: '“X for Y” platform framing often hides cold-start and multi-sided chicken/egg risk.',
  },
];

const SOLUTION_FIRST_PATTERNS: Array<{ re: RegExp; message: string }> = [
  {
    re: /\b(we will build|i will build|an app that|a platform that|ai chatbot that|dashboard that)\b/i,
    message: 'Solution-first language detected. Reframe as a recurring buyer job and past-behavior pain.',
  },
  {
    re: /\b(features? include|our product will|mvp will have)\b/i,
    message: 'Feature-list framing. Discovery should stay on pain, status quo, and willingness to pay.',
  },
];

function pushFlag(flags: IdeaFlag[], flag: IdeaFlag) {
  if (flags.some((existing) => existing.code === flag.code && existing.message === flag.message)) {
    return;
  }
  flags.push(flag);
}

function textBlob(idea: ProblemIdea, probes: RefineDiscoveryInput['probes']): string {
  const answers = probes.map((p) => p.answer || '').join(' ');
  return `${idea.title} ${idea.painSummary} ${answers}`.toLowerCase();
}

function assessFrameworkAlignment(
  frameworkId: IdeationFrameworkId,
  blob: string,
  probes: RefineDiscoveryInput['probes'],
): { alignment: ProblemIdea['frameworkAlignment']; flags: IdeaFlag[] } {
  const flags: IdeaFlag[] = [];
  const answered = probes.filter((p) => (p.answer || '').trim().length >= 12);

  if (answered.length < Math.ceil(probes.length * 0.6)) {
    pushFlag(flags, {
      code: 'framework_mismatch',
      severity: 'warning',
      message: 'Questionnaire answers are thin — pathway constraints are not yet evidenced.',
    });
  }

  if (frameworkId === 'regulatory_shift') {
    const hasDeadline = /\b(20\d{2}|deadline|mandate|audit|compliance|regulation|sec |gdpr|hipaa)\b/i.test(
      blob,
    );
    if (!hasDeadline) {
      pushFlag(flags, {
        code: 'framework_mismatch',
        severity: 'warning',
        message: 'Regulatory pathway expects a dated mandate or audit calendar — none detected yet.',
      });
      return { alignment: 'weak', flags };
    }
  }

  if (frameworkId === 'tech_shift') {
    const hasDelta =
      /\b(model|llm|api|automation|infra|latency|accuracy|cost.?curve|before.?after)\b/i.test(blob);
    if (!hasDelta) {
      pushFlag(flags, {
        code: 'framework_mismatch',
        severity: 'warning',
        message: 'Tech-shift pathway expects a clear capability before/after delta.',
      });
      return { alignment: 'weak', flags };
    }
  }

  if (frameworkId === 'value_chain_friction') {
    const hasHandoff = /\b(handoff|reconcile|counterpart|vendor|partner|multi[- ]party|dispute)\b/i.test(
      blob,
    );
    if (!hasHandoff) {
      pushFlag(flags, {
        code: 'framework_mismatch',
        severity: 'warning',
        message: 'Value-chain pathway expects multi-party handoff friction.',
      });
      return { alignment: 'weak', flags };
    }
  }

  if (frameworkId === 'unbundling_jtbd') {
    const hasJob = /\b(job|workaround|spreadsheet|suite|workflow|hire)\b/i.test(blob);
    if (!hasJob) {
      pushFlag(flags, {
        code: 'framework_mismatch',
        severity: 'info',
        message: 'JTBD pathway is stronger when the hired workaround / job is explicit.',
      });
      return { alignment: 'weak', flags };
    }
  }

  if (frameworkId === 'schlep_blindness') {
    const hasSchlep = /\b(manual|messy|hours|ops|reconcile|tedious|unglamorous)\b/i.test(blob);
    if (!hasSchlep) {
      pushFlag(flags, {
        code: 'framework_mismatch',
        severity: 'info',
        message: 'Schlep pathway expects messy, high-friction ops intensity.',
      });
      return { alignment: 'weak', flags };
    }
  }

  return { alignment: flags.length ? 'weak' : 'aligned', flags };
}

function draftStatementFor(
  idea: ProblemIdea,
  input: RefineDiscoveryInput,
  flags: IdeaFlag[],
): string {
  const who = input.probes.find((p) => p.id === 'q_who_feels_pain')?.answer?.trim();
  const spend = input.probes.find((p) => p.id === 'q_status_quo_spend')?.answer?.trim();
  const incident = input.probes.find((p) => p.id === 'q_past_behavior')?.answer?.trim();
  const parts = [
    `Problem draft (${input.frameworkLabel}): ${idea.title}.`,
    idea.painSummary,
    who ? `Who feels it: ${who}` : null,
    spend ? `Status quo hire: ${spend}` : null,
    incident ? `Past incident: ${incident}` : null,
    flags.length
      ? `Open risks: ${flags.map((f) => f.code).join(', ')}.`
      : 'No hard flags — still validate with research.',
  ].filter(Boolean);
  return parts.join(' ');
}

/** Refine founder seeds into initial drafts with tarpit/pitfall/framework flags. */
export function refineDiscoveryIdeas(input: RefineDiscoveryInput): ProblemIdea[] {
  return input.ideas.map((idea) => {
    // Research-only ideas are enriched later in finalize; leave lightly tagged here.
    const isFounderSeed =
      idea.sources.includes('founder_freeform') ||
      idea.sources.includes('probe_answer') ||
      idea.sources.includes('founder_field_audit') ||
      idea.sources.includes('founder_peer_interview');

    if (!isFounderSeed && idea.maturity !== 'seed') {
      return idea;
    }

    const flags: IdeaFlag[] = [];
    const blob = textBlob(idea, input.probes);
    const combined = `${idea.title} ${idea.painSummary}`;

    for (const pattern of TARPIT_PATTERNS) {
      if (pattern.re.test(combined)) {
        pushFlag(flags, { code: 'tarpit', severity: 'blocker', message: pattern.message });
      }
    }

    for (const pattern of SOLUTION_FIRST_PATTERNS) {
      if (pattern.re.test(combined)) {
        pushFlag(flags, {
          code: 'solution_first',
          severity: 'warning',
          message: pattern.message,
        });
      }
    }

    if (idea.painSummary.trim().length < 40) {
      pushFlag(flags, {
        code: 'vague_pain',
        severity: 'warning',
        message: 'Pain summary is too thin to be falsifiable — add frequency, owner, and consequence.',
      });
    }

    if (/\b(and also|plus we|suite of|all-in-one|platform covering)\b/i.test(combined)) {
      pushFlag(flags, {
        code: 'feature_bloat',
        severity: 'warning',
        message: 'Scope looks multi-idea. Force a single recurring job before research.',
      });
    }

    if (/\b(my company|at my employer|we always|our team only)\b/i.test(blob)) {
      pushFlag(flags, {
        code: 'n1_bias',
        severity: 'info',
        message: 'N=1 employer bias risk — research must corroborate outside your current workplace.',
      });
    }

    const disqualified = (input.grid.disqualifiedCategories || []).map((c) => c.toLowerCase());
    if (
      /\b(b2c|consumer|ads?)\b/i.test(combined) &&
      disqualified.some((c) => c.includes('b2c') || c.includes('consumer') || c.includes('ad'))
    ) {
      pushFlag(flags, {
        code: 'boundary_violation',
        severity: 'blocker',
        message: 'Idea leans into a Phase 1 disqualified category (consumer / ads / B2C).',
      });
      pushFlag(flags, {
        code: 'consumer_leak',
        severity: 'blocker',
        message: 'Consumer leak vs locked search boundary.',
      });
    }

    if (/\b(free|freemium|\$\d{1,3}\b|under \$\d+)/i.test(combined) && input.grid.acvFloorUsd >= 5000) {
      pushFlag(flags, {
        code: 'low_acv_risk',
        severity: 'warning',
        message: `Pricing language may sit below the ACV floor ($${input.grid.acvFloorUsd.toLocaleString()}).`,
      });
    }

    const framework = assessFrameworkAlignment(input.frameworkId, blob, input.probes);
    for (const flag of framework.flags) pushFlag(flags, flag);

    const isTarpit = flags.some((f) => f.code === 'tarpit' || f.code === 'boundary_violation');

    return {
      ...idea,
      maturity: 'initial_draft' as const,
      flags,
      isTarpit,
      frameworkAlignment: framework.alignment,
      draftStatement: draftStatementFor(idea, input, flags),
      tags: Array.from(
        new Set([
          ...(idea.tags || []),
          'initial_draft',
          ...(isTarpit ? ['tarpit'] : []),
          ...(framework.alignment === 'misaligned' ? ['framework_mismatch'] : []),
        ]),
      ),
    };
  });
}
