import React from 'react';
import { redirect } from 'next/navigation';

export default function CustomerServiceDemoPage({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const rawTab = (searchParams?.tab || '').toLowerCase();

  // Allow simple aliases like `transaction` → `transactions`
  const normalizedTab =
    rawTab === 'transaction'
      ? 'transactions'
      : rawTab === 'ticket'
        ? 'tickets'
        : rawTab || 'overview';

  const routeForTab = (tabId: string) => {
    switch (tabId) {
      case 'overview':
        return '/customer-service-demo/onboarding';
      default:
        return `/customer-service-demo/${tabId}`;
    }
  };

  redirect(routeForTab(normalizedTab));
}

