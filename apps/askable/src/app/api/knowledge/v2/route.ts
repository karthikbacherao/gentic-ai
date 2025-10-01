import { NextRequest } from 'next/server';
import { knowledgeServiceV2 } from '../../../../../../../packages/lib/src/services/knowledgeServiceV2';

async function getAuthUser(req: NextRequest): Promise<{ id: string; tenantId: string } | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const res = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { authorization: authHeader },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.user?.id || !data?.user?.tenantId) return null;
    return { id: data.user.id, tenantId: data.user.tenantId };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (authUser) {
      // Prefer explicit tenantId from session (already in askable-<userId> form)
      knowledgeServiceV2.setTenantId(authUser.tenantId);
    }
    const knowledgeBase = await knowledgeServiceV2.loadKnowledgeBase();
    
    return Response.json({
      success: true,
      ...knowledgeBase
    });
  } catch (error) {
    console.error('Error loading v2 knowledge base:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to load knowledge base' 
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query, modelType = 'gemini-live' } = await req.json();
    
    if (!query) {
      return Response.json({ 
        success: false,
        error: 'Query is required' 
      }, { status: 400 });
    }
    const authUser = await getAuthUser(req);
    if (authUser) {
      knowledgeServiceV2.setTenantId(authUser.tenantId);
    }
    const searchResult = await knowledgeServiceV2.searchKnowledge(query, modelType);
    
    return Response.json({
      success: true,
      ...searchResult
    });
  } catch (error) {
    console.error('Error searching v2 knowledge base:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to search knowledge base' 
    }, { status: 500 });
  }
}
