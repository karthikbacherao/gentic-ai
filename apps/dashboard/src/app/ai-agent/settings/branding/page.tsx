import { Suspense } from 'react';
import { BrandingSettings } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

export default function BrandingSettingsPage() {
	return (
		<Suspense fallback={<AIAgentDashboardSkeleton />}>
			<BrandingSettings />
		</Suspense>
	);
} 