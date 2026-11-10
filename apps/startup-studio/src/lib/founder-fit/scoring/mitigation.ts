import { capabilityMitigationPlaybook } from '@/cms/founder-fit';
import type { CompetencyId } from '@/lib/founder-fit/artifacts/stage3-schema';

export function buildMitigationPlaybook(
  gaps: CompetencyId[],
): Array<{ gap: CompetencyId; channel: string; action: string }> {
  return gaps.map((gap) => {
    const row = capabilityMitigationPlaybook[gap] || {
      channel: 'General coaching',
      action: 'Define a 30-day practice plan for this gap.',
    };
    return { gap, channel: row.channel, action: row.action };
  });
}
