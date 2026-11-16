import { NextRequest } from 'next/server';
import { isDryRun } from '@/lib/db/config';

export function authorizeExperimentLandingService(request: NextRequest): boolean {
  const expected =
    process.env.STUDIO_SERVICE_TOKEN?.trim() || process.env.STUDIO_CRON_SECRET?.trim();

  if (expected) {
    const header = request.headers.get('authorization') || '';
    return header === `Bearer ${expected}`;
  }

  if (process.env.STUDIO_EXPERIMENT_LANDING_DRY_RUN === '1') return true;
  if (process.env.NODE_ENV === 'development') return true;
  return false;
}

/**
 * Dry-run unless explicitly forced live.
 * Live requires STUDIO_EXPERIMENT_LANDING_DRY_RUN=0 (or STUDIO_DRY_RUN=false) + GITHUB_TOKEN.
 * Missing CURSOR_API_KEY still allows GitHub/Vercel; agent step falls back to dry-agent.
 */
export function isExperimentLandingDryRun(): boolean {
  if (process.env.STUDIO_EXPERIMENT_LANDING_DRY_RUN === '1') return true;
  if (process.env.STUDIO_EXPERIMENT_LANDING_DRY_RUN === '0') {
    return !process.env.GITHUB_TOKEN?.trim();
  }
  if (isDryRun()) return true;
  if (!process.env.GITHUB_TOKEN?.trim()) return true;
  return false;
}

export function shouldLaunchLiveCloudAgent(): boolean {
  if (isExperimentLandingDryRun()) return false;
  return Boolean(process.env.CURSOR_API_KEY?.trim());
}
