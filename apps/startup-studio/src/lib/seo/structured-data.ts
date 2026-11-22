import { launchOsSeoAnswerContent } from '@/cms/launchos-seo';
import {
  absoluteUrl,
  LAUNCHOS_COMPANY,
  LAUNCHOS_CONTACT_EMAIL,
  LAUNCHOS_SITE_NAME,
  LAUNCHOS_SITE_URL,
} from './site';

export function getLaunchOsOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: LAUNCHOS_SITE_NAME,
    legalName: LAUNCHOS_COMPANY,
    url: LAUNCHOS_SITE_URL,
    email: LAUNCHOS_CONTACT_EMAIL,
    sameAs: ['https://www.gentic.in'],
    parentOrganization: {
      '@type': 'Organization',
      name: LAUNCHOS_COMPANY,
      url: 'https://www.gentic.in',
    },
  };
}

export function getLaunchOsSoftwareApplicationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: LAUNCHOS_SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: LAUNCHOS_SITE_URL,
    description:
      'Guided MVP workspace with AI agent-native dashboards for early-stage founders: stage-gated problem validation, Mom Test discovery, and pretotyping before coding.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: 'Priority access waitlist / early access cohort',
      url: absoluteUrl('/'),
    },
    provider: {
      '@type': 'Organization',
      name: LAUNCHOS_COMPANY,
    },
  };
}

export function getLaunchOsWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: LAUNCHOS_SITE_NAME,
    url: LAUNCHOS_SITE_URL,
    description:
      'From Day 0 to a guided MVP with AI agent-native dashboards. Stage-gated founder validation workspace by Gentic AI.',
    publisher: {
      '@type': 'Organization',
      name: LAUNCHOS_COMPANY,
    },
  };
}

export function getLaunchOsFaqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: launchOsSeoAnswerContent.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function getLaunchOsStructuredDataGraph() {
  return [
    getLaunchOsOrganizationSchema(),
    getLaunchOsSoftwareApplicationSchema(),
    getLaunchOsWebSiteSchema(),
    getLaunchOsFaqSchema(),
  ];
}
