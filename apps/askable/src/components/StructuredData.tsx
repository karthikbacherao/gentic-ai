'use client';

import React from 'react';
import { getAskableOrganizationSchema, getAskableSoftwareApplicationSchema } from '@/lib/utils/seo';

export default function StructuredData() {
  const organizationSchema = getAskableOrganizationSchema();
  const softwareSchema = getAskableSoftwareApplicationSchema();
  
  const structuredData = [
    {
      "@context": "https://schema.org",
      ...softwareSchema,
      "url": "https://askable.gentic.in",
      "screenshot": "https://askable.gentic.in/og-image.svg",
      "softwareVersion": "1.0",
      "datePublished": "2024-01-01",
      "dateModified": new Date().toISOString().split('T')[0],
      "applicationSubCategory": [
        "Customer Service",
        "Sales Automation",
        "Lead Generation",
        "Business Intelligence"
      ],
      "browserRequirements": "Requires JavaScript. Requires HTML5.",
      "memoryRequirements": "256 MB",
      "storageRequirements": "50 MB",
      "permissions": "Microphone access for voice features",
      "releaseNotes": "Initial release with voice AI capabilities",
      "softwareHelp": "https://askable.gentic.in/help",
      "supportingData": {
        "@type": "DataCatalog",
        "name": "Askable Knowledge Base",
        "description": "Comprehensive knowledge base for Askable AI features and capabilities"
      }
    },
    organizationSchema,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Askable",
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
