import { Suspense } from 'react';
import { CustomReports } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function CustomReportsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<CustomReports />
		</Suspense>
	);
} 