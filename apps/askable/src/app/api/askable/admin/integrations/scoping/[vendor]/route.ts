import { NextRequest, NextResponse } from 'next/server';

import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { listIntegrationScopingBundlesForVendor } from '@/lib/integrations/scoping';
import { defaultConnectionKindForVendor } from '@/lib/integrations/vendor-meta';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

type RouteParams = { params: Promise<{ vendor: string }> };

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  const { vendor } = await params;
  const bundles = listIntegrationScopingBundlesForVendor(vendor);
  return NextResponse.json({
    success: true,
    data: {
      vendor,
      defaultConnectionKind: defaultConnectionKindForVendor(vendor),
      bundles,
    },
  });

}
