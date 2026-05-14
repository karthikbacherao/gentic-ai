import { NextResponse, type NextRequest } from 'next/server';
import { assertCanRead } from '@/lib/api-auth';
import { getObservabilitySummaryWithRedis } from '@/lib/observability-stub';

export async function GET(request: NextRequest) {
  const auth = assertCanRead(request);
  if (auth) return auth;
  return NextResponse.json(await getObservabilitySummaryWithRedis());
}
