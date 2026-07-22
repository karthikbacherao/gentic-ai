/**
 * CMS content for the on-domain Book Demo / Founder Demo scheduling page.
 * Calendly URL can be overridden with NEXT_PUBLIC_CALENDLY_BOOKING_URL.
 */

export const askableBookDemoCms = {
  path: '/book-founder-demo',
  aliasPath: '/book-demo',
  title: 'Book a Founder Demo',
  metaDescription:
    'Schedule a focused Askable product walkthrough with our founder. Pick a time that works for you.',
  headline: 'Book a Founder Demo',
  subheadline:
    'Get a focused product walkthrough tailored to your support or sales workflow. Choose a time below — you will stay on askable.gentic.in.',
  founder: {
    initials: 'KB',
    name: 'Karthik Bacherao',
    role: 'Founder, Askable by Gentic AI',
  },
  /**
   * Inline Calendly event URL, e.g. https://calendly.com/your-org/founder-demo
   * Prefer NEXT_PUBLIC_CALENDLY_BOOKING_URL in deployment env.
   */
  calendlyBookingUrl: '',
  /** Used when Calendly is not configured yet, or as open-in-new-tab fallback. */
  fallbackBookingUrl: 'https://calendar.app.google/6B7qimdCDFTEFrPF8',
  fallbackCtaLabel: 'Open calendar in a new tab',
  embedMinHeightPx: 720,
  supportNote: 'Prefer email instead? Use Contact us on the homepage and we will follow up.',
} as const;

export function resolveCalendlyBookingUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_CALENDLY_BOOKING_URL?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return askableBookDemoCms.calendlyBookingUrl.trim();
}

export type AskableBookDemoCms = typeof askableBookDemoCms;
