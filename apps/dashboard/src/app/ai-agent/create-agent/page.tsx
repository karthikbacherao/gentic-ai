import { Suspense } from 'react';
import { AIAgentDashboard } from "@repo/ui/dashboard/ai-agent";
import { getAgentTemplates, getKnowledgeSources, getWorkflows, getCreateAgentCategories, getCreateAgentTypes } from '@/lib/db';
import CreateAgentClient from './CreateAgentClient';
import { CreateAgentSkeleton } from '@/lib/db';

export default async function CreateAgentPage() {
  // Fetch data server-side
  const [templates, knowledgeSources, workflows, categories, types] = await Promise.all([
    getAgentTemplates(),
    getKnowledgeSources(),
    getWorkflows(),
    getCreateAgentCategories(),
    getCreateAgentTypes()
  ]);

  return (
      <Suspense fallback={<CreateAgentSkeleton />}>
        <CreateAgentClient 
          initialTemplates={templates}
          initialKnowledgeSources={knowledgeSources}
          initialWorkflows={workflows}
          initialCategories={categories}
          initialTypes={types}
        />
      </Suspense>
  );
} 