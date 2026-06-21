/** Production Askable site — use with `npm run test:e2e:prod`. */
export const PRODUCTION_E2E_BASE_URL = 'https://askable.gentic.in';

export function isProductionE2eTarget(): boolean {
  return (
    process.env.PLAYWRIGHT_E2E_TARGET === 'production' ||
    process.env.PLAYWRIGHT_TEST_BASE_URL?.includes('askable.gentic.in') === true
  );
}

/** Demo landing path; combine with Playwright `baseURL` (local or prod). */
export const DEMO_LANDING_PATH = '/demo-landing';

export const DEMO_CTA_FORM_ID = 'demo-cta-form';
