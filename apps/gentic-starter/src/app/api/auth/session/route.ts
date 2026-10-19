import { NextRequest } from 'next/server';
import { jsonError, jsonOk } from '@/lib/api/errors';
import { getUserForToken } from '@/lib/auth/service';
import { SESSION_COOKIE } from '@/lib/auth/constants';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? await getUserForToken(token) : null;
  if (!user) {
    return jsonError(401, 'unauthenticated', 'No active session');
  }
  return jsonOk({ user });
}
