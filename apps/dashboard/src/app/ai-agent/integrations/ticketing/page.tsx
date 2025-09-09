import { Suspense } from 'react';
import { TicketingIntegrations } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function TicketingIntegrationsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<TicketingIntegrations />
		</Suspense>
	);
} 