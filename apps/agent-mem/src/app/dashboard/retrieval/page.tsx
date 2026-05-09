import type { Metadata } from 'next';
import RetrievalPlaygroundClient from './RetrievalPlaygroundClient';

export const metadata: Metadata = {
  title: 'AgentMem · Retrieval',
};

export default function RetrievalDashboardPage() {
  return <RetrievalPlaygroundClient />;
}
