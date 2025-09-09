import { Suspense } from 'react';
import { HelpCenter } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function HelpCenterPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<HelpCenter />
		</Suspense>
	);
} 