import { Suspense } from 'react';
import { AIAgentDashboard } from "@repo/ui/dashboard/ai-agent";
import { getTemplates, getTemplateCategories, getTemplateStats } from '@/lib/db';
import TemplatesClient from '@/app/ai-agent/templates/TemplatesClient';
import { TemplatesSkeleton } from '@/lib/db';

export default async function TemplatesPage() {
  // Fetch data server-side
  const [templates, categories, stats] = await Promise.all([
    getTemplates(),
    getTemplateCategories(),
    getTemplateStats()
  ]);

  return (
      <Suspense fallback={<TemplatesSkeleton />}>
        <TemplatesClient 
          initialTemplates={templates}
          initialCategories={categories}
          initialStats={stats}
        />
      </Suspense>
  );
} 