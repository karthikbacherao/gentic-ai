import { MemService } from '@repo/lib/gentic/mem';
import { getMemRuntime } from './mem-runtime';
import { getManagedEmbedding } from './managed-embedding-provider';
import { rerankWithGeminiIfConfigured } from './retrieval-enhancements';
import { getWorkflowLlmProviderIfConfigured } from './workflow-llm-provider';

export function getMemService(): MemService {
  const { repo, policy, spaces } = getMemRuntime();

  const workflowLlmProvider = getWorkflowLlmProviderIfConfigured();

  return new MemService({
    repo,
    policy,
    spaces,
    embeddingProvider: async (text) => getManagedEmbedding(text),
    rerankProvider: async (query, nodes) => rerankWithGeminiIfConfigured(query, nodes),
    workflowLlmProvider,
  });
}
