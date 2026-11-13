import type { InterviewRecord } from '@/lib/problem-validation/artifacts/board-schema';
import type { SynthesisDraft } from '@/lib/problem-validation/artifacts/phase4-master-schema';

/**
 * Stub JTBD synthesis from passed Mom Test interviews.
 */
export function synthesizeJtbdFromInterviews(
  interviews: InterviewRecord[],
): SynthesisDraft {
  const passed = interviews.filter((i) => i.momTestPass && i.evidence);
  const tools = new Map<string, number>();
  for (const row of passed) {
    const key = row.evidence?.workaroundTools || 'Unspecified workaround';
    tools.set(key, (tools.get(key) || 0) + 1);
  }
  const total = Math.max(passed.length, 1);
  const primaryAlternatives = [...tools.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({
      name,
      adoptionSharePercent: Math.round((count / total) * 100),
      functionalFailureMode: `Buyers still rely on ${name} with manual rework and missed edge cases.`,
      emotionalFriction: 'Anxiety about errors, delays, or audit surprises.',
      socialFriction: 'Embarrassment when stakeholders spot mistakes.',
    }));

  if (!primaryAlternatives.length) {
    primaryAlternatives.push({
      name: 'Status-quo spreadsheets / manual process',
      adoptionSharePercent: 100,
      functionalFailureMode: 'Manual workarounds dominate until a better hire for the job appears.',
      emotionalFriction: 'Fatigue and anxiety under deadline pressure.',
      socialFriction: 'Team blame when numbers do not reconcile.',
    });
  }

  const costNotes = passed
    .map((p) => p.evidence?.hardCostNotes || '')
    .filter(Boolean)
    .slice(0, 3)
    .join('; ');

  const universalFrictionPoints = [
    {
      id: 'FRIC-01',
      title: 'Human error & rework drag',
      detail:
        costNotes ||
        'Senior time spent re-checking junior or outsourced extraction / data entry.',
      switchingTrigger: 'Batch volume spike or upcoming audit / diligence deadline.',
      jtbdDimensions: ['functional', 'emotional'] as Array<
        'functional' | 'emotional' | 'social'
      >,
    },
    {
      id: 'FRIC-02',
      title: 'Cost & turnaround latency of alternatives',
      detail: 'External help or overtime is expensive and still slow under compressed windows.',
      switchingTrigger: 'Rush fees or a missed competitive deadline.',
      jtbdDimensions: ['functional', 'social'] as Array<'functional' | 'emotional' | 'social'>,
    },
    {
      id: 'FRIC-03',
      title: 'System ingestion / formatting disconnect',
      detail: 'Extracted data does not flow cleanly into systems of record without re-keying.',
      switchingTrigger: 'Period-end consolidation exposing mismatches or leakage.',
      jtbdDimensions: ['functional'] as Array<'functional' | 'emotional' | 'social'>,
    },
  ];

  return {
    primaryAlternatives,
    universalFrictionPoints,
    fourForces: {
      push: 'Verified past-behavior pain, hours, and $ leakage from interviews.',
      pull: 'Same-day structured output with traceable source evidence.',
      anxiety: 'Fear of wrong extraction without human-verifiable citations.',
      habit: 'Muscle memory around existing spreadsheets / vendor workflows.',
    },
    criticalAdoptionAnxiety:
      'Buyers need source-document traceability before trusting automation.',
  };
}
