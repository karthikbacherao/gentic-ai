'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { launchOsIds, launchOsWaitlistFlow } from '@/cms/launchos';
import type {
  FounderPersona,
  FounderStage,
  MainBottleneck,
  WaitlistFormData,
} from '@/lib/waitlist/types';
import { launchOsColors } from '@/theme';

type QualificationFormProps = {
  formData: WaitlistFormData;
  loading: boolean;
  error: string | null;
  onSelectPersona: (value: FounderPersona) => void;
  onSelectStage: (value: FounderStage) => void;
  onSelectBottleneck: (value: MainBottleneck) => void;
  onSubmit: () => void;
};

type ChipQuestionProps<T extends string> = {
  questionId: string;
  label: string;
  options: readonly T[];
  value: T | null;
  onSelect: (value: T) => void;
};

function ChipQuestion<T extends string>({
  questionId,
  label,
  options,
  value,
  onSelect,
}: ChipQuestionProps<T>) {
  const labelId = launchOsIds.flow.questionLabel(questionId);

  return (
    <Box
      id={launchOsIds.flow.question(questionId)}
      component="fieldset"
      sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}
    >
      <Typography
        id={labelId}
        component="legend"
        fontWeight={600}
        sx={{ mb: 1.25, px: 0, float: 'none', width: '100%' }}
      >
        {label}
      </Typography>
      <Stack
        role="radiogroup"
        aria-labelledby={labelId}
        direction="row"
        useFlexGap
        flexWrap="wrap"
        spacing={1}
      >
        {options.map((option) => {
          const selected = value === option;
          const optionId = launchOsIds.flow.option(questionId, option);
          return (
            <Chip
              key={option}
              id={optionId}
              component="button"
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={option}
              label={option}
              clickable
              color={selected ? 'primary' : 'default'}
              variant={selected ? 'filled' : 'outlined'}
              onClick={() => onSelect(option)}
              sx={{
                height: 36,
                px: 0.5,
                fontWeight: 550,
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: selected ? 'primary.main' : 'rgba(148, 163, 184, 0.28)',
                bgcolor: selected ? 'rgba(99, 102, 241, 0.28)' : 'rgba(15, 23, 42, 0.55)',
                color: selected ? 'common.white' : 'text.secondary',
                transition: 'all 200ms ease',
                '&:hover': {
                  borderColor: '#6366f1',
                  bgcolor: selected ? 'rgba(99, 102, 241, 0.36)' : 'rgba(99, 102, 241, 0.1)',
                  color: 'common.white',
                },
              }}
            />
          );
        })}
      </Stack>
    </Box>
  );
}

export function QualificationForm({
  formData,
  loading,
  error,
  onSelectPersona,
  onSelectStage,
  onSelectBottleneck,
  onSubmit,
}: QualificationFormProps) {
  const allAnswered = Boolean(
    formData.founderPersona && formData.stage && formData.mainBottleneck,
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Box
      component="form"
      id={launchOsIds.flow.surveyForm}
      name="launchos-qualifier-survey"
      noValidate
      onSubmit={handleSubmit}
      aria-describedby={error ? launchOsIds.flow.surveyError : undefined}
      sx={{ width: '100%', textAlign: 'left' }}
    >
      <Stack spacing={2.75}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ color: '#a5b4fc' }}>
          <ShieldCheck size={18} aria-hidden />
          <Typography variant="body2" fontWeight={600}>
            {launchOsWaitlistFlow.emailCapturedHint}
          </Typography>
        </Stack>

        <Typography
          id={launchOsIds.flow.title}
          component="h2"
          variant="h3"
          sx={{ fontSize: { xs: '1.25rem', md: '1.45rem' } }}
        >
          {launchOsWaitlistFlow.titleStepSurvey}
        </Typography>
        <Typography id={launchOsIds.flow.description} color="text.secondary" sx={{ mt: -1.5 }}>
          {launchOsWaitlistFlow.bodyStepSurvey}
        </Typography>

        <ChipQuestion
          questionId="founderPersona"
          label={launchOsWaitlistFlow.questions[0].label}
          options={launchOsWaitlistFlow.questions[0].options}
          value={formData.founderPersona}
          onSelect={onSelectPersona}
        />
        <ChipQuestion
          questionId="stage"
          label={launchOsWaitlistFlow.questions[1].label}
          options={launchOsWaitlistFlow.questions[1].options}
          value={formData.stage}
          onSelect={onSelectStage}
        />
        <ChipQuestion
          questionId="mainBottleneck"
          label={launchOsWaitlistFlow.questions[2].label}
          options={launchOsWaitlistFlow.questions[2].options}
          value={formData.mainBottleneck}
          onSelect={onSelectBottleneck}
        />

        {error ? (
          <Typography
            id={launchOsIds.flow.surveyError}
            role="alert"
            color="error"
            variant="body2"
          >
            {error}
          </Typography>
        ) : null}

        <Button
          id={launchOsIds.flow.submit}
          name="submit"
          type="submit"
          variant="contained"
          disabled={!allAnswered || loading}
          aria-busy={loading}
          endIcon={loading ? undefined : <ArrowRight size={18} aria-hidden />}
          sx={{
            alignSelf: { xs: 'stretch', sm: 'flex-end' },
            px: 2.5,
            py: 1.25,
            background: launchOsColors.gradient,
            boxShadow: `0 0 24px ${launchOsColors.glow}`,
            transition: 'all 200ms ease',
            '&:hover': {
              background: launchOsColors.gradient,
              filter: 'brightness(1.08)',
              boxShadow: `0 0 32px ${launchOsColors.glow}`,
            },
          }}
        >
          {loading ? (
            <CircularProgress size={18} color="inherit" aria-label="Submitting" />
          ) : (
            launchOsWaitlistFlow.submitLabel
          )}
        </Button>
      </Stack>
    </Box>
  );
}
