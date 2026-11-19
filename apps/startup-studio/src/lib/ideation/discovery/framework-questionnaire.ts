import type { IdeationFrameworkId } from '@/lib/ideation/artifacts/framework-schema';
import type {
  DiscoveryProbe,
  ProblemIdea,
} from '@/lib/ideation/artifacts/backlog-schema';

export type QuestionnaireContext = {
  frameworkId: IdeationFrameworkId;
  frameworkLabel: string;
  vertical: string;
  buyer: string;
  /** Founder freeform / field seeds that drive idea-specific follow-ups. */
  ideas?: ProblemIdea[];
};

const OTHER = { value: 'other', label: 'Other (describe in freeform)' } as const;

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
}

function founderSeeds(ideas: ProblemIdea[] | undefined): ProblemIdea[] {
  return (ideas || [])
    .filter(
      (idea) =>
        idea.sources.includes('founder_freeform') ||
        idea.sources.includes('founder_field_audit') ||
        idea.sources.includes('founder_peer_interview') ||
        idea.sources.includes('probe_answer'),
    )
    .slice(0, 5);
}

function ideaLabel(idea: ProblemIdea): string {
  return `“${idea.title}”`;
}

function withOther(
  options: Array<{ value: string; label: string }>,
): Array<{ value: string; label: string }> {
  return [...options, OTHER];
}

function probe(
  partial: Omit<DiscoveryProbe, 'options'> & {
    options: Array<{ value: string; label: string }>;
  },
): DiscoveryProbe {
  return {
    ...partial,
    options: withOther(partial.options),
  };
}

