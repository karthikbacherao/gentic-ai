import type { Metadata } from 'next';
import generatePageMetaData from '@repo/lib/utils/seoMetaData';

/**
 * Askable SEO Configuration
 */
const ASKABLE_SEO_CONFIG = {
  settings: {
    websiteUrl: 'https://askable.gentic.in',
    websiteName: 'Askable by Gentic AI',
    seoContact: {
      contactNumber: '+91 80 47362840, +1 213 423 5583',
      contactEmail: 'karthik.bacherao@gentic.in',
    },
    enableSiteLinkSearch: false,
    siteLogo: '/favicon.svg',
    organization: {
      name: 'Askable by Gentic AI',
      logo: '/favicon.svg',
    },
    corporateContact: [
      {
        telephone: '+91 80 47362840',
        contactType: 'Customer Support',
        areaServed: 'IN',
      },
      {
        telephone: '+1 213 423 5583',
        contactType: 'Customer Support',
        areaServed: 'Global',
      },
      {
        telephone: '+91 80 47362840',
        contactType: 'Sales',
        areaServed: 'IN',
      },
      {
        telephone: '+1 213 423 5583',
        contactType: 'Sales',
        areaServed: 'Global',
      },
    ],
  },
  defaultImages: [
    'https://askable.gentic.in/og-image.svg',
  ],
  twitterCard: {
    cardType: 'summary_large_image' as const,
    site: '@GenticAI',
    image: 'https://askable.gentic.in/twitter-card.svg',
  },
};

/**
 * Create page metadata for Askable pages
 * 
 * @example
 * const pageInfo = {
 *   title: 'AI Voice Assistant for Your Website',
 *   description: 'Add an intelligent AI voice channel to your website...',
 *   pathName: '/',
 * };
 * 
 * const { metadata, jsonLd } = createAskablePageMetadata(pageInfo);
 */
const ASKABLE_TITLE_BRAND_SUFFIX = ' | Askable';

function formatAskablePageTitle(title: string): string {
  if (title.includes(ASKABLE_TITLE_BRAND_SUFFIX)) {
    return title;
  }
  return `${title}${ASKABLE_TITLE_BRAND_SUFFIX}`;
}

export function createAskablePageMetadata(
  pageInfo: {
    title: string;
    description: string;
    pathName: string;
  },
  options: {
    faq?: Array<{ question: string; answer: string }>;
    imageList?: string[];
    softwareApplication?: Record<string, any>;
    contactPoint?: Record<string, any>;
    articles?: Array<{
      title: string;
      description?: string;
      datePublished: string;
      dateUpdated?: string;
      author: string;
      tags?: string[];
      image?: string;
    }>;
    additionalSchemas?: Array<Record<string, any>>;
  } = {}
): { metadata: Metadata; jsonLd: Record<string, any> } {
  const title = formatAskablePageTitle(pageInfo.title);
  const pageInfoWithTitle = { ...pageInfo, title };

  const { metadata, jsonLd } = generatePageMetaData(pageInfoWithTitle, {
    settings: ASKABLE_SEO_CONFIG.settings,
    imageList: options.imageList || ASKABLE_SEO_CONFIG.defaultImages,
    twitterCard: ASKABLE_SEO_CONFIG.twitterCard,
    faq: options.faq || [],
    articles: options.articles || [],
    softwareApplication: options.softwareApplication,
    contactPoint: options.contactPoint,
    additionalSchemas: options.additionalSchemas || [],
  });

  metadata.title = title;
  if (metadata.openGraph) {
    metadata.openGraph.title = title;
  }
  if (metadata.twitter) {
    metadata.twitter.title = title;
  }
  delete metadata.titleTemplate;

  return { metadata, jsonLd };
}

/**
 * Default Askable organization schema
 */
export function getAskableOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Askable by Gentic AI",
    "url": "https://askable.gentic.in",
    "logo": "https://askable.gentic.in/favicon.svg",
    "contactPoint": [
      {
        "@type": "ContactPoint",
        "telephone": "+91 80 47362840",
        "contactType": "Customer Support",
        "email": "karthik.bacherao@gentic.in",
        "areaServed": "IN",
        "availableLanguage": ["en", "hi", "mr", "ta", "te", "bn", "kn", "ml"],
      },
      {
        "@type": "ContactPoint",
        "telephone": "+1 213 423 5583",
        "contactType": "Customer Support",
        "email": "karthik.bacherao@gentic.in",
        "areaServed": "Global",
        "availableLanguage": ["en"],
      },
      {
        "@type": "ContactPoint",
        "telephone": "+91 80 47362840",
        "contactType": "Sales",
        "email": "karthik.bacherao@gentic.in",
        "areaServed": "IN",
        "availableLanguage": ["en", "hi", "mr", "ta", "te", "bn", "kn", "ml"],
      },
      {
        "@type": "ContactPoint",
        "telephone": "+1 213 423 5583",
        "contactType": "Sales",
        "email": "karthik.bacherao@gentic.in",
        "areaServed": "Global",
        "availableLanguage": ["en"],
      },
    ],
    "sameAs": [
      "https://gentic.in",
    ],
  };
}

/**
 * Default Askable software application schema
 */
export function getAskableSoftwareApplicationSchema() {
  return {
    "@type": "SoftwareApplication",
    "name": "Askable by Gentic AI",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web Browser",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "INR",
      "description": "Free trial available",
    },
    "creator": {
      "@type": "Organization",
      "name": "Gentic AI",
      "url": "https://gentic.in",
    },
    "featureList": [
      "Voice AI Integration",
      "Multilingual Support",
      "Lead Generation",
      "Customer Service Automation",
      "FAQ Automation",
      "Document Processing",
      "Product Detailing",
      "Sales Assistance",
    ],
    /*
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.8",
      "ratingCount": "150",
      "bestRating": "5",
      "worstRating": "1",
    },
    */
  };
}

export function getAskableServiceSchema(params: {
  name: string;
  description: string;
  areaServed?: string;
  urlPath: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": params.name,
    "description": params.description,
    "provider": {
      "@type": "Organization",
      "name": "Askable by Gentic AI",
      "url": "https://askable.gentic.in",
    },
    "serviceType": "Voice AI Platform",
    "areaServed": params.areaServed || "IN",
    "url": `https://askable.gentic.in${params.urlPath}`,
  };
}
