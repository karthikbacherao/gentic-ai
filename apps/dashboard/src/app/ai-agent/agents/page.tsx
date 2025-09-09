import { Suspense } from 'react';
import AgentsServer from './agents-server';
import { LoadingSpinner } from '@/lib/db';

export default function AgentsPage() {
	return (
		<Suspense fallback={<LoadingSpinner message="Loading agents..." />}>
			<AgentsServer />
		</Suspense>
	);
} 