'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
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

const PRIMARY_BOTTLENECKS = [
  'Customer Interviews',
  'Scope Creep',
  'Finding Initial Users',
] as const satisfies readonly MainBottleneck[];

const DROPDOWN_BOTTLENECKS = [
  'Technical Execution',
  'Fundraising / Capital',
  'Other',
] as const satisfies readonly MainBottleneck[];

type QualificationFormProps = {
  formData: WaitlistFormData;
  loading: boolean;
  error: string | null;
  onSelectPersona: (value: FounderPersona) => void;
  onSelectStage: (value: FounderStage) => void;
  onSelectBottleneck: (value: MainBottleneck) => void;
  onBottleneckOtherChange: (value: string) => void;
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

const chipSx = {
  height: 36,
  px: 0.5,
  fontWeight: 550,
  borderWidth: 1,
  borderStyle: 'solid',
  transition: 'all 200ms ease',
} as const;

export function QualificationForm({
  formData,
  loading,
  error,
  onSelectPersona,
  onSelectStage,
  onSelectBottleneck,
  onBottleneckOtherChange,
  onSubmit,
}: QualificationFormProps) {
  const bottleneckQuestion = launchOsWaitlistFlow.questions[2];
  const dropdownSelected = DROPDOWN_BOTTLENECKS.includes(
    formData.mainBottleneck as (typeof DROPDOWN_BOTTLENECKS)[number],
  )
    ? formData.mainBottleneck
    : '';

  const allAnswered = Boolean(
    formData.founderPersona &&
      formData.stage &&
      formData.mainBottleneck &&
      (formData.mainBottleneck !== 'Other' || formData.bottleneckOther.trim().length >= 3),
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const bottleneckSelectId = launchOsIds.flow.option('mainBottleneck', 'select');
  const bottleneckOtherId = launchOsIds.flow.option('mainBottleneck', 'other-detail');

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

        <Box id={launchOsIds.flow.question('mainBottleneck')}>
          <Typography
            id={launchOsIds.flow.questionLabel('mainBottleneck')}
            fontWeight={600}
            sx={{ mb: 1.25 }}
          >
            {bottleneckQuestion.label}
          </Typography>
          <Stack
            role="radiogroup"
            aria-labelledby={launchOsIds.flow.questionLabel('mainBottleneck')}
            direction="row"
            useFlexGap
            flexWrap="wrap"
            spacing={1}
            sx={{ mb: 1.5 }}
          >
            {PRIMARY_BOTTLENECKS.map((option) => {
              const selected = formData.mainBottleneck === option;
              return (
                <Chip
                  key={option}
                  id={launchOsIds.flow.option('mainBottleneck', option)}
                  component="button"
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={option}
                  label={option}
                  clickable
                  color={selected ? 'primary' : 'default'}
                  variant={selected ? 'filled' : 'outlined'}
                  onClick={() => onSelectBottleneck(option)}
                  sx={{
                    ...chipSx,
                    borderColor: selected ? 'primary.main' : 'rgba(148, 163, 184, 0.28)',
                    bgcolor: selected ? 'rgba(99, 102, 241, 0.28)' : 'rgba(15, 23, 42, 0.55)',
                    color: selected ? 'common.white' : 'text.secondary',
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

          <FormControl fullWidth size="small">
            <InputLabel id={`${bottleneckSelectId}-label`}>More options or Other</InputLabel>
            <Select
              id={bottleneckSelectId}
              labelId={`${bottleneckSelectId}-label`}
              label="More options or Other"
              value={dropdownSelected || ''}
              onChange={(event) => onSelectBottleneck(event.target.value as MainBottleneck)}
              sx={{
                bgcolor: 'rgba(15, 23, 42, 0.55)',
                color: 'common.white',
                '.MuiOutlinedInput-notchedOutline': {
                  borderColor: 'rgba(148, 163, 184, 0.28)',
                },
              }}
            >
              {DROPDOWN_BOTTLENECKS.map((option) => (
                <MenuItem key={option} value={option}>
                  {option === 'Other' ? 'Other (freeform below)' : option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {formData.mainBottleneck === 'Other' ? (
            <TextField
              id={bottleneckOtherId}
              name="bottleneckOther"
              label="Describe your bottleneck"
              placeholder={bottleneckQuestion.otherPlaceholder}
              value={formData.bottleneckOther}
              onChange={(event) => onBottleneckOtherChange(event.target.value)}
              required
              fullWidth
              size="small"
              multiline
              minRows={2}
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
