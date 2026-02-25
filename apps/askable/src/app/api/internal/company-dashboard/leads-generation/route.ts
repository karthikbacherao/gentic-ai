import { NextRequest, NextResponse } from 'next/server';
import {
  runLeadsGenerationWorkflow,
  saveBusinessLeads,
  generatePeopleForBusinessLeads,
} from '@/lib/workflows/internal/company-workflows';

const DEFAULT_TENANT_ID =
  process.env.ASKABLE_INTERNAL_COMPANY_TENANT_ID ||
  'askableInternalCompanyDashboard';

function resolveUserId(req: NextRequest, bodyUserId?: string | null): string {
  // For now we rely on an internal header or explicit body override.
  // This can be replaced with authenticated session logic when needed.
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
  const { action, criteria, businesses, businessLeadIds, personLeadIds, tenantId, userId } =
    body || {};

  const resolvedTenantId: string = tenantId || DEFAULT_TENANT_ID;
  const resolvedUserId: string = resolveUserId(req, userId);

  try {
    switch (action) {
      case 'generate-businesses': {
        if (!criteria || typeof criteria !== 'string') {
          return NextResponse.json(
            { error: 'criteria is required' },
            { status: 400 }
          );
        }
        const result = await runLeadsGenerationWorkflow({
          tenantId: resolvedTenantId,
          userId: resolvedUserId,
          criteria,
        });
        return NextResponse.json(result);
      }
      case 'save-business-leads': {
        if (!criteria || !Array.isArray(businesses)) {
          return NextResponse.json(
            { error: 'criteria and businesses[] are required' },
            { status: 400 }
          );
        }
        const created = await saveBusinessLeads({
          tenantId: resolvedTenantId,
          userId: resolvedUserId,
          criteria,
          businesses,
        });
        return NextResponse.json({ created });
      }
      case 'generate-people': {
        if (!Array.isArray(businessLeadIds) || !businessLeadIds.length) {
          return NextResponse.json(
            { error: 'businessLeadIds[] is required' },
            { status: 400 }
          );
        }
        const people = await generatePeopleForBusinessLeads({
          tenantId: resolvedTenantId,
          userId: resolvedUserId,
          businessLeadIds,
        });
        return NextResponse.json({ people });
      }
      default:
        return NextResponse.json(
          { error: 'Unsupported action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('[company-dashboard/leads-generation] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

