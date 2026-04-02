import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
// Direct path so we don't pull in the full dashboard index (which pulls in theme/next/font)
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import customerServiceDemoConfig from '@/cms/customer-service-demo';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe('CustomerServiceDemoDashboard initial tab behavior', () => {
  it('defaults to overview when no activeTabId is provided', () => {
    render(<CustomerServiceDemoDashboard config={customerServiceDemoConfig} />);
    // Overview renders the onboarding title
    expect(screen.getByText('HNI onboarding agent')).toBeInTheDocument();
  });

  it('respects a valid activeTabId on first render', () => {
    render(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        activeTabId="transactions"
      />,
    );
    expect(screen.getByText('Recent transactions')).toBeInTheDocument();
  });

  it('updates active tab when activeTabId changes', () => {
    const { rerender } = render(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        activeTabId="overview"
      />,
    );
    expect(screen.getByText('HNI onboarding agent')).toBeInTheDocument();

    rerender(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        activeTabId="tickets"
      />,
    );
    expect(screen.getByText('Support tickets')).toBeInTheDocument();
  });
});
