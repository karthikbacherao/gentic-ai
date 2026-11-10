import { mindsetProbeTemplates } from '@/cms/founder-fit';

export type Stage1ProbeContext = {
  functionalSuperpower?: string | null;
  warmNetworkBand?: string | null;
  commitmentLevel?: string | null;
  ventureArchetype?: string | null;
  pushbackIntensity?: string | null;
  /** Heuristic: domain tenure text mentions 5+ years or numeric ≥5. */
  domainTenureYears?: number | null;
  domainTenureText?: string | null;
  techStackText?: string | null;
};

export type GeneratedProbe = {
  id: string;
  theme: string;
  prompt: string;
  source: 'always' | 'rule';
};

const WARM_LABELS: Record<string, string> = {
  '0_2': '0–2',
  '3_10': '3–10',
  '11_25': '11–25',
  '25_plus': '25+',
};

const COMMITMENT_HOURS: Record<string, string> = {
  full_time: '40+h/week',
  part_time: '15–30h/week',
  side_hustle: '<15h/week',
};

const SUPERPOWER_LABELS: Record<string, string> = {
  full_stack_ai: 'full-stack / AI',
  enterprise_sales: 'enterprise sales',
  product_ux: 'product / UX',
  domain_ops: 'domain ops',
};

const FINANCIAL_TARGET_LABELS: Record<string, string> = {
  venture_scale: 'venture-scale outcomes',
  bootstrapped_cashflow: '$20k/month MRR',
  side_hustle: 'side-hustle income',
};

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? 'your');
}

export function inferDomainTenureYears(text?: string | null): number | null {
  if (!text?.trim()) return null;
  const match = text.match(/(\d+)\s*\+?\s*(years?|yrs?)/i);
  if (match) return Number(match[1]);
  if (/\b(decade|10\+|fifteen|twenty)\b/i.test(text)) return 10;
  return null;
}

function isTechTierHigh(superpower?: string | null): boolean {
  return superpower === 'full_stack_ai' || superpower === 'product_ux';
}

/**
 * Build exactly 5 mindset probes from Stage 1 context.
 * Always includes zero-income resilience; remaining slots filled by rule priority.
 */
export function generateMindsetProbes(context: Stage1ProbeContext): GeneratedProbe[] {
  const tenureYears =
    context.domainTenureYears ?? inferDomainTenureYears(context.domainTenureText);
  const domainSignal =
    context.domainTenureText?.trim() ||
    (tenureYears
      ? `you managed operations across roughly ${tenureYears}+ years of domain tenure`
      : 'you managed operations in a prior employer domain');
  const techSignal =
    context.techStackText?.trim() ||
    'custom AI pipeline architectures and WebSockets engines';

  const vars = {
    superpower: SUPERPOWER_LABELS[context.functionalSuperpower || ''] || 'technical',
    warm_network: WARM_LABELS[context.warmNetworkBand || ''] || 'limited',
    commitment_hours: COMMITMENT_HOURS[context.commitmentLevel || ''] || '15–30h/week',
    financial_target:
      FINANCIAL_TARGET_LABELS[context.ventureArchetype || ''] || '$20k/month MRR',
    pushback: context.pushbackIntensity || 'moderate',
    domain_tenure_signal: domainSignal,
    tech_stack_signal: techSignal,
  };

  const selected: GeneratedProbe[] = [
    {
      id: mindsetProbeTemplates.zero_income_resilience.id,
      theme: mindsetProbeTemplates.zero_income_resilience.theme,
      prompt: mindsetProbeTemplates.zero_income_resilience.prompt,
      source: 'always',
    },
  ];

  // Priority: one tech + one tenure signal first, then commitment/pushback, then secondary audits.
  const candidates: Array<{ id: keyof typeof mindsetProbeTemplates; when: boolean }> = [
    { id: 'solution_first_bias', when: isTechTierHigh(context.functionalSuperpower) },
    { id: 'n1_employer_bias', when: (tenureYears ?? 0) >= 5 },
    {
      id: 'scope_compression',
      when:
        context.commitmentLevel === 'part_time' ||
        context.commitmentLevel === 'side_hustle',
    },
    { id: 'gatekeeper_receptivity', when: context.pushbackIntensity === 'high' },
    {
      id: 'architecture_over_customer',
      when: isTechTierHigh(context.functionalSuperpower),
    },
    { id: 'corporate_vs_startup_speed', when: (tenureYears ?? 0) >= 5 },
    { id: 'distribution_wedge', when: true },
  ];

  for (const candidate of candidates) {
    if (selected.length >= 5) break;
    if (!candidate.when) continue;
    if (selected.some((row) => row.id === candidate.id)) continue;
    const template = mindsetProbeTemplates[candidate.id];
    selected.push({
      id: template.id,
      theme: template.theme,
      prompt: interpolate(template.prompt, vars),
      source: 'rule',
    });
  }

  const fillers: Array<keyof typeof mindsetProbeTemplates> = [
    'distribution_wedge',
    'gatekeeper_receptivity',
    'scope_compression',
    'solution_first_bias',
    'n1_employer_bias',
  ];
  for (const id of fillers) {
    if (selected.length >= 5) break;
    if (selected.some((row) => row.id === id)) continue;
    const template = mindsetProbeTemplates[id];
    selected.push({
      id: template.id,
      theme: template.theme,
      prompt: interpolate(template.prompt, vars),
      source: 'rule',
    });
  }

  return selected.slice(0, 5);
}
