import type { HomepageV3SpacingVariant } from './types';

/** Vertical section padding (theme spacing units) */
export function sectionVerticalPadding(variant: HomepageV3SpacingVariant): { xs: number; md: number } {
  switch (variant) {
    case 'compact':
      return { xs: 4, md: 6 };
    case 'dense':
      return { xs: 3, md: 4 };
    default:
      return { xs: 5, md: 8 };
  }
}

export function stackGap(variant: HomepageV3SpacingVariant): number {
  switch (variant) {
    case 'compact':
      return 2;
    case 'dense':
      return 1.5;
    default:
      return 3;
  }
}
