import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, rerender } from '@testing-library/react';
// Direct path so we don't pull in the full dashboard index (which pulls in theme/next/font)
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import customerServiceDemoConfig from '@/cms/customer-service-demo';

describe('CustomerServiceDemoDashboard initial tab behavior', () => {
  it('defaults to overview when no initialTabId is provided', () => {
    render(<CustomerServiceDemoDashboard config={customerServiceDemoConfig} />);
    // Overview renders the "Customer snapshot" heading
    expect(screen.getByText('Customer snapshot')).toBeInTheDocument();
  });

  it('respects a valid initialTabId on first render', () => {
    render(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        initialTabId="transactions"
      />,
    );
    expect(screen.getByText('Recent transactions')).toBeInTheDocument();
  });

  it('updates active tab when initialTabId changes', () => {
    const { rerender } = render(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        initialTabId="overview"
      />,
    );
    expect(screen.getByText('Customer snapshot')).toBeInTheDocument();

    rerender(
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        initialTabId="tickets"
      />,
    );
    expect(screen.getByText('Support tickets')).toBeInTheDocument();
  });
});
