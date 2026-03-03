import { NextRequest, NextResponse } from 'next/server';
import { runBusinessEnrichmentWorkflow } from '@/lib/workflows/internal/company-workflows';

const DEFAULT_TENANT_ID =
  process.env.ASKABLE_INTERNAL_COMPANY_TENANT_ID ||
  'askableInternalCompanyDashboard';

function resolveUserId(req: NextRequest, bodyUserId?: string | null): string {
  return (
    bodyUserId ||
    req.headers.get('x-user-id') ||
    process.env.ASKABLE_INTERNAL_DEFAULT_USER_ID ||
    'internal-system-user'
  );
}

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { businessLeadIds, tenantId, userId } = body || {};

  const resolvedTenantId: string = tenantId || DEFAULT_TENANT_ID;
  const resolvedUserId: string = resolveUserId(req, userId);

  if (
    !Array.isArray(businessLeadIds) ||
    businessLeadIds.length === 0
  ) {
    return NextResponse.json(
      { error: 'businessLeadIds is required and must be a non-empty array' },
      { status: 400 }
    );
  }

  try {
    const result = await runBusinessEnrichmentWorkflow({
      tenantId: resolvedTenantId,
      userId: resolvedUserId,
      businessLeadIds,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[company-dashboard/business-enrichment] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
