/** Homepage section kinds shared with LaunchOS / Studio homepage-copy.json. */
export const homepageSectionKinds = [
  'hero',
  'problem',
  'solution',
  'features',
  'proof',
  'audience',
  'onboarding',
  'faq',
  'final_cta',
] as const;

export type HomepageSectionKind = (typeof homepageSectionKinds)[number];

export type HomepageSection = {
  id: string;
  kind: HomepageSectionKind | string;
  headline: string;
  body: string;
  ctaLabel?: string;
  ctaHrefHint?: string;
  bullets?: string[];
};

export type HomepageCopy = {
  releaseName?: string;
  productName?: string;
  sections: HomepageSection[];
};

export function isHomepageSectionKind(value: string): value is HomepageSectionKind {
  return (homepageSectionKinds as readonly string[]).includes(value);
}
