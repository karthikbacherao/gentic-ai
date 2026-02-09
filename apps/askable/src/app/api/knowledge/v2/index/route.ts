import { NextRequest } from 'next/server';

async function getAuthTenantId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  console.log('🔍 getAuthTenantId - authHeader:', authHeader ? `${authHeader.substring(0, 20)}...` : 'none');
  
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('❌ getAuthTenantId - No valid Bearer token found');
    return null;
  }
  
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const sessionUrl = `${baseUrl}/api/auth/session`;
    console.log('🔍 getAuthTenantId - Calling session endpoint:', sessionUrl);
    
    const res = await fetch(sessionUrl, {
      headers: { authorization: authHeader },
    });
    
    console.log('🔍 getAuthTenantId - Session response status:', res.status);
    
    if (!res.ok) {
      const errorText =
        typeof res.text === 'function'
          ? await res.text()
          : typeof res.json === 'function'
            ? JSON.stringify(await res.json()).slice(0, 200)
            : String(res.status);
      console.log('❌ getAuthTenantId - Session endpoint failed:', res.status, errorText);
      return null;
    }
    
    const data = await res.json();
    console.log('🔍 getAuthTenantId - Session data:', { 
      success: data?.success, 
      hasUser: !!data?.user, 
      tenantId: data?.user?.tenantId 
    });
    
    return data?.user?.tenantId ?? null;
  } catch (error) {
    console.log('❌ getAuthTenantId - Error:', error);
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

    const authTenantId = await getAuthTenantId(req);
    const tenantId = authTenantId || process.env.KNOWLEDGE_SOURCE_TENANT_ID || 'demo-tenant';
    
    console.log('🔍 Index API - Auth tenantId:', authTenantId);
    console.log('🔍 Index API - Final tenantId:', tenantId);
    console.log('🔍 Index API - Environment fallback:', process.env.KNOWLEDGE_SOURCE_TENANT_ID);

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
