import { Suspense } from 'react';
import { WebsiteCrawling } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function WebsiteCrawlingPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<WebsiteCrawling />
		</Suspense>
	);
} 