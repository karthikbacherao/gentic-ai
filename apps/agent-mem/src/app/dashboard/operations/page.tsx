import type { Metadata } from 'next';
import OperationsPageClient from './OperationsPageClient';

export const metadata: Metadata = {
  title: 'AgentMem · Operations',
};

export default function OperationsDashboardPage() {
  return <OperationsPageClient />;
}

