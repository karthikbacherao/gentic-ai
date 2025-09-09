import { Suspense } from 'react';
import { PerformanceDashboard } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function PerformanceDashboardPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<PerformanceDashboard />
		</Suspense>
	);
} 