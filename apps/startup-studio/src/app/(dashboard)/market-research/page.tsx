import { redirect } from 'next/navigation';
import { LockedStagePage } from '@/components/dashboard/LockedStagePage';
import { MarketResearchSectionFlow } from '@/components/market-research/MarketResearchSectionFlow';
import { getSessionUser } from '@/lib/auth/session';
import { syncMarketResearchUnlock } from '@/lib/market-research/sync-unlock';

export default async function MarketResearchPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/market-research');

  const progress = await syncMarketResearchUnlock({
    tenantId: user.tenantId,
    userId: user.userId,
  });
  const stage = progress.find((row) => row.stageId === 'market_research');
  if (!stage || stage.status === 'locked') {
    return <LockedStagePage title="Market Research" />;
  }

  return <MarketResearchSectionFlow />;
}
