'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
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
import { pretotypingCopy } from '@/cms/pretotyping';
import type {
  LandingExperimentRow,
  Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';

type Props = {
  value: Stage62Draft;
  locked?: boolean;
  savedRevision?: number;
  editRevision?: number;
  onChange: (next: Stage62Draft) => void;
};

const cellWrap = {
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
  verticalAlign: 'top' as const,
};

export function LandingExperimentSection({
  value,
  locked,
  savedRevision = 0,
  editRevision = 0,
  onChange,
}: Props) {
  const hasRows = value.experiments.length > 0;
  const [editing, setEditing] = React.useState(false);

  React.useEffect(() => {
    if (locked || savedRevision > 0) setEditing(false);
  }, [locked, savedRevision]);

  React.useEffect(() => {
    if (editRevision > 0 && !locked) setEditing(true);
  }, [editRevision, locked]);

  const showEditor = !locked && (editing || !hasRows);

  const updateExp = (experimentId: string, patch: Partial<LandingExperimentRow>) => {
    if (locked) return;
    onChange({
      ...value,
      experiments: value.experiments.map((e) =>
        e.experimentId === experimentId ? { ...e, ...patch } : e,
      ),
    });
  };

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={1.5}
      >
        <Typography color="text.secondary">{pretotypingCopy.experimentHelp}</Typography>
        {hasRows && !locked ? (
          <Button
            size="small"
            variant={showEditor ? 'outlined' : 'contained'}
            onClick={() => setEditing((v) => !v)}
            sx={{ flexShrink: 0 }}
          >
            {showEditor ? 'Done editing' : 'Edit playbook'}
          </Button>
        ) : null}
      </Stack>

      {!hasRows ? (
        <Alert severity="info">Draft the experiment playbook from locked Final ICPs.</Alert>
      ) : null}

      {hasRows ? (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <TextField
            select
            size="small"
            label="Isolation mode"
            value={value.isolationMode}
            disabled={locked || !showEditor}
            onChange={(e) =>
              onChange({
                ...value,
                isolationMode: e.target.value as Stage62Draft['isolationMode'],
              })
            }
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="dedicated_routes">Dedicated routes</MenuItem>
            <MenuItem value="dtr_same_model">DTR (same model/CTA)</MenuItem>
            <MenuItem value="mixed" disabled>
              Mixed (blocked)
            </MenuItem>
          </TextField>
          <TextField
            size="small"
            fullWidth
            label="Power / traffic notes"
            value={value.powerNotes}
            disabled={locked || !showEditor}
            onChange={(e) => onChange({ ...value, powerNotes: e.target.value })}
          />
        </Stack>
      ) : null}

      {showEditor && hasRows ? (
        <Stack spacing={1.5}>
          {value.experiments.map((exp) => (
            <Paper key={exp.experimentId} variant="outlined" sx={{ p: 2 }}>
              <Typography fontWeight={700} gutterBottom>
                {exp.experimentId} · {exp.icpId}
              </Typography>
              <Stack spacing={1.5}>
                <TextField
                  size="small"
                  fullWidth
                  label="Route / UTM plan"
                  value={exp.routeOrUtmPlan}
                  disabled={locked}
                  onChange={(e) => updateExp(exp.experimentId, { routeOrUtmPlan: e.target.value })}
                />
                <TextField
                  size="small"
                  fullWidth
                  label="Hook"
                  value={exp.messagingOutline.hook}
                  disabled={locked}
                  onChange={(e) =>
                    updateExp(exp.experimentId, {
                      messagingOutline: { ...exp.messagingOutline, hook: e.target.value },
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  label="CTA"
                  value={exp.messagingOutline.cta}
                  disabled={locked}
                  onChange={(e) =>
                    updateExp(exp.experimentId, {
                      messagingOutline: { ...exp.messagingOutline, cta: e.target.value },
                    })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  type="number"
                  label="Min sample N"
                  value={exp.minSampleN}
                  disabled={locked}
                  onChange={(e) =>
                    updateExp(exp.experimentId, { minSampleN: Number(e.target.value) || 93 })
                  }
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Pass / Iterate / Fail"
                  value={`${exp.passGate}\n${exp.iterateGate}\n${exp.failGate}`}
                  disabled={locked}
                  onChange={(e) => {
                    const [passGate = exp.passGate, iterateGate = exp.iterateGate, failGate = exp.failGate] =
                      e.target.value.split('\n');
                    updateExp(exp.experimentId, { passGate, iterateGate, failGate });
                  }}
                />
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={exp.crHighSurveyPlanned}
                        disabled={locked}
                        onChange={(e) =>
                          updateExp(exp.experimentId, {
                            crHighSurveyPlanned: e.target.checked,
                          })
                        }
                      />
                    }
                    label="CR_High survey planned"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={exp.qualitativeFollowUpPlanned}
                        disabled={locked}
                        onChange={(e) =>
                          updateExp(exp.experimentId, {
                            qualitativeFollowUpPlanned: e.target.checked,
                          })
                        }
                      />
                    }
                    label="48h qualitative follow-up"
                  />
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : null}

      {!showEditor && hasRows ? <ExperimentPlaybookTable draft={value} /> : null}
    </Stack>
  );
}

export function ExperimentPlaybookTable({ draft }: { draft: Stage62Draft }) {
  return (
    <Stack spacing={1.5}>
      <Typography variant="body2" color="text.secondary">
        Isolation: {draft.isolationMode} · {draft.powerNotes}
      </Typography>
      <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 860, tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow>
              <TableCell width={100}>EXP / ICP</TableCell>
              <TableCell width="14%">Route</TableCell>
              <TableCell width="18%">Messaging</TableCell>
              <TableCell width="14%">IV / DV</TableCell>
              <TableCell width={72}>N</TableCell>
              <TableCell width="18%">Gates</TableCell>
              <TableCell width="16%">Risks / RATs</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {draft.experiments.map((exp) => (
              <TableRow key={exp.experimentId}>
                <TableCell sx={cellWrap}>
                  <Typography variant="body2" fontWeight={700}>
                    {exp.experimentId}
                  </Typography>
                  <Typography variant="caption">{exp.icpId}</Typography>
                </TableCell>
                <TableCell sx={cellWrap}>{exp.routeOrUtmPlan}</TableCell>
                <TableCell sx={cellWrap}>
                  Hook: {exp.messagingOutline.hook}
                  {'\n'}CTA: {exp.messagingOutline.cta}
                  {'\n'}Tone: {exp.messagingOutline.tone}
                </TableCell>
                <TableCell sx={cellWrap}>
                  IV: {exp.independentVariable}
                  {'\n'}DV: {exp.dependentVariables.join(', ')}
                </TableCell>
                <TableCell>{exp.minSampleN}</TableCell>
                <TableCell sx={cellWrap}>
                  Pass: {exp.passGate}
                  {'\n'}Iterate: {exp.iterateGate}
                  {'\n'}Fail: {exp.failGate}
                </TableCell>
                <TableCell sx={cellWrap}>
                  {exp.risksAndGuardrails}
                  {'\n'}RATs: {exp.linkedRatIds.join(', ') || '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
