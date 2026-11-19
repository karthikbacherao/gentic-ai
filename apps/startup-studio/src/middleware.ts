import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';

const PROTECTED_PREFIXES = [
  '/founder-fit',
  '/ideation',
  '/validation',
  '/hypothesis',
  '/pretotyping',
  '/mvp',
  '/mvp-launch',
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  if (!hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/founder-fit/:path*',
    '/ideation/:path*',
    '/validation/:path*',
    '/hypothesis/:path*',
    '/pretotyping/:path*',
    '/mvp/:path*',
    '/mvp-launch',
    '/mvp-launch/:path*',
  ],
};
