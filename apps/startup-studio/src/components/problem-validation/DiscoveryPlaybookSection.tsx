'use client';

import * as React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { problemValidationCopy, problemValidationIds } from '@/cms/problem-validation';
import {
  playbookMomTestComplete,
  type PlaybookDraft,
} from '@/lib/problem-validation/artifacts/playbook-schema';
import { GeneratingProgress } from './GeneratingProgress';

type Props = {
  value: PlaybookDraft;
  locked: boolean;
  saving?: boolean;
  generating?: boolean;
  onChange: (next: PlaybookDraft) => void;
  onGenerateOutreach: () => void;
  onGenerateMomTest: () => void;
  onSave: () => void;
  onLock: () => void;
  onBack: () => void;
};

export function DiscoveryPlaybookSection({
  value,
  locked,
  saving,
  generating,
  onChange,
  onGenerateOutreach,
  onGenerateMomTest,
  onSave,
  onLock,
  onBack,
}: Props) {
  const ids = problemValidationIds.section('playbook');
  const momTestReady = playbookMomTestComplete(value);

  const updateScriptBody = (expIndex: number, scriptIndex: number, body: string) => {
    if (locked) return;
    const experiments = value.experiments.map((exp, i) => {
      if (i !== expIndex) return exp;
      const outreachScripts = exp.outreachScripts.map((s, j) =>
        j === scriptIndex ? { ...s, body } : s,
      );
      return { ...exp, outreachScripts };
    });
    onChange({ ...value, experiments });
  };

  return (
    <Box id={ids.form} component="section">
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {problemValidationCopy.playbookHelp}
      </Typography>
      <GeneratingProgress
        id={ids.field('generating')}
        active={Boolean(generating)}
        label={problemValidationCopy.generatingLabel}
      />

      {!value.experiments.length ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Step 1: generate outreach plans & methodology for your locked Top 5 segments.
        </Alert>
      ) : !momTestReady ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Step 2: generate Mom Test questions, success measurement, and evidence checklists.
        </Alert>
      ) : (
        <Alert severity="success" sx={{ mb: 2 }}>
          {value.totalPlannedOutreachLeads} planned leads → {value.totalTargetInterviews} target
          interviews. Outreach + Mom Test ready — lock when reviewed.
        </Alert>
      )}

      <Stack spacing={1} sx={{ mb: 2 }}>
        {value.experiments.map((exp, expIndex) => (
          <Accordion
            key={exp.experimentId}
            id={ids.field(`exp-${exp.experimentId}`)}
            disableGutters
            sx={{ overflow: 'hidden' }}
          >
            <AccordionSummary
              sx={{
                minWidth: 0,
                '& .MuiAccordionSummary-content': { minWidth: 0, overflow: 'hidden', my: 1 },
              }}
            >
              <Typography
                fontWeight={700}
                sx={{ overflowWrap: 'anywhere', wordBreak: 'break-word', pr: 1 }}
              >
                {exp.experimentId} · {exp.segmentName || exp.segmentId} —{' '}
                {exp.funnelTargets.targetCalls} calls · {exp.plannedLeadVolume} leads
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                Outreach plan & methodology
              </Typography>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
                Outreach method & channels
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {exp.outreachMethodChannels}
              </Typography>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
                Conversion target & success measurement
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {exp.conversionTargetMeasurement}
              </Typography>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
                Customized outreach messaging
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {exp.customizedMessaging}
              </Typography>

              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                Scripts (editable)
              </Typography>
              {exp.outreachScripts.map((script, scriptIndex) => (
                <TextField
                  key={`${exp.experimentId}-t${script.touch}`}
                  id={ids.field(`${exp.experimentId}-script-${script.touch}`)}
                  label={`Touch ${script.touch} · ${script.channel}${script.subject ? ` · ${script.subject}` : ''}`}
                  value={script.body}
                  onChange={(e) => updateScriptBody(expIndex, scriptIndex, e.target.value)}
                  disabled={locked}
                  fullWidth
                  multiline
                  minRows={3}
                  sx={{ mt: 1 }}
                />
              ))}

              {exp.momTestQuestions?.length ? (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                    Mom Test questions (current behaviors & past pain)
                  </Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2, mb: 1 }}>
                    {exp.momTestQuestions.map((q) => (
                      <Typography key={q} component="li" variant="body2">
                        {q}
                      </Typography>
                    ))}
                  </Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    display="block"
                  >
                    Measurement of a successful interview
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {exp.successfulInterviewMeasurement}
                  </Typography>
                  <Typography variant="subtitle2">Evidence checklist</Typography>
                  <Box component="ul" sx={{ m: 0, pl: 2 }}>
                    {(exp.evidenceChecklist || []).map((item) => (
                      <Typography key={item} component="li" variant="body2">
                        {item}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              ) : null}
            </AccordionDetails>
          </Accordion>
        ))}
      </Stack>

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={generating}>
          Back
        </Button>
        {!locked ? (
          <>
            <Button
              id={ids.field('generate-outreach')}
              variant="outlined"
              disabled={generating || saving}
              onClick={onGenerateOutreach}
            >
              {value.experiments.length
                ? problemValidationCopy.playbookRegenerateOutreach
                : problemValidationCopy.playbookGenerateOutreach}
            </Button>
            <Button
              id={ids.field('generate-mom-test')}
              variant="outlined"
              disabled={generating || saving || !value.experiments.length}
              onClick={onGenerateMomTest}
            >
              {momTestReady
                ? problemValidationCopy.playbookRegenerateMomTest
                : problemValidationCopy.playbookGenerateMomTest}
            </Button>
            <Button
              id={ids.field('save')}
              variant="outlined"
              disabled={saving || !value.experiments.length || generating}
              onClick={onSave}
            >
              {problemValidationCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={saving || generating || !momTestReady}
              onClick={onLock}
            >
              {problemValidationCopy.lockPlaybookLabel}
            </Button>
          </>
        ) : (
          <Button id={ids.continue} variant="contained" onClick={onLock}>
            {problemValidationCopy.proceedToBoard}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
