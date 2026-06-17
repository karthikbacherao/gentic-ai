import type { AnalyticsData } from './demo-data/analyticsData';

/** Shared optional props for ai-agent shell pages wired from Gentic Dashboard. */
export type ShellPageProps = {
  title?: string;
  subtitle?: string;
  /** Route prefix without trailing slash, e.g. `/analytics` or `/ai-agent/analytics`. */
  basePath?: string;
};

export function shellPath(basePath: string, segment: string): string {
  const normalized = basePath.replace(/\/$/, '');
  const path = segment.startsWith('/') ? segment : `/${segment}`;
  return `${normalized}${path}`;
}

/** Merge partial live-data overrides without clobbering demo arrays with `undefined`. */
export function mergeAnalyticsData(
  base: AnalyticsData,
  override?: Partial<AnalyticsData>,
): AnalyticsData {
  if (!override) return base;
  const definedOverride = Object.fromEntries(
    Object.entries(override).filter(([, value]) => value !== undefined),
  ) as Partial<AnalyticsData>;
  return { ...base, ...definedOverride };
}
