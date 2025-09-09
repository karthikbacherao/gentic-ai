import { Suspense } from 'react';
import { ApiDocs } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ApiDocsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<ApiDocs />
		</Suspense>
	);
} 