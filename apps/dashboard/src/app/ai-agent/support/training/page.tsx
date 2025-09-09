import { Suspense } from 'react';
import { TrainingResources } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function TrainingResourcesPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<TrainingResources />
		</Suspense>
	);
} 