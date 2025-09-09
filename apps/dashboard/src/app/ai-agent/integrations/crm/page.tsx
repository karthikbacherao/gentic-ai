import { Suspense } from 'react';
import { CrmIntegrations } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function CrmIntegrationsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<CrmIntegrations />
		</Suspense>
	);
} 