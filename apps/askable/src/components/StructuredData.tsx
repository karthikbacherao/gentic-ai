import React from 'react';
import { getAskableOrganizationSchema, getAskableSoftwareApplicationSchema } from '@/lib/utils/seo';

/** Server Component — JSON-LD in initial HTML for crawlers and agents. */
export default function StructuredData() {
  const organizationSchema = getAskableOrganizationSchema();
  const softwareSchema = getAskableSoftwareApplicationSchema();

  const structuredData = [
    {
      "@context": "https://schema.org",
      ...softwareSchema,
      "screenshot": "https://askable.gentic.in/og-image.svg",
      "softwareVersion": "1.0",
      "datePublished": "2024-01-01",
      "dateModified": "2026-08-23",
      "browserRequirements": "Requires HTML5. Microphone optional for voice features.",
      "softwareHelp": "https://askable.gentic.in/developers",
    },
    organizationSchema,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Askable by Gentic AI",
      "url": "https://askable.gentic.in",
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://askable.gentic.in/search?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    }
  ];

  return (
    <>
      {structuredData.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
