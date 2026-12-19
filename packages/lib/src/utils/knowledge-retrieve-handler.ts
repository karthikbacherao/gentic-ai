/**
 * GET handler for /api/retrieve-knowledge-base?id=&format=
 */

import {
  isSafeKnowledgeBaseId,
  loadStoredKnowledgeBase,
} from './knowledge-retrieve-store';

export async function handleRetrieveKnowledgeBase(
  request: Request,
): Promise<Response> {
  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim() ?? '';
  const format =
    url.searchParams.get('format')?.trim().toLowerCase() || 'json';

  if (!id) {
    return Response.json(
      { success: false, error: 'id is required' },
      { status: 400 },
    );
  }

  if (!isSafeKnowledgeBaseId(id)) {
    return Response.json(
      { success: false, error: 'id is invalid' },
      { status: 400 },
    );
  }

  const stored = loadStoredKnowledgeBase(id);
  if (!stored) {
    return Response.json(
      { success: false, error: 'knowledge base not found' },
      { status: 404 },
    );
  }

  if (format === 'markdown' || format === 'md') {
    return new Response(stored.markdown, {
      status: 200,
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'cache-control': 'public, max-age=300',
      },
    });
  }

  return Response.json(
    {
      success: true,
      id: stored.id,
      format: 'json',
      markdown: stored.markdown,
      knowledgeBase: stored.knowledgeBase,
      ...stored.knowledgeBase,
    },
    {
      status: 200,
      headers: {
        'cache-control': 'public, max-age=300',
      },
    },
  );
}
