import { NextRequest } from 'next/server';

async function getAuthTenantId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const res = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { authorization: authHeader },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user?.tenantId ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { urlId } = await req.json();
    
    if (!urlId) {
      return Response.json({ 
        success: false,
        error: 'URL ID is required' 
      }, { status: 400 });
    }

    // Call knowledge-source reindex API
    const tenantId = (await getAuthTenantId(req)) || process.env.KNOWLEDGE_SOURCE_TENANT_ID || 'demo-tenant';
    const response = await fetch(`${process.env.KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001'}/api/urls/${urlId}/reindex?tenantId=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to reindex URL in knowledge source');
    }

    const data = await response.json();
    
    return Response.json({
      success: true,
      message: 'URL reindexing job queued successfully',
      ...data
    });
  } catch (error) {
    console.error('Error reindexing URL:', error);
    return Response.json({ 
      success: false,
      error: 'Failed to reindex URL' 
    }, { status: 500 });
  }
}
