import { Suspense } from 'react';
import { ApiIntegrations } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ApiIntegrationsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<ApiIntegrations />
		</Suspense>
	);
} 