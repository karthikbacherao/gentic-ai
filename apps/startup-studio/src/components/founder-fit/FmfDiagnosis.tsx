'use client';

import { fmfFormCopy, founderFitIds } from '@/cms/founder-fit';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { NfxScoreRow } from '@/components/dashboard/diagnosis/NfxScoreRow';
import { FMF_MATRIX_QUADRANTS } from '@/lib/founder-fit/scoring/matrix';
import type { Phase1MasterResult } from '@/lib/founder-fit/scoring/phase1-master';

type Props = {
  master: Phase1MasterResult;
};

export function FmfDiagnosis({ master }: Props) {
  const ids = founderFitIds.section('fmf');
  const tone =
    master.gate === 'green' ? 'success' : master.gate === 'yellow' ? 'warning' : 'error';

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="FMF Synthesis diagnosis"
      body={master.diagnosticSummary}
      visual={{
        id: `${ids.visual}-diagnosis`,
        type: 'matrix_2x2',
        ariaLabel: 'Market opportunity versus founder-market fit matrix',
        caption: `Highlighted: ${master.matrix.quadrantLabel}`,
        highlightQuadrantId: master.matrix.quadrant,
        quadrants: [...FMF_MATRIX_QUADRANTS],
        xLabel: 'Market scale →',
        yLabel: 'Founder–Market Fit ↑',
      }}
      banner={{
        id: `${ids.diagnosis}-banner`,
        tone,
        title: `FMF tier: ${master.tier} (${master.nfx.fmfPercent}%)`,
        body: master.gateCopy,
      }}
    >
      <NfxScoreRow
        id={`${ids.diagnosis}-nfx`}
        title="NFX 4-vector"
        items={[
          {
            id: `${ids.diagnosis}-nfx-domain`,
            label: 'Domain (30%)',
            value: master.nfx.domainExpertise,
          },
          {
            id: `${ids.diagnosis}-nfx-network`,
            label: 'Network (25%)',
            value: master.nfx.networkWedge,
          },
          {
            id: `${ids.diagnosis}-nfx-tech`,
            label: 'Tech (25%)',
            value: master.nfx.techAdvantage,
          },
          {
            id: `${ids.diagnosis}-nfx-resilience`,
            label: 'Resilience (20%)',
            value: master.nfx.resiliencePassion,
          },
        ]}
        compositeLabel="Composite"
        compositeValue={`${master.nfx.composite} / 5 → ${master.nfx.fmfPercent}%`}
      />

      <KeyValueList
        id={`${ids.diagnosis}-phase2`}
        title="Phase 2 Ideation parameters"
        items={[
          {
            id: `${ids.diagnosis}-search`,
            label: 'Search boundary',
            value: master.phase2.searchBoundary,
          },
          {
            id: `${ids.diagnosis}-disqualified`,
            label: 'Disqualified paths',
            value: master.phase2.disqualifiedPaths.join(', ') || 'None',
          },
          {
            id: `${ids.diagnosis}-max-days`,
            label: 'Max build days',
            value: String(master.phase2.maxBuildDays),
          },
          {
            id: `${ids.diagnosis}-mitigations`,
            label: 'Mitigations attached',
            value: master.phase2.mitigationsAttached ? 'Yes' : 'No',
          },
        ]}
      />

      {master.gate === 'red' ? (
        <Callout
          id={`${ids.diagnosis}-red-callout`}
          tone="error"
          role="alert"
          title={fmfFormCopy.redRemediationTitle}
          body={fmfFormCopy.redRemediationBody}
        />
      ) : (
        <Callout
          id={`${ids.diagnosis}-unlock-callout`}
          tone={master.gate === 'green' ? 'success' : 'warning'}
          title={master.gate === 'green' ? 'Ready to unlock Ideation' : 'Conditional unlock'}
          body={fmfFormCopy.unlockedIdeationHint}
        />
      )}
    </DiagnosisLayout>
  );
}
