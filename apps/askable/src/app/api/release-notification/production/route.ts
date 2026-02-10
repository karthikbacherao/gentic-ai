/**
 * Production release notification API
 *
 * POST /api/release-notification/production
 *
 * Sends release-deployed email to DEV EMAIL group(s).
 * Optional auth: set RELEASE_NOTIFICATION_API_KEY and send in x-api-key header (or Authorization: Bearer <key>).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { sendProductionReleaseNotification } from '@/lib/workflow/internals';

const logger = createLogger('release-notification-production');

function validateAuth(request: NextRequest): boolean {
  const key = process.env.RELEASE_NOTIFICATION_API_KEY;
  if (!key) return true; // no key configured = allow (for local curl / later CI)
  const provided =
    request.headers.get('x-api-key') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  return provided === key;
}

export async function POST(request: NextRequest) {
  try {
    if (!validateAuth(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      version,
      environment,
      summary,
      featuresAndFixes,
      links,
      rollbackReminder,
      to,
    } = body;

    if (
      !version ||
      !environment ||
      !summary ||
      !Array.isArray(featuresAndFixes)
    ) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: version, environment, summary, featuresAndFixes (array)',
        },
        { status: 400 }
      );
    }

    const env =
      String(environment).toLowerCase() === 'production'
        ? 'production'
        : 'staging';

    const result = await sendProductionReleaseNotification({
      version: String(version),
      environment: env,
      summary: String(summary),
      featuresAndFixes: featuresAndFixes.map(String),
      links: Array.isArray(links)
        ? links.map((l: { label: string; url: string }) => ({
            label: String(l.label),
            url: String(l.url),
          }))
        : undefined,
      rollbackReminder:
        rollbackReminder != null ? String(rollbackReminder) : undefined,
      to: Array.isArray(to) ? to.map(String) : undefined,
    });

    return NextResponse.json({
      sent: result.sent,
      to: result.to,
      reason: result.reason,
    });
  } catch (err) {
    logger.error('Production release notification failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
