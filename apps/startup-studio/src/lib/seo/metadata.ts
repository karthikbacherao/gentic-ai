import type { Metadata } from 'next';
import { launchOsSeoMeta } from '@/cms/launchos-seo';
import {
  absoluteUrl,
  LAUNCHOS_SITE_NAME,
  LAUNCHOS_SITE_URL,
  LAUNCHOS_TWITTER,
} from './site';

export function createLaunchOsMetadata(
  overrides: Partial<{
    title: string;
    description: string;
    pathName: string;
  }> = {},
): Metadata {
  const title = overrides.title ?? launchOsSeoMeta.title;
  const description = overrides.description ?? launchOsSeoMeta.description;
  const pathName = overrides.pathName ?? launchOsSeoMeta.pathName;
  const canonical = absoluteUrl(pathName);

  return {
    metadataBase: new URL(LAUNCHOS_SITE_URL),
    title: {
      default: title,
      template: `%s | ${LAUNCHOS_SITE_NAME}`,
    },
    description,
    keywords: [...launchOsSeoMeta.keywords],
    applicationName: LAUNCHOS_SITE_NAME,
    authors: [{ name: 'Gentic AI' }],
    creator: 'Gentic AI',
    publisher: 'Gentic AI',
    alternates: {
      canonical,
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: canonical,
      siteName: LAUNCHOS_SITE_NAME,
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      site: LAUNCHOS_TWITTER,
      creator: LAUNCHOS_TWITTER,
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    category: 'technology',
  };
}
