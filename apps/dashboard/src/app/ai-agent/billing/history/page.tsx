import { Suspense } from 'react';
import { PaymentHistory } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function PaymentHistoryPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<PaymentHistory />
		</Suspense>
	);
} 