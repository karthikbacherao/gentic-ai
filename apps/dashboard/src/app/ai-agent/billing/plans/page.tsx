import { Suspense } from 'react';
import { SubscriptionPlans } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function SubscriptionPlansPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<SubscriptionPlans />
		</Suspense>
	);
} 