import StarterMarketingHome from '@/components/StarterMarketingHome';
import { loadHomepageCopy } from '@/lib/marketing/load-homepage-copy';

export const dynamic = 'force-dynamic';

export default function MarketingHomePage() {
  const homepage = loadHomepageCopy();
  return <StarterMarketingHome homepage={homepage} />;
}
