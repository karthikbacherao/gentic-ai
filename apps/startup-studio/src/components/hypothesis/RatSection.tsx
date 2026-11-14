'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { hypothesisCopy } from '@/cms/hypothesis';
import type { ExitGateCriterion } from '@/lib/hypothesis/artifacts/phase5-master-schema';
import type { Phase6Instrument, RatDraft } from '@/lib/hypothesis/artifacts/rat-schema';

type Props = {
  value: RatDraft;
  locked?: boolean;
  /** Bump after a successful Save draft to return to the readable table view. */
  savedRevision?: number;
  /** Bump after Prefill so the card editor opens for review. */
  editRevision?: number;
  gatePreview?: ExitGateCriterion[];
  onChange: (next: RatDraft) => void;
};

const INSTRUMENTS: Phase6Instrument[] = [
  'smoke_landing',
  'fake_door',
  'concierge',
  'pricing_cta',
  'waitlist',
  'wizard_of_oz',
  'benchmark',
];

const cellWrap = {
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
  verticalAlign: 'top' as const,
};

export function RatSection({
  value,
  locked,
  savedRevision = 0,
  editRevision = 0,
  gatePreview,
  onChange,
}: Props) {
  const hasRows = value.assumptions.length > 0;
  const [editing, setEditing] = React.useState(false);

  React.useEffect(() => {
    if (locked || savedRevision > 0) setEditing(false);
  }, [locked, savedRevision]);

  React.useEffect(() => {
    if (editRevision > 0 && !locked) setEditing(true);
  }, [editRevision, locked]);

  const topSet = new Set(value.top3AssumptionIds);
  const showEditor = !locked && (editing || !hasRows);

  const toggleTop = (id: string) => {
    if (locked) return;
    let top3AssumptionIds = [...value.top3AssumptionIds];
    if (topSet.has(id)) {
      top3AssumptionIds = top3AssumptionIds.filter((x) => x !== id);
    } else if (top3AssumptionIds.length < 3) {
      top3AssumptionIds.push(id);
    } else {
      top3AssumptionIds = [...top3AssumptionIds.slice(1), id];
    }
    const backlogAssumptionIds = value.assumptions
      .map((a) => a.id)
      .filter((x) => !top3AssumptionIds.includes(x));
    onChange({ ...value, top3AssumptionIds, backlogAssumptionIds });
  };

  const updateRow = (id: string, field: string, text: string) => {
    if (locked) return;
    onChange({
      ...value,
      assumptions: value.assumptions.map((a) =>
        a.id === id ? { ...a, [field]: text } : a,
      ),
    });
  };

  const sol = value.assumptions.filter((a) => a.category === 'solution');
  const prc = value.assumptions.filter((a) => a.category === 'pricing');

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1.5}
      >
        <Typography color="text.secondary">{hypothesisCopy.ratHelp}</Typography>
        {hasRows && !locked ? (
          <Button
            size="small"
            variant={showEditor ? 'outlined' : 'contained'}
            onClick={() => setEditing((v) => !v)}
            sx={{ flexShrink: 0 }}
          >
            {showEditor ? 'Done editing' : 'Edit RATs'}
          </Button>
        ) : null}
      </Stack>

      {!hasRows ? (
        <Alert severity="info">Extract RATs after the business model is locked.</Alert>
      ) : null}

      <Ledger
        title="Solution RATs"
        rows={sol}
        topSet={topSet}
        locked={locked}
        editing={showEditor}
        onToggleTop={toggleTop}
        onUpdate={updateRow}
      />
      <Ledger
        title="Pricing / unit-econ RATs"
        rows={prc}
        topSet={topSet}
        locked={locked}
        editing={showEditor}
        onToggleTop={toggleTop}
        onUpdate={updateRow}
      />

      <Typography variant="subtitle2" fontWeight={700}>
        Top 3 selected ({value.top3AssumptionIds.length}/3)
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={1}>
        {value.top3AssumptionIds.map((id, i) => {
          const row = value.assumptions.find((a) => a.id === id);
          return (
            <Chip
              key={id}
              color="primary"
              label={`${i + 1}. ${row?.statement ? truncate(row.statement, 48) : id}`}
            />
          );
        })}
      </Stack>

      {gatePreview?.length ? <BoxGate criteria={gatePreview} /> : null}
    </Stack>
  );
}

