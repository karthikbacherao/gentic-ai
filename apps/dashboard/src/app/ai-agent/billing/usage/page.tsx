import { Suspense } from 'react';
import { UsageTracking } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function UsageTrackingPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<UsageTracking />
		</Suspense>
	);
} 