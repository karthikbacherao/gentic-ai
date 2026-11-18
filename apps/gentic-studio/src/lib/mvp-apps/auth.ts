import { NextRequest } from 'next/server';
import { isDryRun } from '@/lib/db/config';

export function authorizeMvpAppService(request: NextRequest): boolean {
  const expected =
    process.env.STUDIO_SERVICE_TOKEN?.trim() || process.env.STUDIO_CRON_SECRET?.trim();

  if (expected) {
    const header = request.headers.get('authorization') || '';
    return header === `Bearer ${expected}`;
  }

  if (process.env.STUDIO_MVP_APP_DRY_RUN === '1') return true;
  if (process.env.NODE_ENV === 'development') return true;
  return false;
}

/** Dry-run unless explicitly forced live with GitHub available. */
export function isMvpAppDryRun(): boolean {
  if (process.env.STUDIO_MVP_APP_DRY_RUN === '1') return true;
  if (process.env.STUDIO_MVP_APP_DRY_RUN === '0') {
    return !process.env.GITHUB_TOKEN?.trim();
  }
  if (isDryRun()) return true;
  if (!process.env.GITHUB_TOKEN?.trim()) return true;
  return false;
}
