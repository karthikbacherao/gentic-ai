import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { launchOsHero, launchOsIds } from '@/cms/launchos';
import { EmailCaptureForm } from '@/components/landing/EmailCaptureForm';
import { renderWithProviders, screen, waitFor } from '@/test-utils/render';

describe('EmailCaptureForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes labeled email field and submit control with stable ids', () => {
    renderWithProviders(<EmailCaptureForm onEmailSubmit={vi.fn(async () => true)} />);

    const emailInput = screen.getByLabelText(launchOsHero.emailLabel);
    expect(emailInput).toHaveAttribute('id', launchOsIds.hero.emailInput);
    expect(emailInput).toHaveAttribute('name', 'email');
    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('autocomplete', 'email');
    expect(emailInput).toBeRequired();

    const form = document.getElementById(launchOsIds.hero.emailForm);
    expect(form).toBeTruthy();
    expect(form).toHaveAttribute('name', 'launchos-email-capture');

    const submit = screen.getByRole('button', { name: launchOsHero.ctaLabel });
    expect(submit).toHaveAttribute('id', launchOsIds.hero.submit);
    expect(submit).toHaveAttribute('type', 'submit');
  });

  it('shows an accessible validation error for invalid email', async () => {
    const user = userEvent.setup();
    const onEmailSubmit = vi.fn(async () => true);
    renderWithProviders(<EmailCaptureForm onEmailSubmit={onEmailSubmit} />);

    await user.type(screen.getByLabelText(launchOsHero.emailLabel), 'not-an-email');
    await user.click(screen.getByRole('button', { name: launchOsHero.ctaLabel }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(launchOsHero.emailInvalidError);
    expect(alert).toHaveAttribute('id', launchOsIds.hero.emailError);
    expect(onEmailSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid email through onEmailSubmit', async () => {
    const user = userEvent.setup();
    const onEmailSubmit = vi.fn(async () => true);

    renderWithProviders(<EmailCaptureForm onEmailSubmit={onEmailSubmit} />);

    await user.type(screen.getByLabelText(launchOsHero.emailLabel), 'Founder@Example.COM');
    await user.click(screen.getByRole('button', { name: launchOsHero.ctaLabel }));

    await waitFor(() => {
      expect(onEmailSubmit).toHaveBeenCalledWith('Founder@Example.COM');
    });
  });

  it('surfaces parent-provided API errors via role=alert', () => {
    renderWithProviders(
      <EmailCaptureForm onEmailSubmit={vi.fn(async () => false)} error="Rate limited" />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Rate limited');
  });
});
