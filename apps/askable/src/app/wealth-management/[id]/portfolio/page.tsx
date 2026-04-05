import React from 'react';
import customerServiceDemoConfig from '@/cms/customer-service-demo';
import { CustomerServiceDemoDashboard } from '@repo/ui/components/dashboard/customer-service/CustomerServiceDemoDashboard';
import { WealthManagementDemoWidgetLoader } from '../../WealthManagementDemoWidgetLoader';
import { requireWealthManagementDemoId } from '@/lib/wealth-management-demo';

function normalizeTabParam(raw: string | undefined): string {
  const t = (raw || 'portfolio').toLowerCase();
  if (t === 'transaction') return 'transactions';
  if (t === 'ticket') return 'tickets';
  if (t === 'support') return 'tickets';
  if (
    t === 'overview' ||
    t === 'portfolio' ||
    t === 'performance' ||
    t === 'risk' ||
    t === 'transactions' ||
    t === 'tickets'
  ) {
    return t === 'overview' ? 'portfolio' : t;
  }
  return 'portfolio';
}

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default async function WealthManagementPortfolioPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  requireWealthManagementDemoId(id);
  const sp = await searchParams;
  const activeTabId = normalizeTabParam(typeof sp.tab === 'string' ? sp.tab : undefined);
  const basePath = `/wealth-management/${id}`;

  return (
    <>
      <CustomerServiceDemoDashboard
        config={customerServiceDemoConfig}
        activeTabId={activeTabId}
        basePath={basePath}
      />

      <WealthManagementDemoWidgetLoader
        apiBaseUrl={process.env.NODE_ENV === 'production' ? 'https://askable.gentic.in' : 'http://localhost:3000'}
        siteId="happy-investor-cs"
      />
    </>
  );
}
