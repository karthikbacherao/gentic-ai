import { Suspense } from 'react';
import { ApiTriggers } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ApiTriggersPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<ApiTriggers />
		</Suspense>
	);
} 