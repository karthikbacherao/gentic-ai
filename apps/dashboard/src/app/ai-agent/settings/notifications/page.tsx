import { Suspense } from 'react';
import { NotificationsSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function NotificationsSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<NotificationsSettings />
		</Suspense>
	);
} 