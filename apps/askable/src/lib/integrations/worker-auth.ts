import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

function bearerMatches(candidate: string, expected: string): boolean {

  const a = Buffer.from(candidate, `utf8`);
  const b = Buffer.from(expected, `utf8`);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);

}

/**
 * Authorizes internal integration worker routes (scheduler / pull-sync).
 */
export function authorizeIntegrationWorker(
  request: NextRequest,
): NextResponse | null {

  const secret = process.env.INTEGRATION_WORKER_CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: `INTEGRATION_WORKER_CRON_SECRET is not configured` },
      { status: 503 },
    );
  }

  const authHeader =
    request.headers.get(`authorization`) ??
    request.headers.get(`Authorization`);
  const bearer = authHeader?.startsWith(`Bearer `)
    ? authHeader.slice(7).trim()
    : ``;
  if (!bearer || !bearerMatches(bearer, secret)) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  return null;

}
