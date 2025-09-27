import { NextRequest } from 'next/server';

async function getAuthTenantId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    const res = await fetch(`${req.nextUrl.origin}/api/auth/session`, {
      headers: { authorization: authHeader },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user?.tenantId ?? null;
  } catch {
    return null;
  }
}
// No need to import knowledgeServiceV2 for this endpoint

export async function POST(req: NextRequest) {
  try {
    const { url, websiteId } = await req.json();
    
    if (!url) {
      return Response.json({ 
        success: false,
        error: 'URL is required' 
      }, { status: 400 });
    }

    const tenantId = (await getAuthTenantId(req)) || process.env.KNOWLEDGE_SOURCE_TENANT_ID || 'demo-tenant';

    // Call knowledge-source websites API to create website and trigger indexing
    const response = await fetch(`${process.env.KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001'}/api/websites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        tenantId
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to index URL in knowledge source');
    }

    const data = await response.json();
    
    return Response.json({
      success: true,
      message: 'URL indexing job queued successfully',
      ...data
    });
  } catch (error) {
    console.error('Error indexing URL:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to index URL' 
    }, { status: 500 });
  }
}
