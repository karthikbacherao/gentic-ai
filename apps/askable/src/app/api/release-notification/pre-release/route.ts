/**
 * Pre-release summary notification API
 *
 * POST /api/release-notification/pre-release
 *
 * Sends pre-release checklist summary to DEV EMAIL group(s).
 * Optional auth: set RELEASE_NOTIFICATION_API_KEY and send in x-api-key header (or Authorization: Bearer <key>).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { sendPreReleaseSummaryNotification } from '@/lib/workflow/internals';

const logger = createLogger('release-notification-pre-release');

function validateAuth(request: NextRequest): boolean {
  const key = process.env.RELEASE_NOTIFICATION_API_KEY;
  if (!key) return true;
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
    const { version, overallPass, results, coverageSummary, rlseDocLink, to } = body;

    if (!version || typeof overallPass !== 'boolean' || !Array.isArray(results)) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: version, overallPass (boolean), results (array of { task, pass, notes? })',
        },
        { status: 400 }
      );
    }

    const result = await sendPreReleaseSummaryNotification({
      version: String(version),
      overallPass: Boolean(overallPass),
      results: results.map((r: { task: string; pass: boolean; notes?: string }) => ({
        task: String(r.task),
        pass: Boolean(r.pass),
        notes: r.notes != null ? String(r.notes) : undefined,
      })),
      coverageSummary: coverageSummary != null ? String(coverageSummary) : undefined,
      rlseDocLink: rlseDocLink != null ? String(rlseDocLink) : undefined,
      to: Array.isArray(to) ? to.map(String) : undefined,
    });

    return NextResponse.json({
      sent: result.sent,
      to: result.to,
      reason: result.reason,
    });
  } catch (err) {
    logger.error('Pre-release summary notification failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
