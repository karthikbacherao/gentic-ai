import { handleRetrieveKnowledgeBase } from
  '@repo/lib/utils/knowledge-retrieve-handler';

export async function GET(request: Request): Promise<Response> {
  return handleRetrieveKnowledgeBase(request);
}
