import { Suspense } from 'react';
import { TeamSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

export default function UsersSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<TeamSettings />
		</Suspense>
	);
} 