import { Suspense } from 'react';
import { MarketingIntegrations } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function MarketingIntegrationsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<MarketingIntegrations />
		</Suspense>
	);
} 