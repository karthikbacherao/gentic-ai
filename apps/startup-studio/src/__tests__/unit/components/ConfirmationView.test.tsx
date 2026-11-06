import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { launchOsIds, launchOsWaitlistFlow } from '@/cms/launchos';
import { ConfirmationView } from '@/components/landing/ConfirmationView';
import { renderWithProviders, screen } from '@/test-utils/render';

describe('ConfirmationView', () => {
  it('renders high-delight confirmation copy with stable ids', () => {
    renderWithProviders(<ConfirmationView email="founder@example.com" />);

    expect(document.getElementById(launchOsIds.flow.confirmation)).toBeTruthy();
    expect(screen.getByText(launchOsWaitlistFlow.confirmationTitle)).toBeInTheDocument();
    expect(screen.getByText(launchOsWaitlistFlow.confirmationBody)).toBeInTheDocument();
    expect(screen.getByText(/Sent to founder@example.com/i)).toBeInTheDocument();
  });
});
