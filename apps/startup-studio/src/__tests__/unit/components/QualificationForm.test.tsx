import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { launchOsIds, launchOsWaitlistFlow } from '@/cms/launchos';
import { QualificationForm } from '@/components/landing/QualificationForm';
import type { WaitlistFormData } from '@/lib/waitlist/types';
import { renderWithProviders, screen, within } from '@/test-utils/render';

const baseFormData: WaitlistFormData = {
  email: 'founder@example.com',
  founderPersona: null,
  stage: null,
  mainBottleneck: null,
};

describe('QualificationForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes labeled chip radiogroups with stable option ids', () => {
    renderWithProviders(
      <QualificationForm
        formData={baseFormData}
        loading={false}
        error={null}
        onSelectPersona={vi.fn()}
        onSelectStage={vi.fn()}
        onSelectBottleneck={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const form = document.getElementById(launchOsIds.flow.surveyForm);
    expect(form).toBeTruthy();
    expect(form).toHaveAttribute('name', 'launchos-qualifier-survey');

    for (const question of launchOsWaitlistFlow.questions) {
      const group = screen.getByRole('radiogroup', { name: question.label });
      expect(document.getElementById(launchOsIds.flow.questionLabel(question.id))).toHaveTextContent(
        question.label,
      );

      for (const option of question.options) {
        const chip = within(group).getByRole('radio', { name: option });
        expect(chip).toHaveAttribute('id', launchOsIds.flow.option(question.id, option));
        expect(chip).toHaveAttribute('aria-checked', 'false');
      }
    }

    const submit = screen.getByRole('button', { name: launchOsWaitlistFlow.submitLabel });
    expect(submit).toHaveAttribute('id', launchOsIds.flow.submit);
    expect(submit).toBeDisabled();
  });

  it('selects chips and enables Complete Application when all answers are set', async () => {
    const user = userEvent.setup();
    const onSelectPersona = vi.fn();
    const onSelectStage = vi.fn();
    const onSelectBottleneck = vi.fn();
    const onSubmit = vi.fn();

    const { rerender } = renderWithProviders(
      <QualificationForm
        formData={baseFormData}
        loading={false}
        error={null}
        onSelectPersona={onSelectPersona}
        onSelectStage={onSelectStage}
        onSelectBottleneck={onSelectBottleneck}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('radio', { name: 'Technical' }));
    expect(onSelectPersona).toHaveBeenCalledWith('Technical');

    await user.click(screen.getByRole('radio', { name: 'Ideation' }));
    expect(onSelectStage).toHaveBeenCalledWith('Ideation');

    await user.click(screen.getByRole('radio', { name: 'Customer Interviews' }));
    expect(onSelectBottleneck).toHaveBeenCalledWith('Customer Interviews');

    const filled: WaitlistFormData = {
      email: 'founder@example.com',
      founderPersona: 'Technical',
      stage: 'Ideation',
      mainBottleneck: 'Customer Interviews',
    };

    rerender(
      <QualificationForm
        formData={filled}
        loading={false}
        error={null}
        onSelectPersona={onSelectPersona}
        onSelectStage={onSelectStage}
        onSelectBottleneck={onSelectBottleneck}
        onSubmit={onSubmit}
      />,
    );

    const submit = screen.getByRole('button', { name: launchOsWaitlistFlow.submitLabel });
    expect(submit).toBeEnabled();
    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows an accessible error alert', () => {
    renderWithProviders(
      <QualificationForm
        formData={baseFormData}
        loading={false}
        error="Survey unavailable"
        onSelectPersona={vi.fn()}
        onSelectStage={vi.fn()}
        onSelectBottleneck={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Survey unavailable');
    expect(alert).toHaveAttribute('id', launchOsIds.flow.surveyError);
  });
});
