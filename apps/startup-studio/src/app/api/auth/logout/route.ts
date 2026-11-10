import { clearedSessionResponse } from '@/lib/auth/cookies';
import { getSessionToken } from '@/lib/auth/session';
import { signOut } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  const token = await getSessionToken();
  if (token) {
    await signOut(token);
  }
  return clearedSessionResponse({ ok: true });
}
