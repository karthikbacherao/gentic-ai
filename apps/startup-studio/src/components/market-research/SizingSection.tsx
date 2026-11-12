'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { marketResearchCopy, marketResearchIds } from '@/cms/market-research';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { ConfidenceBarsChart } from '@/components/market-research/charts/ConfidenceBarsChart';
import { DivergenceCompareChart } from '@/components/market-research/charts/DivergenceCompareChart';
import { PorterRadarChart } from '@/components/market-research/charts/PorterRadarChart';
import { TamSamSomBarChart } from '@/components/market-research/charts/TamSamSomBarChart';
import type { Phase3Master } from '@/lib/market-research/artifacts/phase3-master-schema';
import type { AssumptionSliderBand } from '@/lib/market-research/sizing/assumption-bands';

export type SizingAssumptions = {
  targetAcvUsd: number;
  captureRatePct: number;
  /** Display % for value share (e.g. 12.5); converted to fraction on compute. */
  valueCaptureShareDisplayPct: number;
};

type Props = {
  value: Phase3Master | null;
  locked: boolean;
  computing: boolean;
  bands: AssumptionSliderBand[];
  assumptions: SizingAssumptions | null;
  onAssumptionsChange: (next: SizingAssumptions) => void;
  onCompute: () => void;
  onLock: () => void;
  onBack: () => void;
};

function money(n: number) {
  return `$${n.toLocaleString('en-US')}`;
}

