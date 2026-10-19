'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormLabel,
  IconButton,
  LinearProgress,
  Radio,
  RadioGroup,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useRouter } from 'next/navigation';
import { studioCopy, studioIds, studioTier, type IntakeQuestion } from '@/cms/studio';
import { PITCH_MAX_CHARS, PITCH_MIN_CHARS, type AppTier } from '@/lib/constants';

type AnswerState = Record<
  string,
  { choiceIds: string[]; includeOther: boolean; freeText: string }
>;

function emptyAnswer() {
  return { choiceIds: [] as string[], includeOther: false, freeText: '' };
}

export default function IntakeWizard() {
  const router = useRouter();
  const [title, setTitle] = React.useState('');
  const [pitch, setPitch] = React.useState('');
  const [tier, setTier] = React.useState<AppTier>('mvp');
  const [recursiveSelfImprovement, setRecursiveSelfImprovement] = React.useState(false);
  const [step, setStep] = React.useState<'idea' | 'questions'>('idea');
  const [questions, setQuestions] = React.useState<IntakeQuestion[]>([]);
  const [answers, setAnswers] = React.useState<AnswerState>({});
  const [error, setError] = React.useState<string | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [dryRunQuestions, setDryRunQuestions] = React.useState(false);

  async function generateQuestions() {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/intake/questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title, pitch, tier }),
      });
      const body = (await response.json()) as {
        success?: boolean;
        questions?: IntakeQuestion[];
        dryRun?: boolean;
        error?: string;
      };
      if (!response.ok || !body.questions?.length) {
        setError(body.error || 'Failed to generate questions');
        return;
      }
      setQuestions(body.questions);
      setAnswers({});
      setDryRunQuestions(Boolean(body.dryRun));
      setStep('questions');
    } catch {
      setError('Failed to generate questions');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        title,
        pitch,
        tier,
        recursiveSelfImprovement,
        questionnaire: questions,
        answers: questions.map((q) => {
          const current = answers[q.id] || emptyAnswer();
          const choiceIds = current.choiceIds.filter((id) => id !== 'other');
          return {
            questionId: q.id,
            choiceIds,
            choiceId: choiceIds[0] ?? null,
            freeText: current.includeOther || current.freeText ? current.freeText || null : null,
          };
        }),
      };
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as {
        success?: boolean;
        project?: { id: string };
        error?: string;
      };
      if (!response.ok || !body.project) {
        setError(body.error || 'Failed to create project');
        return;
      }
      router.push(`/projects/${body.project.id}`);
    } catch {
      setError('Failed to create project');
    } finally {
      setSubmitting(false);
    }
  }

  function setSingleChoice(questionId: string, choiceId: string) {
    setAnswers((prev) => {
      const current = prev[questionId] || emptyAnswer();
      if (choiceId === 'other') {
        return {
          ...prev,
          [questionId]: { ...current, choiceIds: [], includeOther: true },
        };
      }
      return {
        ...prev,
        [questionId]: { ...current, choiceIds: [choiceId], includeOther: false },
      };
    });
  }

  function toggleMultiChoice(questionId: string, choiceId: string, checked: boolean) {
    setAnswers((prev) => {
      const current = prev[questionId] || emptyAnswer();
      if (choiceId === 'other') {
        return {
          ...prev,
          [questionId]: { ...current, includeOther: checked },
        };
      }
      const nextIds = checked
        ? [...new Set([...current.choiceIds, choiceId])]
        : current.choiceIds.filter((id) => id !== choiceId);
      return {
        ...prev,
        [questionId]: { ...current, choiceIds: nextIds },
      };
    });
  }

  return (
    <Box id={studioIds.intake.page}>
      <Typography variant="h4" gutterBottom>
        {studioCopy.newTitle}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {studioCopy.newSubtitle}
      </Typography>

      {step === 'idea' ? (
        <Stack spacing={2}>
          <TextField
            id={studioIds.intake.title}
            label="App name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            fullWidth
          />
          <TextField
            id={studioIds.intake.pitch}
            label="App idea / pitch"
            value={pitch}
            onChange={(e) => setPitch(e.target.value.slice(0, PITCH_MAX_CHARS))}
            required
            fullWidth
            multiline
            minRows={4}
            inputProps={{ maxLength: PITCH_MAX_CHARS }}
            helperText={`Be specific — questions are generated from this pitch. Up to ~10,000 words (${pitch.length.toLocaleString()} / ${PITCH_MAX_CHARS.toLocaleString()} characters).`}
          />
          <FormControl id={studioIds.intake.tier}>
            <FormLabel>Build tier</FormLabel>
            <RadioGroup value={tier} onChange={(e) => setTier(e.target.value as AppTier)}>
              {studioTier.map((item) => (
                <FormControlLabel
                  key={item.id}
                  value={item.id}
                  control={<Radio />}
                  label={
                    <Box>
                      <Typography fontWeight={600}>{item.label}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.description}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </RadioGroup>
          </FormControl>
          <Stack
            id={studioIds.intake.rsi}
            direction="row"
            alignItems="center"
            spacing={0.5}
            sx={{ py: 0.5 }}
          >
            <FormControlLabel
              control={
                <Switch
                  checked={recursiveSelfImprovement}
                  onChange={(e) => setRecursiveSelfImprovement(e.target.checked)}
                  color="primary"
                />
              }
              label={studioCopy.rsiLabel}
            />
            <Tooltip title={studioCopy.rsiTooltip} arrow enterTouchDelay={0}>
              <IconButton size="small" aria-label="About Recursive Self Improvement" color="default">
                <InfoOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {generating ? (
            <Box id={studioIds.intake.generating}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {studioCopy.generatingQuestions}
              </Typography>
              <LinearProgress />
            </Box>
          ) : null}
          <Button
            id={studioIds.intake.next}
            variant="contained"
            disabled={generating || title.trim().length < 2 || pitch.trim().length < PITCH_MIN_CHARS}
            onClick={generateQuestions}
            startIcon={generating ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Generate questions
          </Button>
        </Stack>
      ) : (
        <Stack spacing={3}>
          {dryRunQuestions ? (
            <Alert severity="info">
              Questions tailored locally from your idea (Cloud Agent dry-run / no API key). Some
              allow multiple selections.
            </Alert>
          ) : (
            <Alert severity="success">
              Questions generated by intake agent for this idea (single and multi-select).
            </Alert>
          )}
          {questions.map((question) => {
            const current = answers[question.id] || emptyAnswer();
            const multi = question.selection === 'multiple';
            return (
              <FormControl key={question.id} component="fieldset" variant="standard">
                <FormLabel>
                  {question.prompt}
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {multi ? '(select one or more)' : '(select one)'}
                  </Typography>
                </FormLabel>
                {multi ? (
                  <FormGroup>
                    {question.choices.map((c) => (
                      <FormControlLabel
                        key={c.id}
                        control={
                          <Checkbox
                            checked={current.choiceIds.includes(c.id)}
                            onChange={(e) => toggleMultiChoice(question.id, c.id, e.target.checked)}
                          />
                        }
                        label={c.label}
                      />
                    ))}
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={current.includeOther}
                          onChange={(e) => toggleMultiChoice(question.id, 'other', e.target.checked)}
                        />
                      }
                      label="Other (free form)"
                    />
                  </FormGroup>
                ) : (
                  <RadioGroup
                    value={current.includeOther ? 'other' : current.choiceIds[0] || ''}
                    onChange={(e) => setSingleChoice(question.id, e.target.value)}
                  >
                    {question.choices.map((c) => (
                      <FormControlLabel key={c.id} value={c.id} control={<Radio />} label={c.label} />
                    ))}
                    <FormControlLabel value="other" control={<Radio />} label="Other (free form)" />
                  </RadioGroup>
                )}
                {current.includeOther ? (
                  <TextField
                    sx={{ mt: 1 }}
                    label={question.freeFormHint}
                    value={current.freeText}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [question.id]: {
                          ...(prev[question.id] || emptyAnswer()),
                          includeOther: true,
                          freeText: e.target.value,
                        },
                      }))
                    }
                    fullWidth
                    multiline
                  />
                ) : null}
              </FormControl>
            );
          })}
          {error ? (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          ) : null}
          <Stack direction="row" spacing={1}>
            <Button
              onClick={() => {
                setStep('idea');
                setError(null);
              }}
            >
              Back
            </Button>
            <Button
              id={studioIds.intake.submit}
              variant="contained"
              disabled={submitting || questions.length === 0}
              onClick={handleSubmit}
            >
              Create project
            </Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
