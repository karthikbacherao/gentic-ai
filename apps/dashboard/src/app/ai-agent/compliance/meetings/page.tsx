import { Suspense } from 'react';
import { Compliance } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ComplianceMeetingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<Compliance />
		</Suspense>
	);
}