export function SizingSection({
  value,
  locked,
  computing,
  bands,
  assumptions,
  onAssumptionsChange,
  onCompute,
  onLock,
  onBack,
}: Props) {
  const ids = marketResearchIds.section('sizing');

  const sliderPanel =
    !locked && assumptions && bands.length > 0 ? (
      <Stack spacing={2} id={ids.field('assumption-sliders')}>
        <Typography variant="subtitle1" fontWeight={700}>
          {marketResearchCopy.assumptionSlidersTitle}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {marketResearchCopy.assumptionSlidersHelp}
        </Typography>
        {bands.map((band) => {
          const valueNow =
            band.key === 'target_acv_usd'
              ? assumptions.targetAcvUsd
              : band.key === 'capture_rate_pct'
                ? assumptions.captureRatePct
                : assumptions.valueCaptureShareDisplayPct;
          return (
            <Stack key={band.key} spacing={0.5}>
              <Typography variant="body2" fontWeight={600} id={ids.field(`${band.key}-label`)}>
                {band.label}:{' '}
                {band.unit === 'usd'
                  ? money(Math.round(valueNow))
                  : `${valueNow.toFixed(band.key === 'capture_rate_pct' ? 2 : 1)}%`}
              </Typography>
              <Slider
                id={ids.field(band.key)}
                size="small"
                min={band.min}
                max={band.max}
                step={band.unit === 'usd' ? 100 : band.key === 'capture_rate_pct' ? 0.05 : 0.1}
                value={valueNow}
                aria-labelledby={ids.field(`${band.key}-label`)}
                valueLabelDisplay="auto"
                onChange={(_, next) => {
                  const n = Array.isArray(next) ? next[0] : next;
                  if (band.key === 'target_acv_usd') {
                    onAssumptionsChange({ ...assumptions, targetAcvUsd: n });
                  } else if (band.key === 'capture_rate_pct') {
                    onAssumptionsChange({ ...assumptions, captureRatePct: n });
                  } else {
                    onAssumptionsChange({
                      ...assumptions,
                      valueCaptureShareDisplayPct: n,
                    });
                  }
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Band {band.min}
                {band.unit === 'usd' ? '' : '%'} – {band.max}
                {band.unit === 'usd' ? '' : '%'}
              </Typography>
            </Stack>
          );
        })}
        <Button
          id={ids.field('apply-sliders')}
          variant="outlined"
          disabled={computing}
          onClick={onCompute}
          sx={{ alignSelf: 'flex-start' }}
        >
          {marketResearchCopy.recomputeWithSlidersLabel}
        </Button>
      </Stack>
    ) : null;

  if (!value) {
    return (
      <Stack id={ids.form} spacing={2}>
        <Typography variant="h5" fontWeight={700}>
          Constrained TAM / SAM / SOM
        </Typography>
        <Alert severity="info">{marketResearchCopy.sizingEmptyState}</Alert>
        {sliderPanel}
        <Stack direction="row" spacing={1.5} justifyContent="flex-end">
          <Button id={ids.back} variant="outlined" onClick={onBack} disabled={computing}>
            Back
          </Button>
          <Button
            id={ids.continue}
            variant="contained"
            disabled={computing}
            onClick={onCompute}
          >
            {marketResearchCopy.computeSizingLabel}
          </Button>
        </Stack>
      </Stack>
    );
  }

  const verdict = value.executiveVerdict.stageGate;

  return (
    <Stack id={ids.report} spacing={2.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Typography variant="h5" fontWeight={700}>
          Phase 3 Market Sizing Report
        </Typography>
        <Chip
          size="small"
          color={
            verdict.recommendation === 'go'
              ? 'success'
              : verdict.recommendation === 'pivot'
                ? 'warning'
                : 'error'
          }
          label={locked ? `LOCKED · ${verdict.label}` : verdict.label}
        />
      </Stack>

      <Typography variant="body2" color="text.secondary">
        {marketResearchCopy.sizingHelp}
      </Typography>

      {sliderPanel}
      {sliderPanel ? <Divider /> : null}

      <KeyValueList
        id={ids.field('verdict')}
        title="Executive verdict"
        items={[
          {
            id: ids.field('recommendation'),
            label: 'Recommendation',
            value: `${verdict.recommendation} — ${verdict.label}`,
          },
          {
            id: ids.field('method'),
            label: 'Primary method',
            value: verdict.primaryMethod,
          },
          {
            id: ids.field('confidence'),
            label: 'Confidence',
            value: `${value.executiveVerdict.overallConfidencePct}% (${value.executiveVerdict.confidenceBand})`,
          },
        ]}
      />

      <Stack spacing={0.5}>
        {value.executiveVerdict.thesisBullets.map((b, i) => (
          <Typography key={i} variant="body2">
            • {b}
          </Typography>
        ))}
      </Stack>

      <Divider />

      <Typography variant="subtitle1" fontWeight={700}>
        TAM / SAM / SOM scenarios
      </Typography>
      <TamSamSomBarChart
        id={ids.field('tamsamsom-chart')}
        ariaLabel={marketResearchCopy.tamSamSomAria}
        tam={value.displayTable.tam}
        sam={value.displayTable.sam}
        som={value.displayTable.som}
        caption={marketResearchCopy.tamSamSomCaption}
      />

      <Typography variant="subtitle1" fontWeight={700}>
        Divergence check
      </Typography>
      <DivergenceCompareChart
        id={ids.field('divergence-chart')}
        ariaLabel={marketResearchCopy.divergenceAria}
        bottomUpTamBaseUsd={value.divergence.bottomUpTamBaseUsd}
        topDownTamBaseUsd={value.divergence.topDownTamBaseUsd}
        ratio={value.divergence.ratio}
        triggered={value.divergence.triggered}
        caption={value.divergence.rootCauseNotes}
      />

      <Typography variant="subtitle1" fontWeight={700}>
        Confidence breakdown
      </Typography>
      <ConfidenceBarsChart
        id={ids.field('confidence-chart')}
        ariaLabel={marketResearchCopy.confidenceAria}
        rows={value.executiveVerdict.confidenceBreakdown}
        overallConfidencePct={value.executiveVerdict.overallConfidencePct}
      />

      {(value.qualitative.portersFiveForces || []).length > 0 ? (
        <>
          <Typography variant="subtitle1" fontWeight={700}>
            Porter&apos;s Five Forces
          </Typography>
          <PorterRadarChart
            id={ids.field('porter-chart')}
            ariaLabel={marketResearchCopy.porterAria}
            forces={(value.qualitative.portersFiveForces || [])
              .filter((f): f is NonNullable<typeof f> & { force: string; score1to5: number } =>
                Boolean(f?.force && f.score1to5 != null),
              )
              .map((f) => ({ force: f.force, score1to5: f.score1to5 }))}
          />
        </>
      ) : null}

      <Typography variant="subtitle1" fontWeight={700}>
        Decision matrix
      </Typography>
      <Table size="small" id={ids.field('decision-matrix')}>
        <TableHead>
          <TableRow>
            <TableCell>Decision</TableCell>
            <TableCell>Insight</TableCell>
            <TableCell>Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {value.decisionMatrix.map((row) => (
            <TableRow key={row.decision}>
              <TableCell>{row.decision.replace(/_/g, ' ')}</TableCell>
              <TableCell>{row.insight}</TableCell>
              <TableCell>{row.mandatoryAction}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Typography variant="subtitle1" fontWeight={700}>
        Display table (base)
      </Typography>
      <Table size="small" id={ids.field('display-table')}>
        <TableHead>
          <TableRow>
            <TableCell />
            <TableCell align="right">Conservative</TableCell>
            <TableCell align="right">Base</TableCell>
            <TableCell align="right">Optimistic</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(
            [
              ['TAM', value.displayTable.tam],
              ['SAM', value.displayTable.sam],
              ['SOM', value.displayTable.som],
            ] as const
          ).map(([label, row]) => (
            <TableRow key={label}>
              <TableCell>{label}</TableCell>
              <TableCell align="right">{money(row.conservativeUsd)}</TableCell>
              <TableCell align="right">{money(row.baseUsd)}</TableCell>
              <TableCell align="right">{money(row.optimisticUsd)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {value.executiveMemoMarkdown ? (
        <Stack spacing={1} id={ids.field('memo')}>
          <Typography variant="subtitle1" fontWeight={700}>
            Executive memo
          </Typography>
          <Typography variant="body2" color="text.secondary" whiteSpace="pre-wrap">
            {value.executiveMemoMarkdown}
          </Typography>
        </Stack>
      ) : null}

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={computing}>
          Back
        </Button>
        {!locked ? (
          <Button
            id={ids.field('recompute')}
            variant="outlined"
            disabled={computing}
            onClick={onCompute}
          >
            {marketResearchCopy.recomputeSizingLabel}
          </Button>
        ) : null}
        <Button id={ids.continue} variant="contained" disabled={computing} onClick={onLock}>
          {locked
            ? marketResearchCopy.proceedToValidation
            : marketResearchCopy.lockPhase3Label}
        </Button>
      </Stack>
    </Stack>
  );
}
