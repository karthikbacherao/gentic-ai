'use client';

import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  fmfDomainOptions,
  fmfFormCopy,
  fmfTierCopy,
} from '@/cms/founder-fit';
import type { Phase1MasterResult } from '@/lib/founder-fit/scoring/phase1-master';

type Props = {
  id: string;
  master: Phase1MasterResult;
  domainAnchors: {
    broadIndustry?: string;
    broadIndustryOther?: string;
    buyerClass?: string;
    primaryValueVector?: string;
  };
};

function optionLabel(
  group: keyof typeof fmfDomainOptions,
  value?: string,
): string {
  if (!value) return '—';
  const match = fmfDomainOptions[group].find((row) => row.value === value);
  return match?.label || value;
}

function gateChipColor(gate: Phase1MasterResult['gate']) {
  if (gate === 'green') return 'success' as const;
  if (gate === 'yellow') return 'warning' as const;
  return 'error' as const;
}

export function FmfSynthesisReport({ id, master, domainAnchors }: Props) {
  const tierCopy = fmfTierCopy[master.tier];

  return (
    <Paper
      id={id}
      variant="outlined"
      sx={{
        p: { xs: 2, md: 3 },
        mb: 3,
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <Typography variant="overline" color="text.secondary" letterSpacing={1.2}>
        Phase 1 gateway report
      </Typography>
      <Typography variant="h5" fontWeight={800} gutterBottom>
        {fmfFormCopy.reportTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {fmfFormCopy.reportBandsHelp}
      </Typography>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        useFlexGap
        flexWrap="wrap"
        sx={{ mb: 2.5 }}
      >
        <Chip
          size="small"
          color={gateChipColor(master.gate)}
          label={`${master.gate.toUpperCase()} light · Ideation ${
            master.unlockIdeation ? 'unlocked' : 'blocked'
          }`}
        />
        <Chip
          size="small"
          variant="outlined"
          label={`FMF ${master.nfx.fmfPercent}% · ${tierCopy.label}`}
        />
        <Chip size="small" variant="outlined" label={master.matrix.quadrantLabel} />
      </Stack>

      <Divider sx={{ mb: 2.5 }} />

      <ReportSection title="1. Domain Anchor Lock" subtitle="Macro parameters for Phase 2 search">
        <KeyLine
          label="Broad industry"
          value={
            domainAnchors.broadIndustry === 'other' && domainAnchors.broadIndustryOther?.trim()
              ? domainAnchors.broadIndustryOther.trim()
              : optionLabel('broadIndustry', domainAnchors.broadIndustry)
          }
        />
        <KeyLine
          label="Target buyer class"
          value={optionLabel('buyerClass', domainAnchors.buyerClass)}
        />
        <KeyLine
          label="Primary value vector"
          value={optionLabel('primaryValueVector', domainAnchors.primaryValueVector)}
        />
      </ReportSection>

      <ReportSection
        title="2. NFX 4-Vector Profile"
        subtitle="Public NFX vectors synthesized from Stages 1–3 into your FMF score"
      >
        <Stack spacing={1}>
          <VectorLine label="Domain Expertise" value={master.nfx.domainExpertise} />
          <VectorLine label="Network Wedge" value={master.nfx.networkWedge} />
          <VectorLine label="Tech Advantage" value={master.nfx.techAdvantage} />
          <VectorLine label="Resilience & Passion" value={master.nfx.resiliencePassion} />
          <Box
            sx={{
              mt: 1,
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: 'grey.50',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="subtitle2" fontWeight={800}>
              Founder–Market Fit: {master.nfx.fmfPercent}% · {tierCopy.label}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Individual NFX vectors are shown for review; the overall FMF score drives stage gates.
            </Typography>
          </Box>
        </Stack>
      </ReportSection>

      <ReportSection
        title="3. 2×2 Market Opportunity vs. Founder Fit"
        subtitle="Quadrant placement drives workspace stage-gate protocol"
      >
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Matrix placement
          </Typography>
          <Typography variant="subtitle1" fontWeight={800} gutterBottom>
            {master.matrix.quadrantLabel}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Strategic profile: {master.matrix.strategicProfile}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Market scale: {master.matrix.marketScaleHigh ? 'High' : 'Low'} · Founder fit:{' '}
            {master.matrix.fmfHigh ? 'High' : 'Low'}
          </Typography>
          <Typography variant="body2">
            <Box component="span" fontWeight={700}>
              Workspace protocol:{' '}
            </Box>
            {master.matrix.protocol}
          </Typography>
        </Box>
      </ReportSection>

      <ReportSection
        title="4. FMF Tier & Stage-Gate Enforcement"
        subtitle={`${tierCopy.range} · ${tierCopy.label}`}
      >
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {tierCopy.protocol}
        </Typography>
        <Typography variant="body2">{master.gateCopy}</Typography>
      </ReportSection>

      <ReportSection
        title="5. Phase 2 Ideation Search Parameters"
        subtitle="Locked into the Phase 1 Master Artifact on completion"
      >
        <KeyLine label="Search boundary" value={master.phase2.searchBoundary} />
        <KeyLine
          label="Allowed business models"
          value={master.phase2.allowedBusinessModels.join(', ')}
        />
        <KeyLine
          label="Recommended ideation frameworks"
          value={master.phase2.recommendedFrameworks.join(' · ')}
        />
        <KeyLine
          label="Disqualified paths"
          value={master.phase2.disqualifiedPaths.join(', ') || 'None'}
        />
        <KeyLine label="Max MVP build days" value={String(master.phase2.maxBuildDays)} />
        <KeyLine
          label="Gap mitigations attached"
          value={master.phase2.mitigationsAttached ? 'Yes' : 'No'}
        />
      </ReportSection>
    </Paper>
  );
}

function ReportSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" fontWeight={800}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {subtitle}
      </Typography>
      <Stack spacing={1}>{children}</Stack>
    </Box>
  );
}

function KeyLine({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 1.5,
        bgcolor: 'grey.50',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} sx={{ whiteSpace: 'pre-wrap' }}>
        {value}
      </Typography>
    </Box>
  );
}

function VectorLine({ label, value }: { label: string; value: number }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography variant="body2">{label}</Typography>
      <Typography variant="subtitle2" fontWeight={800}>
        {value} / 5
      </Typography>
    </Stack>
  );
}
