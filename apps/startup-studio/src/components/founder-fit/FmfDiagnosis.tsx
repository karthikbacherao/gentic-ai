'use client';

import { fmfFormCopy, founderFitIds } from '@/cms/founder-fit';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { NfxScoreRow } from '@/components/dashboard/diagnosis/NfxScoreRow';
import { FmfSynthesisReport } from '@/components/founder-fit/FmfSynthesisReport';
import { FMF_MATRIX_QUADRANTS } from '@/lib/founder-fit/scoring/matrix';
import type { Phase1MasterResult } from '@/lib/founder-fit/scoring/phase1-master';

type Props = {
  master: Phase1MasterResult;
  domainAnchors: {
    broadIndustry?: string;
    buyerClass?: string;
    primaryValueVector?: string;
  };
};

export function FmfDiagnosis({ master, domainAnchors }: Props) {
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
        xLabel: 'Founder–Market Fit →',
        yLabel: 'Market opportunity scale ↑',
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
        title="NFX 4-vector (auto-inherited)"
        items={[
          {
            id: `${ids.diagnosis}-nfx-domain`,
            label: 'Domain Expertise (30%)',
            value: master.nfx.domainExpertise,
          },
          {
            id: `${ids.diagnosis}-nfx-network`,
            label: 'Network Wedge (25%)',
            value: master.nfx.networkWedge,
          },
          {
            id: `${ids.diagnosis}-nfx-tech`,
            label: 'Tech Advantage (25%)',
            value: master.nfx.techAdvantage,
          },
          {
            id: `${ids.diagnosis}-nfx-resilience`,
            label: 'Resilience & Passion (20%)',
            value: master.nfx.resiliencePassion,
          },
        ]}
        compositeLabel="Composite"
        compositeValue={`${master.nfx.composite} / 5 → ${master.nfx.fmfPercent}%`}
      />

      <FmfSynthesisReport
        id={`${ids.diagnosis}-report`}
        master={master}
        domainAnchors={domainAnchors}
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
