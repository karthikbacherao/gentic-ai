import { Suspense } from 'react';
import { AccountSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function AccountSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<AccountSettings />
		</Suspense>
	);
} 