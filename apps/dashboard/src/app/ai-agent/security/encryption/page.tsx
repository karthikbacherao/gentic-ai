import { Suspense } from 'react';
import { DataEncryption } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function EncryptionPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<DataEncryption />
		</Suspense>
	);
} 