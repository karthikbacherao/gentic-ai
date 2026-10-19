import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from './constants';
import { sessionCookieOptions } from './service';

export async function sessionResponse<T>(data: T, token: string, status = 200): Promise<NextResponse<T>> {
  const response = NextResponse.json(data, { status });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  try {
    (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());
  } catch {
    // Route-handler tests may not have Next cookie context.
  }
  return response;
}

export async function clearedSessionResponse<T>(data: T, status = 200): Promise<NextResponse<T>> {
  const response = NextResponse.json(data, { status });
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  try {
    (await cookies()).set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  } catch {
    // Route-handler tests may not have Next cookie context.
  }
  return response;
}
