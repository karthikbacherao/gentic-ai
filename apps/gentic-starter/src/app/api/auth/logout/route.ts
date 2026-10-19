import { NextRequest } from 'next/server';
import { clearedSessionResponse } from '@/lib/auth/cookies';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { signOut } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  await signOut(token || '');
  return clearedSessionResponse({ ok: true });
}
