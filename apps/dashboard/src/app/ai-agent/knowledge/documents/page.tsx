import { Suspense } from 'react';
import { DocumentUpload } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function DocumentUploadPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<DocumentUpload />
		</Suspense>
	);
} 