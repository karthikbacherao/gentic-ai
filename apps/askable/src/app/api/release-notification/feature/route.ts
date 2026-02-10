/**
 * Feature release notification API
 *
 * POST /api/release-notification/feature
 *
 * Sends feature-complete email to DEV EMAIL group(s).
 * Optional auth: set RELEASE_NOTIFICATION_API_KEY and send in x-api-key header (or Authorization: Bearer <key>).
 */

import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/utils/logger';
import { sendFeatureReleaseNotification } from '@/lib/workflow/internals';

const logger = createLogger('release-notification-feature');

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
      featureIdOrName,
      version,
      featureSummary,
      deliverables,
      codePaths,
      followUps,
      to,
    } = body;

    if (!featureIdOrName || !featureSummary || !Array.isArray(deliverables)) {
      return NextResponse.json(
        {
          error: 'Missing required fields: featureIdOrName, featureSummary, deliverables (array)',
        },
        { status: 400 }
      );
    }

    const result = await sendFeatureReleaseNotification({
      featureIdOrName: String(featureIdOrName),
      version: version != null ? String(version) : undefined,
      featureSummary: String(featureSummary),
      deliverables: deliverables.map(String),
      codePaths: Array.isArray(codePaths) ? codePaths.map(String) : undefined,
      followUps: Array.isArray(followUps) ? followUps.map(String) : undefined,
      to: Array.isArray(to) ? to.map(String) : undefined,
    });

    return NextResponse.json({
      sent: result.sent,
      to: result.to,
      reason: result.reason,
    });
  } catch (err) {
    logger.error('Feature release notification failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
