'use client';

import React from 'react';

export default function StructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Askable",
    "description": "Add an intelligent AI voice channel to your website that understands your business, speaks multiple languages, and converts visitors into customers 24/7.",
    "url": "https://askable.gentic.in",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web Browser",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD",
      "description": "Free trial available"
    },
    "creator": {
      "@type": "Organization",
      "name": "Gentic AI",
      "url": "https://gentic.in"
    },
    "featureList": [
      "Voice AI Integration",
      "Multilingual Support",
      "Lead Generation",
      "Customer Service Automation",
      "FAQ Automation",
      "Document Processing",
      "Product Detailing",
      "Sales Assistance"
    ],
    "screenshot": "https://askable.gentic.in/screenshot.jpg",
    "softwareVersion": "1.0",
    "datePublished": "2024-01-01",
    "dateModified": new Date().toISOString().split('T')[0],
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.8",
      "ratingCount": "150",
      "bestRating": "5",
      "worstRating": "1"
    },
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
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
