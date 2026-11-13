'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { problemValidationCopy, problemValidationIds } from '@/cms/problem-validation';
import type { IcpDraft } from '@/lib/problem-validation/artifacts/icp-schema';
import { GeneratingProgress } from './GeneratingProgress';

type Props = {
  value: IcpDraft;
  locked: boolean;
  interviewFloor?: number;
  saving?: boolean;
  generating?: boolean;
  onChange: (next: IcpDraft) => void;
  onGeneratePersonas: () => void;
  onGenerateHypotheses: () => void;
  onSave: () => void;
  onLock: () => void;
  onBack: () => void;
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ mb: 0.75, minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
        {value}
      </Typography>
    </Box>
  );
}

export function IcpPrioritizationSection({
  value,
  locked,
  interviewFloor,
  saving,
  generating,
  onChange,
  onGeneratePersonas,
  onGenerateHypotheses,
  onSave,
  onLock,
  onBack,
}: Props) {
  const ids = problemValidationIds.section('icp');
  const byId = React.useMemo(
    () => Object.fromEntries(value.candidates.map((c) => [c.segmentId, c])),
    [value.candidates],
  );
  const ranked = value.rankedSegmentIds.map((id) => byId[id]).filter(Boolean);
  const totalQuota = value.rankedSegmentIds.slice(0, 5).reduce((sum, id) => {
    return sum + (value.quotasBySegmentId[id] ?? 0);
  }, 0);
  const top5Ids = value.rankedSegmentIds.slice(0, 5);
  const hypothesesReady = top5Ids.every((id) => Boolean(value.hypothesesBySegmentId[id]));
  const legacyDraft =
    value.candidates.length > 0 &&
    value.candidates.some(
      (c) =>
        !c.strictDefinition?.trim() ||
        !c.lookingFor?.trim() ||
        !c.solutionHook?.trim() ||
        !c.firmographicFilters?.trim() ||
        !c.buyingCenterMapping?.trim(),
    );

  const [expandedId, setExpandedId] = React.useState<string | false>(false);
  const candidateKey = value.candidates.map((c) => c.segmentId).join('|');
  React.useEffect(() => {
    // Only re-seed expand target when the candidate set itself regenerates.
    const first = value.rankedSegmentIds[0] || value.candidates[0]?.segmentId || false;
    setExpandedId(first || false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: ignore reorder-only changes
  }, [candidateKey]);

  const move = (index: number, direction: -1 | 1) => {
    if (locked) return;
    const next = [...value.rankedSegmentIds];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    onChange({
      ...value,
      rankedSegmentIds: next,
      reserveSegmentId: next[5],
      step: 'personas',
      hypothesesBySegmentId: {},
    });
  };

  return (
    <Box id={ids.form} component="section">
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {problemValidationCopy.icpHelp}
      </Typography>
      <GeneratingProgress
        id={ids.field('generating')}
        active={Boolean(generating)}
        label={problemValidationCopy.generatingLabel}
      />
      {interviewFloor != null ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
          Interview floor: {interviewFloor} · Top-5 quota total: {totalQuota}
        </Typography>
      ) : null}

      {legacyDraft ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {problemValidationCopy.icpLegacyDraftWarn}
        </Alert>
      ) : !value.candidates.length ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Generate six ICP personas from your locked Phase 2/3 context.
        </Alert>
      ) : !hypothesesReady ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Rank Top 5, set quotas, then generate ICP hypotheses for the selected segments.
        </Alert>
      ) : (
        <Alert severity="success" sx={{ mb: 2 }}>
          ICP hypotheses ready for Top 5 — review and lock when quotas clear the floor.
        </Alert>
      )}

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        {ranked.map((candidate, index) => {
          if (!candidate) return null;
          const isTop5 = index < 5;
          const quota = value.quotasBySegmentId[candidate.segmentId] ?? 0;
          const hypothesis = value.hypothesesBySegmentId[candidate.segmentId];
          return (
            <Accordion
              key={candidate.segmentId}
              id={ids.field(`row-${candidate.segmentId}`)}
              disableGutters
              expanded={expandedId === candidate.segmentId}
              onChange={(_event, nextExpanded) => {
                setExpandedId(nextExpanded ? candidate.segmentId : false);
              }}
              sx={{ overflow: 'hidden' }}
            >
              <AccordionSummary
                sx={{
                  minWidth: 0,
                  '& .MuiAccordionSummary-content': {
                    minWidth: 0,
                    overflow: 'hidden',
                    my: 1,
                  },
                }}
              >
                <Box sx={{ minWidth: 0, width: '100%', pr: 1 }}>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    #{index + 1} {candidate.segmentName}{' '}
                    {!isTop5 ? '(Reserve)' : `· E${index + 1}`}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      overflowWrap: 'anywhere',
                      wordBreak: 'break-word',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {candidate.strictDefinition}
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Stack
                  direction="row"
                  spacing={0.5}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ mb: 1.5 }}
                >
                  <IconButton
                    id={ids.field(`up-${candidate.segmentId}`)}
                    size="small"
                    aria-label={`Move ${candidate.segmentName} up`}
                    disabled={locked || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </IconButton>
                  <IconButton
                    id={ids.field(`down-${candidate.segmentId}`)}
                    size="small"
                    aria-label={`Move ${candidate.segmentName} down`}
                    disabled={locked || index === ranked.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </IconButton>
                  {isTop5 ? (
                    <TextField
                      id={ids.field(`quota-${candidate.segmentId}`)}
                      label="Quota"
                      type="number"
                      size="small"
                      disabled={locked}
                      value={quota}
                      onChange={(e) => {
                        const n = Math.max(0, Number(e.target.value) || 0);
                        onChange({
                          ...value,
                          quotasBySegmentId: {
                            ...value.quotasBySegmentId,
                            [candidate.segmentId]: n,
                          },
                        });
                      }}
                      inputProps={{ min: 0, style: { width: 64 } }}
                    />
                  ) : null}
                </Stack>
                <Field label="Strict ICP definition" value={candidate.strictDefinition} />
                <Field label="What the customer is looking for" value={candidate.lookingFor} />
                <Field label="Trigger problem" value={candidate.triggerProblem} />
                <Field label="Solution hook" value={candidate.solutionHook} />
                <Field
                  label="Precision firmographic & demographic filters"
                  value={candidate.firmographicFilters}
                />
                <Field
                  label="Buying center mapping (payer)"
                  value={candidate.buyingCenterMapping}
                />
                <Field
                  label="Observable prior behavior"
                  value={candidate.observablePriorBehavior}
                />
                {hypothesis ? (
                  <Box
                    sx={{
                      mt: 1.5,
                      pt: 1.5,
                      borderTop: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                      ICP hypothesis
                    </Typography>
                    <Field label="ICP hypothesis" value={hypothesis.hypothesisTitle} />
                    <Field label="Persona & background" value={hypothesis.personaBackground} />
                    <Field
                      label="Problem & measurable startup effect"
                      value={hypothesis.problemMeasurableEffect}
                    />
                    <Field label="Core underlying assumption" value={hypothesis.coreAssumption} />
                    <Field label="H1" value={hypothesis.h1} />
                    <Field label="H0" value={hypothesis.h0} />
                    <Field
                      label="Experimentation methodology & parameters"
                      value={hypothesis.methodologyParameters}
                    />
                    <Field
                      label="Additional fatal risks"
                      value={hypothesis.additionalFatalRisks}
                    />
                  </Box>
                ) : null}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Stack>

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={generating}>
          Back
        </Button>
        {!locked ? (
          <>
            <Button
              id={ids.field('generate-personas')}
              variant="outlined"
              disabled={generating || saving}
              onClick={onGeneratePersonas}
            >
              {value.candidates.length
                ? problemValidationCopy.icpRegeneratePersonas
                : problemValidationCopy.icpGeneratePersonas}
            </Button>
            <Button
              id={ids.field('generate-hypotheses')}
              variant="outlined"
              disabled={generating || saving || value.candidates.length < 6}
              onClick={onGenerateHypotheses}
            >
              {hypothesesReady
                ? problemValidationCopy.icpRegenerateHypotheses
                : problemValidationCopy.icpGenerateHypotheses}
            </Button>
            <Button
              id={ids.field('save')}
              variant="outlined"
              disabled={saving || !value.candidates.length || generating}
              onClick={onSave}
            >
              {problemValidationCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || generating || !hypothesesReady}
              onClick={onLock}
            >
              {problemValidationCopy.lockIcpLabel}
            </Button>
          </>
        ) : (
          <Button id={ids.continue} variant="contained" onClick={onLock}>
            {problemValidationCopy.proceedToPlaybook}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
