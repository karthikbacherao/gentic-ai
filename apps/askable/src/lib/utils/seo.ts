import type { Metadata } from 'next';
import generatePageMetaData from '@repo/lib/utils/seoMetaData';

/**
 * Askable SEO Configuration
 */
const ASKABLE_SEO_CONFIG = {
  settings: {
    websiteUrl: 'https://askable.gentic.in',
    websiteName: 'Askable',
    seoContact: {
      contactNumber: '+91 80 47362840',
      contactEmail: 'karthik.bacherao@gentic.in',
    },
    enableSiteLinkSearch: false,
    siteLogo: '/favicon.svg',
    organization: {
      name: 'Askable',
      logo: '/favicon.svg',
    },
    corporateContact: [
      {
        telephone: '+91 80 47362840',
        contactType: 'Customer Support',
        areaServed: 'IN',
      },
      {
        telephone: '+91 80 47362840',
        contactType: 'Sales',
        areaServed: 'IN',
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
  const { metadata, jsonLd } = generatePageMetaData(pageInfo, {
    settings: ASKABLE_SEO_CONFIG.settings,
    imageList: options.imageList || ASKABLE_SEO_CONFIG.defaultImages,
    twitterCard: ASKABLE_SEO_CONFIG.twitterCard,
    faq: options.faq || [],
    articles: options.articles || [],
    softwareApplication: options.softwareApplication,
    contactPoint: options.contactPoint,
    additionalSchemas: options.additionalSchemas || [],
  });

  return { metadata, jsonLd };
}

/**
 * Default Askable organization schema
 */
export function getAskableOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Askable",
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
        "telephone": "+91 80 47362840",
        "contactType": "Sales",
        "email": "karthik.bacherao@gentic.in",
        "areaServed": "IN",
        "availableLanguage": ["en", "hi", "mr", "ta", "te", "bn", "kn", "ml"],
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
    "name": "Askable",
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
