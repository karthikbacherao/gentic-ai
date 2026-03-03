import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';

const DEFAULT_TENANT_ID =
  process.env.ASKABLE_INTERNAL_COMPANY_TENANT_ID ||
  'askableInternalCompanyDashboard';

const MAX_LIMIT = 500;

export const dynamic = 'force-dynamic';

/**
 * GET: List business leads for the internal dashboard (e.g. to select for business enrichment).
 * Query: limit (default 100, max 500), tenantId (optional).
 * Returns minimal fields: id, name, website, industry, status, createdAt.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const tenantId =
    searchParams.get('tenantId') || DEFAULT_TENANT_ID;
  const limit = Math.min(
    parseInt(searchParams.get('limit') || '100', 10) || 100,
    MAX_LIMIT
  );

  try {
    const businesses = await prisma.askCdBusinessLead.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        website: true,
        industry: true,
        subIndustry: true,
        country: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ businesses });
  } catch (error) {
    console.error('[company-dashboard/business-leads] error', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
