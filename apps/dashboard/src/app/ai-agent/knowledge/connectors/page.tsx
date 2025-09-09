import { Suspense } from 'react';
import { DataConnectors } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function DataConnectorsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<DataConnectors />
		</Suspense>
	);
} 