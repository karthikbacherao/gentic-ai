import { Suspense } from 'react';
import { Analytics } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function AnalyticsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<Analytics />
		</Suspense>
	);
} 