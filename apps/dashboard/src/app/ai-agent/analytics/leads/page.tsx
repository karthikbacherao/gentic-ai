import { Suspense } from 'react';
import { LeadMetrics } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function LeadMetricsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<LeadMetrics />
		</Suspense>
	);
} 