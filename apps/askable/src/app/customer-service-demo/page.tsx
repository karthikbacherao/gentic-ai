import { redirect } from 'next/navigation';

const DEFAULT_WEALTH_DEMO = '/wealth-management/happyinvestor-in';

function legacyTabToPortfolioQuery(tab: string): string {
  const t = tab.toLowerCase();
  if (t === 'transaction') return 'transactions';
  if (t === 'ticket') return 'tickets';
  if (t === 'support') return 'tickets';
  if (t === 'overview') return 'overview';
  if (
    t === 'portfolio' ||
    t === 'performance' ||
    t === 'risk' ||
    t === 'transactions' ||
    t === 'tickets'
  ) {
    return t;
  }
  return 'portfolio';
}

/**
 * Legacy URL: send visitors to the Happy Investor demo under `/wealth-management/happyinvestor-in`.
 * Root `/customer-service-demo` → that hub (no tab). `?tab=` deep-links onboarding or portfolio sections.
 */
export default async function LegacyCustomerServiceDemoRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const rawTab = (sp?.tab || '').toLowerCase();

  if (!rawTab || rawTab === 'overview') {
    redirect(DEFAULT_WEALTH_DEMO);
  }

  const q = legacyTabToPortfolioQuery(rawTab);
  if (q === 'overview') {
    redirect(DEFAULT_WEALTH_DEMO);
  }

  redirect(`${DEFAULT_WEALTH_DEMO}/portfolio?tab=${encodeURIComponent(q)}`);
}
