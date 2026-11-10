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

const COMMITMENT_LABELS: Record<string, string> = {
  full_time: 'full-time',
  part_time: 'part-time',
  side_hustle: 'side-hustle',
};

const SUPERPOWER_LABELS: Record<string, string> = {
  full_stack_ai: 'full-stack / AI',
  enterprise_sales: 'enterprise sales',
  product_ux: 'product / UX',
  domain_ops: 'domain ops',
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
  const vars = {
    superpower: SUPERPOWER_LABELS[context.functionalSuperpower || ''] || 'technical',
    warm_network: WARM_LABELS[context.warmNetworkBand || ''] || 'limited',
    commitment: COMMITMENT_LABELS[context.commitmentLevel || ''] || 'part-time',
    venture_archetype: (context.ventureArchetype || 'venture').replace(/_/g, ' '),
    pushback: context.pushbackIntensity || 'moderate',
  };

  const selected: GeneratedProbe[] = [
    {
      id: mindsetProbeTemplates.zero_income_resilience.id,
      theme: mindsetProbeTemplates.zero_income_resilience.theme,
      prompt: mindsetProbeTemplates.zero_income_resilience.prompt,
      source: 'always',
    },
  ];

  // Priority: distinctive Stage 1 signals first (max one tech + one tenure), then fillers.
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

  // Fill remaining with distribution_wedge / gatekeeper fallbacks if rules under-fired.
  const fillers: Array<keyof typeof mindsetProbeTemplates> = [
    'distribution_wedge',
    'gatekeeper_receptivity',
    'scope_compression',
    'solution_first_bias',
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
