import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './constants';
import { getUserForToken, type AuthUser } from './service';

export async function getSessionUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserForToken(token);
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
