import { Suspense } from 'react';
import { ApiSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ApiSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<ApiSettings />
		</Suspense>
	);
} 