function frameworkFollowUps(
  idea: ProblemIdea,
  ctx: QuestionnaireContext,
): DiscoveryProbe[] {
  const label = ideaLabel(idea);
  const idBase = `q_${slug(idea.id || idea.title)}`;
  const market = `${ctx.buyer} buyers in ${ctx.vertical}`;

  switch (ctx.frameworkId) {
    case 'unbundling_jtbd':
      return [
        probe({
          id: `${idBase}_jtbd_job`,
          prompt: `For ${label} among ${market}: which Job-to-be-Done best matches the recurring pain you described (not a product feature)?`,
          options: [
            { value: 'packaging_reporting', label: 'Packaging / reporting a recurring ops job' },
            { value: 'exception_clearing', label: 'Clearing exceptions between systems' },
            { value: 'status_coordination', label: 'Status coordination across teams' },
            { value: 'compliance_evidence', label: 'Producing compliance / audit evidence' },
          ],
        }),
        probe({
          id: `${idBase}_jtbd_slice`,
          prompt: `For ${label}: which workflow slice is over-served by the suite and under-served by point tools today?`,
          options: [
            { value: 'ingest', label: 'Data ingest / export cleanup' },
            { value: 'reconcile', label: 'Reconciliation / matching' },
            { value: 'approval', label: 'Approval / handoff gates' },
            { value: 'reporting', label: 'Reporting / lender or customer packs' },
          ],
        }),
      ];
    case 'schlep_blindness':
      return [
        probe({
          id: `${idBase}_schlep_mess`,
          prompt: `For ${label}: what unglamorous schlep do ${market} treat as “normal” that outsiders would refuse to do?`,
          options: [
            { value: 'manual_ops', label: 'Manual ops / data entry' },
            { value: 'reconcile_chase', label: 'Reconciliation + chasing people' },
            { value: 'messy_integrations', label: 'Messy integrations / file swaps' },
            { value: 'compliance_drudgery', label: 'Compliance drudgery' },
          ],
        }),
        probe({
          id: `${idBase}_schlep_wtp`,
          prompt: `For ${label}: strongest willingness-to-pay signal you have observed (not a hypothetical)?`,
          options: [
            { value: 'paid_contractor', label: 'Already paying a contractor / agency' },
            { value: 'internal_fte', label: 'Burning internal FTE hours weekly' },
            { value: 'asked_to_buy', label: 'Someone asked to buy a fix' },
            { value: 'none_yet', label: 'No clear WTP signal yet' },
          ],
        }),
      ];
    case 'tech_shift':
      return [
        probe({
          id: `${idBase}_tech_delta`,
          prompt: `For ${label}: which capability curve now makes the old ${ctx.vertical} workaround obsolete?`,
          options: [
            { value: 'llm_extraction', label: 'LLM / document extraction' },
            { value: 'automation_apis', label: 'Automation APIs / agents' },
            { value: 'cheaper_infra', label: 'Cheaper infra / latency curve' },
            { value: 'distribution', label: 'New distribution channel' },
          ],
        }),
        probe({
          id: `${idBase}_tech_before_after`,
          prompt: `For ${label}: primary before → after delta a ${ctx.buyer} buyer would pay for?`,
          options: [
            { value: 'speed', label: 'Speed (hours → minutes)' },
            { value: 'cost', label: 'Cost (contractor / FTE)' },
            { value: 'accuracy', label: 'Accuracy / error rate' },
            { value: 'coverage', label: 'Coverage of edge cases' },
          ],
        }),
      ];
    case 'regulatory_shift':
      return [
        probe({
          id: `${idBase}_reg_mandate`,
          prompt: `For ${label}: what creates forced demand on a calendar for ${market}?`,
          options: [
            { value: 'dated_mandate', label: 'Dated mandate / law' },
            { value: 'audit_deadline', label: 'Audit / exam deadline' },
            { value: 'customer_requirement', label: 'Enterprise customer requirement' },
            { value: 'unclear', label: 'Mandate still unclear' },
          ],
        }),
        probe({
          id: `${idBase}_reg_gap`,
          prompt: `For ${label}: what are buyers papering over today instead of a durable compliance workflow?`,
          options: [
            { value: 'evidence_pack', label: 'Evidence pack assembly' },
            { value: 'policy_tracking', label: 'Policy / control tracking' },
            { value: 'reporting', label: 'Regulatory reporting' },
            { value: 'vendor_attest', label: 'Vendor attestation chase' },
          ],
        }),
      ];
    case 'value_chain_friction':
      return [
        probe({
          id: `${idBase}_chain_parties`,
          prompt: `For ${label}: where does the multi-party handoff leak time, trust, or margin in ${ctx.vertical}?`,
          options: [
            { value: 'buyer_vendor', label: 'Buyer ↔ vendor' },
            { value: 'ops_finance', label: 'Ops ↔ finance' },
            { value: 'lender_borrower', label: 'Lender ↔ borrower / partner' },
            { value: 'internal_silos', label: 'Internal silos' },
          ],
        }),
        probe({
          id: `${idBase}_chain_dispute`,
          prompt: `For ${label}: what shows up after the handoff that ${market} currently eat as cost?`,
          options: [
            { value: 'disputes', label: 'Disputes / chargebacks' },
            { value: 'reconcile', label: 'Reconciliation breaks' },
            { value: 'status_chase', label: 'Status chasing' },
            { value: 'trust_gap', label: 'Trust / visibility gap' },
          ],
        }),
      ];
    default:
      return [];
  }
}

/**
 * Build a pathway questionnaire grounded in founder ideas.
 * Each probe is a select (+ optional freeform); prompts cite the idea text.
 */
