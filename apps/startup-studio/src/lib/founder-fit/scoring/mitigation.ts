import { capabilityMitigationPlaybook } from '@/cms/founder-fit';
import type { CompetencyId } from '@/lib/founder-fit/artifacts/stage3-schema';

export type MitigationPlaybookRow = {
  gap: CompetencyId;
  agent: string;
  fractional: string;
  cofounder: string;
  upskill: string;
  /** Primary routing summary used in compact tables / chips. */
  channel: string;
  action: string;
};

export function buildMitigationPlaybook(gaps: CompetencyId[]): MitigationPlaybookRow[] {
  return gaps.map((gap) => {
    const row = capabilityMitigationPlaybook[gap] || {
      agent: 'Route general agent assistance to this gap.',
      fractional: 'Book advisor office hours for this capability.',
      cofounder: 'Evaluate co-founder need only after Phase 2 discovery.',
      upskill: 'Define a 30-day practice plan for this gap.',
    };
    return {
      gap,
      agent: row.agent,
      fractional: row.fractional,
      cofounder: row.cofounder,
      upskill: row.upskill,
      channel: 'Agent + Fractional + Co-Founder + Upskill',
      action: row.agent,
    };
  });
}
