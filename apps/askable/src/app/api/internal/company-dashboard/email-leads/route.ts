import { NextRequest, NextResponse } from 'next/server';
import { runEmailLeadWorkflow } from '@/lib/workflows/internal/company-workflows';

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
  const { personLeadIds, tenantId, userId } = body || {};

  const resolvedTenantId: string = tenantId || DEFAULT_TENANT_ID;
  const resolvedUserId: string = resolveUserId(req, userId);

  if (!Array.isArray(personLeadIds) || !personLeadIds.length) {
    return NextResponse.json(
      { error: 'personLeadIds[] is required' },
      { status: 400 }
    );
  }

  try {
    const result = await runEmailLeadWorkflow({
      tenantId: resolvedTenantId,
      userId: resolvedUserId,
      personLeadIds,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('[company-dashboard/email-leads] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

