'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { hypothesisCopy, hypothesisPathwayCms } from '@/cms/hypothesis';
import { formulationPathwayQuestions } from '@/cms/hypothesis-questionnaires';
import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';
import {
  applyFormulationAnswers,
  formulationAnswersFromDraft,
} from '@/lib/hypothesis/formulation/questionnaire-map';
import { QuestionnaireFields } from './QuestionnaireFields';

type Props = {
  value: FormulationDraft;
  locked?: boolean;
  ingest: Phase4IngestPack | null;
  onChange: (next: FormulationDraft) => void;
};

export function FormulationSection({ value, locked, ingest, onChange }: Props) {
  const pathway =
    value.hypothesisPathwayId === 'A4_sequoia_future_back'
      ? 'A1_strategyzer_xyz'
      : value.hypothesisPathwayId === 'A2_yc_hair_on_fire' ||
          value.hypothesisPathwayId === 'A3_hbs_switching'
        ? value.hypothesisPathwayId
        : 'A1_strategyzer_xyz';
  const q = formulationPathwayQuestions[pathway];
  const answers = formulationAnswersFromDraft({ ...value, hypothesisPathwayId: pathway });

  const onAnswer = (fieldId: string, text: string) => {
    if (locked) return;
    onChange(
      applyFormulationAnswers(
        { ...value, hypothesisPathwayId: pathway },
        { ...answers, [fieldId]: text },
      ),
    );
  };

  const updateMatrixRow = (index: number, field: string, text: string) => {
    if (locked) return;
    onChange({
      ...value,
      painFeatureMatrix: value.painFeatureMatrix.map((row, i) =>
        i === index ? { ...row, [field]: text } : row,
      ),
    });
  };

  const toggleGuardrail = (g: string) => {
    if (locked) return;
    const set = new Set(value.phase4GuardrailsAcknowledged);
    if (set.has(g)) set.delete(g);
    else set.add(g);
    onChange({ ...value, phase4GuardrailsAcknowledged: Array.from(set) });
  };

  return (
    <Stack spacing={3}>
      <Typography color="text.secondary">{hypothesisCopy.formulationHelp}</Typography>
      <Typography variant="body2">
        Pathway: <strong>{hypothesisPathwayCms[pathway].label}</strong>
      </Typography>

      {(ingest?.guardrails?.length || 0) > 0 ? (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            {hypothesisCopy.guardrailsTitle}
          </Typography>
          {ingest!.guardrails.map((g) => (
            <FormControlLabel
              key={g}
              control={
                <Checkbox
                  checked={value.phase4GuardrailsAcknowledged.includes(g)}
                  onChange={() => toggleGuardrail(g)}
                  disabled={locked}
                />
              }
              label={g}
            />
          ))}
        </Box>
      ) : null}

      <Box>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Pain → feature table (from discovery)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Prefill from prior phases fills this from Phase 4 frictions and adoption anxieties. Edit
          relievers so each row stays 1:1.
        </Typography>
        {!value.painFeatureMatrix.length ? (
          <Alert severity="info">
            Use “{hypothesisCopy.generateLabel}” to draft from Phase 4, then refine.
          </Alert>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Pain / anxiety</TableCell>
                <TableCell>Status quo</TableCell>
                <TableCell>What you’ll build</TableCell>
                <TableCell>Not in v1</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {value.painFeatureMatrix.map((row, index) => (
                <TableRow key={`${row.frictionId}-${index}`}>
                  <TableCell sx={{ minWidth: 140 }}>
                    <Typography variant="caption" color="text.secondary">
                      {row.frictionId} · {row.kind}
                    </Typography>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      minRows={2}
                      value={row.frictionLabel}
                      disabled={locked}
                      onChange={(e) => updateMatrixRow(index, 'frictionLabel', e.target.value)}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 160 }}>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      minRows={2}
                      value={row.quantifiedStatusQuo}
                      disabled={locked}
                      onChange={(e) =>
                        updateMatrixRow(index, 'quantifiedStatusQuo', e.target.value)
                      }
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      minRows={2}
                      value={row.mvpReliever}
                      disabled={locked}
                      onChange={(e) => updateMatrixRow(index, 'mvpReliever', e.target.value)}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 120 }}>
                    <TextField
                      size="small"
                      fullWidth
                      multiline
                      minRows={2}
                      value={row.v2Exclusion}
                      disabled={locked}
                      onChange={(e) => updateMatrixRow(index, 'v2Exclusion', e.target.value)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>

      <Box>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {q.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {q.intro}
        </Typography>
        <QuestionnaireFields
          fields={q.fields}
          values={answers}
          locked={locked}
          idPrefix="hyp-form"
          onChange={onAnswer}
        />
      </Box>
    </Stack>
  );
}
