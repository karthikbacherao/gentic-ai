import { notFound } from 'next/navigation';

/** Allowed `[id]` values under `/wealth-management/[id]/*` (extend when adding demos). */
export const WEALTH_MANAGEMENT_ALLOWED_DEMO_IDS = new Set(['happyinvestor-in']);

export function requireWealthManagementDemoId(id: string): string {
  if (!WEALTH_MANAGEMENT_ALLOWED_DEMO_IDS.has(id)) {
    notFound();
  }
  return id;
}