export function buildFrameworkQuestionnaire(ctx: QuestionnaireContext): DiscoveryProbe[] {
  const seeds = founderSeeds(ctx.ideas);
  const titles = seeds.map((idea) => idea.title).join('; ') || 'your freeform seeds';
  const market = `${ctx.buyer} / ${ctx.vertical}`;

  const shared: DiscoveryProbe[] = [
    probe({
      id: 'q_who_feels_pain',
      prompt: `Across ${titles}: which role in ${market} most often feels this pain in a normal work week (name the job title, not “users”)?`,
      options: [
        { value: 'ops_lead', label: 'Ops lead / coordinator' },
        { value: 'finance', label: 'Finance / controller' },
        { value: 'founder_owner', label: 'Founder / owner-operator' },
        { value: 'compliance', label: 'Compliance / risk' },
        { value: 'frontline', label: 'Frontline specialist' },
      ],
    }),
    probe({
      id: 'q_status_quo_spend',
      prompt: `What do those ${market} buyers already hire today as the status-quo workaround (spreadsheet, agency, FTE, suite+duct-tape)?`,
      options: [
        { value: 'spreadsheet', label: 'Spreadsheet / email thread' },
        { value: 'agency', label: 'Agency / BPO' },
        { value: 'contractor', label: 'Contractor / fractional ops' },
        { value: 'suite_duct', label: 'Bloated suite + duct-tape' },
        { value: 'internal_fte', label: 'Internal FTE grinding it out' },
      ],
    }),
    probe({
      id: 'q_past_behavior',
      prompt:
        'Strongest past-behavior evidence you personally observed (missed deadline, paid workaround, audit exception, escalation) — not a hypothetical “would you buy”?',
      options: [
        { value: 'missed_deadline', label: 'Missed deadline / delayed close' },
        { value: 'paid_workaround', label: 'Paid for a workaround' },
        { value: 'audit_exception', label: 'Audit / compliance exception' },
        { value: 'customer_escalation', label: 'Customer escalation' },
        { value: 'none_yet', label: 'No concrete incident yet' },
      ],
    }),
    probe({
      id: 'q_outside_n1',
      prompt: `How much evidence exists outside your current employer that this pain repeats for other ${ctx.vertical} ${ctx.buyer} orgs (N>1)?`,
      options: [
        { value: 'multiple_peers', label: 'Multiple peers / customers' },
        { value: 'one_peer', label: 'One peer corroboration' },
        { value: 'prior_role', label: 'Seen in a prior role' },
        { value: 'only_current', label: 'Only current employer so far' },
      ],
    }),
  ];

  if (!seeds.length) {
    return [
      ...shared,
      probe({
        id: 'q_framework_generic',
        prompt: `Using ${ctx.frameworkLabel} for ${market}: which painful workaround still feels “normal” to insiders and would shock an outsider?`,
        options: [
          { value: 'spreadsheet_job', label: 'Spreadsheet job nobody questions' },
          { value: 'agency_gap', label: 'Agency filling a product gap' },
          { value: 'manual_compliance', label: 'Manual compliance grind' },
          { value: 'handoff_chaos', label: 'Multi-party handoff chaos' },
        ],
      }),
    ];
  }

  const perIdea = seeds.flatMap((idea) => [
    probe({
      id: `q_${slug(idea.id || idea.title)}_clarify`,
      prompt: `For ${ideaLabel(idea)} (“${idea.painSummary.slice(0, 120)}${idea.painSummary.length > 120 ? '…' : ''}”), what triggers the pain each cycle for ${market}?`,
      options: [
        { value: 'weekly_ops', label: 'Weekly ops cadence' },
        { value: 'month_end', label: 'Month-end / close' },
        { value: 'deal_funding', label: 'Deal / funding event' },
        { value: 'audit_request', label: 'Audit / customer request' },
        { value: 'handoff', label: 'Handoff between teams/systems' },
      ],
    }),
    ...frameworkFollowUps(idea, ctx),
  ]);

  return [...shared, ...perIdea];
}

export function composeProbeAnswer(probe: DiscoveryProbe): string {
  const selected = probe.options?.find((option) => option.value === probe.selectedOption);
  const label = selected?.label || probe.selectedOption || '';
  const note = (probe.freeformNote || '').trim();
  if (label && note) return `${label}. ${note}`;
  if (label) return label;
  return note || probe.answer || '';
}

export function questionnaireComplete(probes: DiscoveryProbe[]): boolean {
  if (!probes.length) return false;
  return probes.every((probe) => {
    const selected = (probe.selectedOption || '').trim();
    if (!selected) return false;
    if (selected === 'other') return (probe.freeformNote || '').trim().length >= 8;
    return true;
  });
}

export function answerFor(probes: DiscoveryProbe[], idPrefix: string): string {
  const match = probes.find(
    (probe) =>
      probe.id === idPrefix || probe.id.startsWith(idPrefix) || probe.id.includes(idPrefix),
  );
  if (!match) return '';
  return composeProbeAnswer(match).trim();
}
