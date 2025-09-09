import { Suspense } from 'react';
import { GeneralSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function GeneralSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<GeneralSettings />
		</Suspense>
	);
} 