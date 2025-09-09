import { Suspense } from 'react';
import { Knowledge } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function KnowledgePage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<Knowledge />
		</Suspense>
	);
} 