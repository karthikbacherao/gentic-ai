import type { Metadata } from 'next';
import SweepsPageClient from './SweepsPageClient';

export const metadata: Metadata = {
  title: 'AgentMem · Sweeps',
};

export default function SweepsDashboardPage() {
  return <SweepsPageClient />;
}
