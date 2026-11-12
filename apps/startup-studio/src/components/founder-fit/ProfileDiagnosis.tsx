'use client';

import { founderFitIds, profileOptions } from '@/cms/founder-fit';
import { ChipRow } from '@/components/dashboard/diagnosis/ChipRow';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import {
  deriveKingScore,
  type Stage1ProfileDraft,
} from '@/lib/founder-fit/artifacts/stage1-schema';

function labelFor(
  options: readonly { value: string; label: string }[],
  value?: string,
): string {
  return options.find((o) => o.value === value)?.label || value || '—';
}

export function ProfileDiagnosis({ draft }: { draft: Stage1ProfileDraft }) {
  const ids = founderFitIds.section('profile');
  const kingScore = deriveKingScore(draft.governance || {});

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="Profile & Ambition diagnosis"
      body="Review your baseline before locking Stage 1. You can go back to edit the questionnaire."
      visual={{
        id: `${ids.visual}-diagnosis`,
        type: 'matrix_2x2',
        ariaLabel: 'Rich versus King orientation',
        caption: `Orientation leaning: ${draft.governance.richVsKing === 'king' ? 'King' : draft.governance.richVsKing === 'rich' ? 'Rich' : 'Unset'} (score ${kingScore})`,
        highlightQuadrantId:
          draft.governance.richVsKing === 'king'
            ? 'autonomy'
            : draft.governance.richVsKing === 'rich'
              ? 'rich'
              : undefined,
      }}
      banner={{
        id: `${ids.diagnosis}-banner`,
        tone: 'info',
        title: 'Ready to lock Profile & Ambition',
        body: 'Locking writes your Stage 1 artifact and commits workspace facts for later steps.',
      }}
    >
      <KeyValueList
        id={`${ids.diagnosis}-mirror`}
        title="Profile mirror"
        items={[
          {
            id: `${ids.diagnosis}-mirror-domain`,
            label: 'Domain tenure',
            value: draft.mirror.domainTenure || '—',
          },
          {
            id: `${ids.diagnosis}-mirror-tech`,
            label: 'Tech stack',
            value: draft.mirror.techStack || '—',
          },
          {
            id: `${ids.diagnosis}-mirror-dist`,
            label: 'Distribution',
            value: draft.mirror.distribution || '—',
          },
        ]}
      />
      <KeyValueList
        id={`${ids.diagnosis}-baselines`}
        title="Baselines"
        items={[
          {
            id: `${ids.diagnosis}-superpower`,
            label: 'Superpower',
            value: labelFor(profileOptions.superpowers, draft.baselines.functionalSuperpower),
          },
          {
            id: `${ids.diagnosis}-warm`,
            label: 'Warm network',
            value: labelFor(profileOptions.warmNetwork, draft.baselines.warmNetworkBand),
          },
          {
            id: `${ids.diagnosis}-runway`,
            label: 'Runway',
            value:
              draft.baselines.runwayMonths != null
                ? `${draft.baselines.runwayMonths} months`
                : '—',
          },
          {
            id: `${ids.diagnosis}-commitment`,
            label: 'Commitment',
            value: labelFor(profileOptions.commitment, draft.baselines.commitmentLevel),
          },
          {
            id: `${ids.diagnosis}-budget`,
            label: 'Validation budget',
            value: labelFor(profileOptions.validationBudget, draft.baselines.validationBudget),
          },
          {
            id: `${ids.diagnosis}-market-region`,
            label: 'Primary market region',
            value: labelFor(
              profileOptions.primaryMarketRegion,
              draft.baselines.primaryMarketRegion,
            ),
          },
        ]}
      />
      <ChipRow
        id={`${ids.diagnosis}-governance-chips`}
        title="Governance"
        chips={[
          {
            id: `${ids.diagnosis}-chip-archetype`,
            label: labelFor(profileOptions.ventureArchetype, draft.governance.ventureArchetype),
            tone: 'primary',
          },
          {
            id: `${ids.diagnosis}-chip-rvk`,
            label: labelFor(profileOptions.richVsKing, draft.governance.richVsKing),
          },
          {
            id: `${ids.diagnosis}-chip-dilution`,
            label: labelFor(profileOptions.dilution, draft.governance.dilutionOpenness),
          },
          {
            id: `${ids.diagnosis}-chip-king-score`,
            label: `King score ${kingScore}`,
            tone: 'success',
          },
        ]}
      />
      <ChipRow
        id={`${ids.diagnosis}-agent-chips`}
        title="Agent mode"
        chips={[
          ...(draft.agentMode.selectedSuperpowers || []).map((value) => ({
            id: `${ids.diagnosis}-chip-agent-${value}`,
            label: labelFor(profileOptions.agentSuperpowers, value),
            tone: 'primary' as const,
          })),
          {
            id: `${ids.diagnosis}-chip-pushback`,
            label: labelFor(profileOptions.pushback, draft.agentMode.pushbackIntensity),
            tone: 'warning' as const,
          },
        ]}
      />
    </DiagnosisLayout>
  );
}
