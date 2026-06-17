import { NextRequest, NextResponse } from 'next/server';

import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { listIntegrationScopingBundlesForVendor } from '@/lib/gentic/integrations/scoping';
import { defaultConnectionKindForVendor } from '@/lib/gentic/integrations/vendor-meta';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

type RouteParams = { params: Promise<{ vendor: string }> };

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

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
