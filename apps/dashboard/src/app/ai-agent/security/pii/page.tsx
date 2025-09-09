import { Suspense } from 'react';
import { PIIHandling } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function PIIPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<PIIHandling />
		</Suspense>
	);
} 