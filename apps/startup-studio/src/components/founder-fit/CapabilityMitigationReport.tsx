'use client';

import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  capabilityCompetencies,
  capabilityFormCopy,
} from '@/cms/founder-fit';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import type { CompetencyScoreResult } from '@/lib/founder-fit/scoring/competency';

function labelFor(id: string) {
  return capabilityCompetencies.find((c) => c.id === id)?.label.replace(/^\d+\.\s*/, '') || id;
}

function focusFor(id: string) {
  return capabilityCompetencies.find((c) => c.id === id)?.focus || '';
}

function bandChipColor(band: 'superpower' | 'core' | 'gap') {
  if (band === 'superpower') return 'success' as const;
  if (band === 'core') return 'primary' as const;
  return 'warning' as const;
}

type Props = {
  id: string;
  draft: Stage3CapabilityComplete;
  score: CompetencyScoreResult;
  founderProfileLabel?: string;
  ventureScopeLabel?: string;
};

export function CapabilityMitigationReport({
  id,
  draft,
  score,
  founderProfileLabel,
  ventureScopeLabel,
}: Props) {
  const superpowers = score.rows.filter((row) => row.band === 'superpower');
  const core = score.rows.filter((row) => row.band === 'core');
  const gaps = score.rows.filter((row) => row.band === 'gap');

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
        Workspace memory report
      </Typography>
      <Typography variant="h5" fontWeight={800} gutterBottom>
        {capabilityFormCopy.reportTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {capabilityFormCopy.bandsHelp}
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
          label={`Founder profile: ${founderProfileLabel || 'Capability audit in progress'}`}
          variant="outlined"
        />
        <Chip
          size="small"
          label={`Venture scope: ${ventureScopeLabel || 'Not set'}`}
          variant="outlined"
        />
        <Chip
          size="small"
          color={gaps.length ? 'warning' : 'success'}
          label={
            gaps.length
              ? `${gaps.length} critical gap${gaps.length === 1 ? '' : 's'} to mitigate`
              : 'No critical execution gaps'
          }
        />
      </Stack>

      <Divider sx={{ mb: 2.5 }} />

      <ReportSection
        title="1. Verified Superpowers"
        subtitle="Top unfair advantages (verified ≥ 8.5 / 10)"
        empty="No superpowers detected yet — keep building evidence in Stage 1 signals and self-eval honesty."
      >
        {superpowers.map((row, index) => (
          <CapabilityCard
            key={row.id}
            eyebrow={`Superpower ${index + 1}`}
            title={labelFor(row.id)}
            score={row.verified}
            band={row.band}
            lines={[
              `Evaluation focus: ${focusFor(row.id)}`,
              `Self ${row.self}/5 · Resume signal ${row.resumeSignal}/5 · Framework ${row.frameworkBenchmark}/5`,
              `Venture wedge: Lead with this capability as the early execution edge.`,
            ]}
          />
        ))}
      </ReportSection>

      <ReportSection
        title="2. Core Strengths"
        subtitle="Self-sufficient supporting capabilities (6.5–8.4 / 10)"
        empty="No core-band strengths yet."
      >
        {core.map((row, index) => (
          <CapabilityCard
            key={row.id}
            eyebrow={`Core strength ${index + 1}`}
            title={labelFor(row.id)}
            score={row.verified}
            band={row.band}
            lines={[
              `Evaluation focus: ${focusFor(row.id)}`,
              `Self ${row.self}/5 · Resume signal ${row.resumeSignal}/5 · Framework ${row.frameworkBenchmark}/5`,
            ]}
          />
        ))}
      </ReportSection>

      <ReportSection
        title="3. Critical Execution Gaps"
        subtitle="Primary venture failure risks if unmitigated (verified < 6.5 / 10)"
        empty="No critical gaps — strong baseline for Stage 4 FMF synthesis."
      >
        {gaps.map((row, index) => {
          const play = score.playbook.find((item) => item.gap === row.id);
          return (
            <CapabilityCard
              key={row.id}
              eyebrow={`${index === 0 ? 'Critical' : 'Secondary'} gap ${index + 1}`}
              title={labelFor(row.id)}
              score={row.verified}
              band={row.band}
              lines={[
                `Risk vector: ${focusFor(row.id)}`,
                `Self ${row.self}/5 · Resume signal ${row.resumeSignal}/5 · Framework ${row.frameworkBenchmark}/5`,
              ]}
            >
              {play ? (
                <Box
                  sx={{
                    mt: 1.5,
                    p: 1.5,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(245, 158, 11, 0.08)',
                    border: '1px solid',
                    borderColor: 'rgba(245, 158, 11, 0.25)',
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Automated gap mitigation routing
                  </Typography>
                  <Stack spacing={0.75}>
                    <MitigationLine label="Agent" value={play.agent} />
                    <MitigationLine label="Fractional / advisory" value={play.fractional} />
                    <MitigationLine label="Co-founder" value={play.cofounder} />
                    <MitigationLine label="Founder upskilling" value={play.upskill} />
                  </Stack>
                </Box>
              ) : null}
            </CapabilityCard>
          );
        })}
      </ReportSection>

      <ReportSection
        title="4. Ikigai Passion Synthesis"
        subtitle="Intrinsic alignment inputs that feed Stage 4 FMF synthesis"
      >
        <Stack spacing={1.5}>
          <IkigaiBlock
            label="Zero-capital domain (What You Love)"
            value={draft.ikigai.zeroCapitalProblem}
          />
          <IkigaiBlock
            label="Zero-income resilience domain"
            value={draft.ikigai.zeroIncomeResilience}
          />
          <IkigaiBlock label="Effortless work area" value={draft.ikigai.effortlessWork} />
        </Stack>
      </ReportSection>
    </Paper>
  );
}

function ReportSection({
  title,
  subtitle,
  empty,
  children,
}: {
  title: string;
  subtitle: string;
  empty?: string;
  children?: ReactNode;
}) {
  const childArray = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" fontWeight={800}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {subtitle}
      </Typography>
      {childArray.length ? (
        <Stack spacing={1.5}>{childArray}</Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">
          {empty}
        </Typography>
      )}
    </Box>
  );
}

function CapabilityCard({
  eyebrow,
  title,
  score,
  band,
  lines,
  children,
}: {
  eyebrow: string;
  title: string;
  score: number;
  band: 'superpower' | 'core' | 'gap';
  lines: string[];
  children?: ReactNode;
}) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1}
        sx={{ mb: 1 }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary">
            {eyebrow}
          </Typography>
          <Typography variant="subtitle1" fontWeight={800}>
            {title}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Chip size="small" color={bandChipColor(band)} label={band.replace('_', ' ')} />
          <Typography variant="subtitle1" fontWeight={800}>
            {score.toFixed(1)}
            <Typography component="span" variant="caption" color="text.secondary">
              {' '}
              / 10
            </Typography>
          </Typography>
        </Stack>
      </Stack>
      <Stack spacing={0.5}>
        {lines.map((line) => (
          <Typography key={line} variant="body2" color="text.secondary">
            {line}
          </Typography>
        ))}
      </Stack>
      {children}
    </Box>
  );
}

function MitigationLine({ label, value }: { label: string; value: string }) {
  return (
    <Typography variant="body2">
      <Box component="span" fontWeight={700}>
        {label}:{' '}
      </Box>
      {value}
    </Typography>
  );
}

function IkigaiBlock({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{
        p: 1.75,
        borderRadius: 1.5,
        bgcolor: 'grey.50',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        {label}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
        {value}
      </Typography>
    </Box>
  );
}
