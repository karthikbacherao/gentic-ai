import { Suspense } from 'react';
import { RoleBasedAccess } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function RBACPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<RoleBasedAccess />
		</Suspense>
	);
} 