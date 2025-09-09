import { Suspense } from 'react';
import { AuditLogs } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function AuditPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<AuditLogs />
		</Suspense>
	);
} 