'use client';

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Container,
  IconButton,
  InputAdornment,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import { LineChart } from '@mui/x-charts/LineChart';
import type { HomepageV2Option } from './version';

type ValueArchitectureSectionProps = {
  option: HomepageV2Option;
};

const NAVY = '#0f172a';
const VIOLET = '#7c3aed';
const BLUE = '#2563eb';
const EMERALD = '#059669';
const AHT_MINUTES = 5;
const AGENT_EFFICIENCY_FACTOR = 0.38;

const DRIVER_WEIGHTS = {
  prescreening: 0.2,
  l1Triage: 0.2,
  repetitiveQueries: 0.4,
  leadQualification: 0.2,
} as const;

const clampPct = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

export default function ValueArchitectureSection({ option }: ValueArchitectureSectionProps) {
  void option;

  const [monthlyConversations, setMonthlyConversations] = React.useState(12000);
  const [hourlyStaffRate, setHourlyStaffRate] = React.useState(22);
  const [prescreeningPct, setPrescreeningPct] = React.useState(30);
  const [l1TriagePct, setL1TriagePct] = React.useState(40);
  const [repetitiveQueriesPct, setRepetitiveQueriesPct] = React.useState(75);
  const [leadQualificationPct, setLeadQualificationPct] = React.useState(50);

  const baselineTotalMinutes = monthlyConversations * AHT_MINUTES;
  const automationFraction =
    DRIVER_WEIGHTS.prescreening * (prescreeningPct / 100) +
    DRIVER_WEIGHTS.l1Triage * (l1TriagePct / 100) +
    DRIVER_WEIGHTS.repetitiveQueries * (repetitiveQueriesPct / 100) +
    DRIVER_WEIGHTS.leadQualification * (leadQualificationPct / 100);

  const agentMinutes = baselineTotalMinutes * automationFraction;
  const humanMinutes = Math.max(0, baselineTotalMinutes - agentMinutes);
  const assistedTotalMinutes = humanMinutes + agentMinutes * AGENT_EFFICIENCY_FACTOR;
  const effectiveSavingsMinutes = Math.max(0, baselineTotalMinutes - assistedTotalMinutes);
  const annualSavings = monthlyConversations * 12 * (AHT_MINUTES / 60) * hourlyStaffRate * automationFraction;

  const chartPoints = React.useMemo(() => {
    const multipliers = [0.5, 0.7, 0.9, 1.1, 1.3, 1.5];
    return multipliers.map((m) => {
      const volume = Math.max(2000, Math.min(40000, Math.round((monthlyConversations * m) / 500) * 500));
      const totalMinutesAtVolume = volume * AHT_MINUTES;
      const agentAtVolume = totalMinutesAtVolume * automationFraction;
      const humanAtVolume = Math.max(0, totalMinutesAtVolume - agentAtVolume);
      const assistedAtVolume = humanAtVolume + agentAtVolume * AGENT_EFFICIENCY_FACTOR;
      const savingsMinutesAtVolume = Math.max(0, totalMinutesAtVolume - assistedAtVolume);
      const effectiveCostSavings = (savingsMinutesAtVolume / 60) * hourlyStaffRate;
      return {
        volume,
        agentMinutes: agentAtVolume,
        humanMinutes: humanAtVolume,
        effectiveCostSavings,
      };
    });
  }, [monthlyConversations, automationFraction, hourlyStaffRate]);

  return (
    <Box sx={{ py: { xs: 7, md: 9 }, background: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={2.2} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Value Architecture
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Hybrid Agent + Human value model
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 920 }}>
            Model cumulative time saved through prescreening calls, lead qualification, repetitive query automation,
            and L1 triage. Total workload is split as <strong>Agent Minutes + Human Minutes</strong> so teams can
            visualize operational relief and service quality gains.
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.2} alignItems="stretch">
          <Card sx={{ flex: { md: '1 1 48%' }, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 2, md: 2.4 } }}>
              <Typography sx={{ fontWeight: 800, color: NAVY, mb: 1.5 }}>ROI Calculator</Typography>
              <Stack spacing={2.2}>
                <SliderRow
                  label={`Call volume (monthly): ${monthlyConversations.toLocaleString()}`}
                  value={monthlyConversations}
                  min={2000}
                  max={40000}
                  step={500}
                  onChange={setMonthlyConversations}
                />
                <SliderRow
                  label={`Current hourly staff rate: $${hourlyStaffRate}/hr`}
                  value={hourlyStaffRate}
                  min={8}
                  max={80}
                  step={1}
                  onChange={setHourlyStaffRate}
                />

                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 13.5, color: '#334155', mb: 0.9 }}>
                    Automation % (by workflow)
                  </Typography>
                  <Box
                    sx={{
                      mt: 0.6,
                      px: { xs: 0.2, sm: 0.4 },
                      py: 0.2,
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                      gap: 1.15,
                    }}
                  >
                    <PercentInput label="Prescreening" value={prescreeningPct} onChange={setPrescreeningPct} />
                    <PercentInput label="L1 Triage" value={l1TriagePct} onChange={setL1TriagePct} />
                    <PercentInput
                      label="Repetitive Query Handling"
                      value={repetitiveQueriesPct}
                      onChange={setRepetitiveQueriesPct}
                    />
                    <PercentInput label="Lead Qualification" value={leadQualificationPct} onChange={setLeadQualificationPct} />
                  </Box>
                  <Typography sx={{ mt: 1, color: '#64748b', fontSize: 12.8, lineHeight: 1.5 }}>
                    These fields represent how much of each workflow is handled autonomously by agents. The model
                    combines them using weighted contribution (Prescreening 20% + L1 Triage 20% + Repetitive Query
                    Handling 40% + Lead Qualification 20%) to derive overall automation capture used in savings and
                    workload calculations.
                  </Typography>
                </Box>

                <Box sx={{ pt: 0.8 }}>
                  <Typography sx={{ color: '#64748b', fontWeight: 700, fontSize: 12.5 }}>
                    Total Annual Savings (modeled)
                  </Typography>
                  <Typography sx={{ color: EMERALD, fontWeight: 900, fontSize: { xs: '2.05rem', md: '2.45rem' }, lineHeight: 1.1 }}>
                    ${Math.round(annualSavings).toLocaleString()}
                  </Typography>
                  <Typography sx={{ mt: 0.9, color: '#64748b', fontSize: 12.8, lineHeight: 1.5 }}>
                    Annual savings = monthly calls × 12 × average handle time (hours) × hourly staff rate ×{' '}
                    {Math.round(automationFraction * 100)}% automation capture. AHT held at 5 minutes for this model;
                    adjust in a full ROI workshop.
                  </Typography>
                  <Typography sx={{ mt: 0.8, color: '#64748b', fontSize: 12.6, lineHeight: 1.55 }}>
                    Interpretation guide: the left Y-axis tracks workload minutes (Human and Agent), while the right
                    Y-axis tracks effective cost savings in dollars. As call volume on the X-axis increases, a healthy
                    profile shows Human Minutes flattening or growing slower than total demand, Agent Minutes scaling
                    to absorb repetitive work, and Effective Cost Savings rising steadily. If the green savings line is
                    shallow, increase automation capture inputs (especially repetitive query handling) to model higher
                    operational leverage.
                  </Typography>
                  <Typography sx={{ mt: 0.65, color: '#94a3b8', fontSize: 12.2, lineHeight: 1.5 }}>
                    Note: this is a directional planning model, not an accounting statement. Final ROI should include
                    handling variance by channel, escalation rates, implementation costs, and quality guardrails.
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          <Stack spacing={2.2} sx={{ flex: { md: '1 1 52%' }, minWidth: 0 }}>
            <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent sx={{ p: { xs: 2, md: 2.4 } }}>
                <Typography sx={{ fontWeight: 800, color: NAVY, mb: 1.2 }}>Total Minutes Model</Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, color: NAVY }}>Metric</TableCell>
                      <TableCell sx={{ fontWeight: 800, color: NAVY }} align="right">
                        Minutes / month
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Total baseline minutes</TableCell>
                      <TableCell align="right">{Math.round(baselineTotalMinutes).toLocaleString()}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: VIOLET }}>Agent Minutes</TableCell>
                      <TableCell align="right" sx={{ color: VIOLET, fontWeight: 800 }}>
                        {Math.round(agentMinutes).toLocaleString()}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: BLUE }}>Human Minutes</TableCell>
                      <TableCell align="right" sx={{ color: BLUE, fontWeight: 800 }}>
                        {Math.round(humanMinutes).toLocaleString()}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: EMERALD }}>Effective savings with agent</TableCell>
                      <TableCell align="right" sx={{ color: EMERALD, fontWeight: 900 }}>
                        {Math.round(effectiveSavingsMinutes).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                <Typography sx={{ mt: 1.4, color: '#64748b', fontSize: 13.5 }}>
                  Effective savings accounts for faster autonomous handling (agent minute weighted at 38% of baseline
                  effort).
                </Typography>
              </CardContent>
            </Card>

            <HybridTrendChart data={chartPoints} />
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: 13.5, color: '#334155', mb: 0.6 }}>{label}</Typography>
      <Slider min={min} max={max} step={step} value={value} onChange={(_, v) => onChange(v as number)} sx={{ color: '#7c3aed' }} />
    </Box>
  );
}

function PercentInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <TextField
      label={label}
      value={value}
      onChange={(e) => onChange(clampPct(Number(e.target.value || 0)))}
      size="small"
      type="number"
      inputProps={{ min: 0, max: 100 }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Stack direction="row" spacing={0.2}>
              <IconButton size="small" aria-label={`decrease ${label}`} onClick={() => onChange(clampPct(value - 1))}>
                <RemoveRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
              <IconButton size="small" aria-label={`increase ${label}`} onClick={() => onChange(clampPct(value + 1))}>
                <AddRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Stack>
          </InputAdornment>
        ),
        endAdornment: (
          <InputAdornment position="end">
            <Typography sx={{ color: '#64748b', fontSize: 12 }}>%</Typography>
          </InputAdornment>
        ),
      }}
      sx={{ '& input': { fontWeight: 700 } }}
    />
  );
}

function HybridTrendChart({
  data,
}: {
  data: Array<{ volume: number; agentMinutes: number; humanMinutes: number; effectiveCostSavings: number }>;
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const chartHeight = isMobile ? 240 : 280;

  const xData = data.map((d) => d.volume);
  const humanSeries = data.map((d) => Math.round(d.humanMinutes));
  const agentSeries = data.map((d) => Math.round(d.agentMinutes));
  const savingsSeries = data.map((d) => Math.round(d.effectiveCostSavings));

  return (
    <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.4 } }}>
        <Typography sx={{ fontWeight: 800, color: NAVY }}>X: Call volume | Y1: Minutes | Y2: Effective savings ($)</Typography>
        <Box sx={{ mt: 1.2, height: chartHeight, mx: { xs: -1, sm: -0.5, md: -0.75 } }}>
          <LineChart
            height={chartHeight}
            xAxis={[
              {
                data: xData,
                scaleType: 'linear',
                label: 'Call volume',
                valueFormatter: (v) => Number(v).toLocaleString(),
              },
            ]}
            yAxis={[
              {
                id: 'minutes',
                label: 'Minutes',
                valueFormatter: (v) => `${Math.round(Number(v)).toLocaleString()}`,
              },
              {
                id: 'currency',
                position: 'right',
                width: 80,
                label: 'Savings ($)',
                valueFormatter: (v) => `$${Math.round(Number(v)).toLocaleString()}`,
              },
            ]}
            series={[
              { yAxisId: 'minutes', data: humanSeries, label: 'Human Minutes', color: BLUE, curve: 'linear' },
              {
                yAxisId: 'minutes',
                data: agentSeries,
                label: 'Agent Minutes',
                color: VIOLET,
                curve: 'linear',
                showMark: true,
              },
              {
                yAxisId: 'currency',
                data: savingsSeries,
                label: 'Effective Cost Savings $',
                color: EMERALD,
                curve: 'linear',
                showMark: true,
              },
            ]}
            margin={{ left: 34, right: 72, top: 14, bottom: 32 }}
            grid={{ vertical: true, horizontal: true }}
            sx={{
              height: chartHeight,
              '& .MuiMarkElement-root': {
                strokeWidth: 1.8,
                r: 3.5,
                fill: '#ffffff',
              },
            }}
          />
        </Box>
        <Stack direction="row" spacing={1.2} useFlexGap flexWrap="wrap" sx={{ mt: 1.2 }}>
          <Legend label="Human Minutes (decreasing)" color={BLUE} />
          <Legend label="Agent Minutes (increasing)" color={VIOLET} />
          <Legend label="Effective Cost Savings $ (increasing)" color={EMERALD} />
        </Stack>
      </CardContent>
    </Card>
  );
}

function Legend({ label, color }: { label: string; color: string }) {
  return (
    <Stack direction="row" spacing={0.6} alignItems="center">
      <Box sx={{ width: 10, height: 10, borderRadius: 10, bgcolor: color }} />
      <Typography sx={{ fontSize: 12.5, color: '#475569' }}>{label}</Typography>
    </Stack>
  );
}