function truncate(text: string, max: number): string {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function Ledger({
  title,
  rows,
  topSet,
  locked,
  editing,
  onToggleTop,
  onUpdate,
}: {
  title: string;
  rows: RatDraft['assumptions'];
  topSet: Set<string>;
  locked?: boolean;
  editing: boolean;
  onToggleTop: (id: string) => void;
  onUpdate: (id: string, field: string, text: string) => void;
}) {
  if (!rows.length) return null;

  return (
    <Stack spacing={1.25}>
      <Typography variant="subtitle1" fontWeight={700}>
        {title}
      </Typography>

      {editing ? (
        <Stack spacing={1.5}>
          {rows.map((row) => (
            <Paper key={row.id} variant="outlined" sx={{ p: { xs: 1.5, md: 2 } }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={1}
                mb={1.5}
              >
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Typography variant="subtitle2" fontWeight={700}>
                    {row.id}
                  </Typography>
                  <Chip
                    size="small"
                    label={row.riskLevel}
                    color={
                      row.riskLevel === 'CRITICAL'
                        ? 'error'
                        : row.riskLevel === 'HIGH'
                          ? 'warning'
                          : 'default'
                    }
                  />
                </Stack>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={topSet.has(row.id)}
                      disabled={locked}
                      onChange={() => onToggleTop(row.id)}
                    />
                  }
                  label="Top 3"
                />
              </Stack>
              <Stack spacing={1.5}>
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Assumption"
                  value={row.statement}
                  disabled={locked}
                  onChange={(e) => onUpdate(row.id, 'statement', e.target.value)}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Why it matters"
                  value={row.whyItMatters}
                  disabled={locked}
                  onChange={(e) => onUpdate(row.id, 'whyItMatters', e.target.value)}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Phase 6 experiment"
                  value={row.phase6Experiment}
                  disabled={locked}
                  onChange={(e) => onUpdate(row.id, 'phase6Experiment', e.target.value)}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Pass criteria"
                  value={row.passFailCriterion}
                  disabled={locked}
                  onChange={(e) => onUpdate(row.id, 'passFailCriterion', e.target.value)}
                />
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="Instrument"
                  value={row.suggestedPhase6Instrument}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdate(row.id, 'suggestedPhase6Instrument', e.target.value)
                  }
                >
                  {INSTRUMENTS.map((ins) => (
                    <MenuItem key={ins} value={ins}>
                      {ins}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ maxWidth: '100%', overflowX: 'auto' }}
        >
          <Table size="small" sx={{ minWidth: 720, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell width={56}>Top</TableCell>
                <TableCell width={72}>ID</TableCell>
                <TableCell width={88}>Risk</TableCell>
                <TableCell width="22%">Assumption</TableCell>
                <TableCell width="18%">Why it matters</TableCell>
                <TableCell width="18%">Phase 6 experiment</TableCell>
                <TableCell width="16%">Pass criteria</TableCell>
                <TableCell width={120}>Instrument</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={topSet.has(row.id)}
                      disabled={locked}
                      onChange={() => onToggleTop(row.id)}
                      inputProps={{ 'aria-label': `Select ${row.id} for Top 3` }}
                    />
                  </TableCell>
                  <TableCell sx={cellWrap}>
                    <Typography variant="body2" fontWeight={600}>
                      {row.id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.riskLevel}
                      color={
                        row.riskLevel === 'CRITICAL'
                          ? 'error'
                          : row.riskLevel === 'HIGH'
                            ? 'warning'
                            : 'default'
                      }
                    />
                  </TableCell>
                  <TableCell sx={cellWrap}>{row.statement}</TableCell>
                  <TableCell sx={cellWrap}>{row.whyItMatters}</TableCell>
                  <TableCell sx={cellWrap}>{row.phase6Experiment}</TableCell>
                  <TableCell sx={cellWrap}>{row.passFailCriterion}</TableCell>
                  <TableCell sx={cellWrap}>
                    <Typography variant="caption" component="span">
                      {row.suggestedPhase6Instrument}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}

function BoxGate({ criteria }: { criteria: ExitGateCriterion[] }) {
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle1" fontWeight={700}>
        Exit gate preview
      </Typography>
      {criteria.map((c) => (
        <Alert key={c.id} severity={c.passed ? 'success' : 'warning'}>
          <strong>{c.label}</strong> — required {c.required}; actual {c.actual}
        </Alert>
      ))}
    </Stack>
  );
}
