import { NextRequest, NextResponse } from 'next/server';
import { runLeadEnrichmentWorkflow } from '@/lib/workflows/internal/company-workflows';

const DEFAULT_TENANT_ID =
  process.env.ASKABLE_INTERNAL_COMPANY_TENANT_ID ||
  'askableInternalCompanyDashboard';

function jsonSafeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'bigint' ? Number(v) : v
    )
  );
}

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
  const { freeForm, tenantId, userId } = body || {};

  const resolvedTenantId: string = tenantId || DEFAULT_TENANT_ID;
  const resolvedUserId: string = resolveUserId(req, userId);

  if (!freeForm || typeof freeForm !== 'string') {
    return NextResponse.json(
      { error: 'freeForm is required' },
      { status: 400 }
    );
  }

  try {
    const result = await runLeadEnrichmentWorkflow({
      tenantId: resolvedTenantId,
      userId: resolvedUserId,
      freeForm,
    });

    return NextResponse.json(jsonSafeBigInt(result));
  } catch (error) {
    console.error('[company-dashboard/lead-enrichment] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

