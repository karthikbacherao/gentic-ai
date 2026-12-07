'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { launchOsIds } from '@/cms/launchos';
import type { LandingCopy, LandingSurveyQuestion } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import type { WaitlistFormData } from '@/lib/waitlist/types';
import { launchOsColors } from '@/theme';

type QualificationFormProps = {
  formData: WaitlistFormData;
  loading: boolean;
  error: string | null;
  copy?: LandingCopy['waitlist'];
  onSelectPersona: (value: string) => void;
  onSelectStage: (value: string) => void;
  onSelectBottleneck: (value: string) => void;
  onBottleneckOtherChange: (value: string) => void;
  onSubmit: () => void;
};

type ChipQuestionProps = {
  questionId: string;
  label: string;
  options: readonly string[];
  value: string | null;
  onSelect: (value: string) => void;
};

function ChipQuestion({ questionId, label, options, value, onSelect }: ChipQuestionProps) {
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

function valueForQuestion(formData: WaitlistFormData, question: LandingSurveyQuestion): string | null {
  if (question.formKey === 'founderPersona') return formData.founderPersona;
  if (question.formKey === 'stage') {
    return question.freeText ? formData.stage || formData.bottleneckOther || null : formData.stage;
  }
  return formData.mainBottleneck;
}

export function QualificationForm({
  formData,
  loading,
  error,
  copy = techFounderLandingCopy.waitlist,
  onSelectPersona,
  onSelectStage,
  onSelectBottleneck,
  onBottleneckOtherChange,
  onSubmit,
}: QualificationFormProps) {
  const requiredAnswered = copy.questions
    .filter((q) => !q.optional)
    .every((q) => {
      const value = valueForQuestion(formData, q);
      if (!value) return false;
      if (value === 'Other' && formData.bottleneckOther.trim().length < 3) return false;
      return true;
    });

  const handleSelect = (question: LandingSurveyQuestion, value: string) => {
    if (question.formKey === 'founderPersona') onSelectPersona(value);
    else if (question.formKey === 'stage') onSelectStage(value);
    else onSelectBottleneck(value);
  };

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
            {copy.emailCapturedHint}
          </Typography>
        </Stack>

        <Typography
          id={launchOsIds.flow.title}
          component="h2"
          variant="h3"
          sx={{ fontSize: { xs: '1.25rem', md: '1.45rem' } }}
        >
          {copy.titleStepSurvey}
        </Typography>
        <Typography id={launchOsIds.flow.description} color="text.secondary" sx={{ mt: -1.5 }}>
          {copy.bodyStepSurvey}
        </Typography>

        {copy.questions.map((question) => {
          if (question.freeText) {
            const fieldId = launchOsIds.flow.option(question.id, 'free-text');
            const value =
              question.formKey === 'stage'
                ? formData.stage || formData.bottleneckOther
                : formData.bottleneckOther;
            return (
              <Box key={question.id} id={launchOsIds.flow.question(question.id)}>
                <Typography
                  id={launchOsIds.flow.questionLabel(question.id)}
                  fontWeight={600}
                  sx={{ mb: 1.25 }}
                >
                  {question.label}
                </Typography>
                <TextField
                  id={fieldId}
                  name={question.id}
                  label={question.optional ? 'Optional' : 'Your answer'}
                  placeholder={question.freeTextPlaceholder}
                  value={value}
                  onChange={(event) => {
                    const next = event.target.value;
                    if (question.formKey === 'stage') {
                      onSelectStage(next);
                      onBottleneckOtherChange(next);
                    } else if (question.formKey === 'founderPersona') {
                      onSelectPersona(next);
                    } else {
                      onBottleneckOtherChange(next);
                      if (!formData.mainBottleneck) onSelectBottleneck('Other');
                    }
                  }}
                  fullWidth
                  size="small"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(15, 23, 42, 0.55)',
                      color: 'common.white',
                    },
                    '& .MuiInputLabel-root': { color: 'text.secondary' },
                  }}
                />
              </Box>
            );
          }

          return (
            <Box key={question.id}>
              <ChipQuestion
                questionId={question.id}
                label={question.label}
                options={question.options}
                value={valueForQuestion(formData, question)}
                onSelect={(value) => handleSelect(question, value)}
              />
              {question.formKey === 'mainBottleneck' && formData.mainBottleneck === 'Other' ? (
                <TextField
                  id={launchOsIds.flow.option(question.id, 'other-detail')}
                  name="bottleneckOther"
                  label="Please specify"
                  value={formData.bottleneckOther}
                  onChange={(event) => onBottleneckOtherChange(event.target.value)}
                  required
                  fullWidth
                  size="small"
                  sx={{
                    mt: 1.5,
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(15, 23, 42, 0.55)',
                      color: 'common.white',
                    },
                    '& .MuiInputLabel-root': { color: 'text.secondary' },
                  }}
                />
              ) : null}
            </Box>
          );
        })}

        {error ? (
          <Typography id={launchOsIds.flow.surveyError} role="alert" color="error" variant="body2">
            {error}
          </Typography>
        ) : null}

        <Button
          id={launchOsIds.flow.submit}
          name="submit"
          type="submit"
          variant="contained"
          disabled={!requiredAnswered || loading}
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
            copy.submitLabel
          )}
        </Button>
      </Stack>
    </Box>
  );
}
