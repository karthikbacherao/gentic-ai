import { Suspense } from 'react';
import { ContactSupport } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function ContactSupportPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<ContactSupport />
		</Suspense>
	);
} 