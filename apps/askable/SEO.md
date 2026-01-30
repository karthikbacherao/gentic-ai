# Askable SEO Implementation

This document describes the SEO implementation for the Askable website.

## Overview

The SEO implementation includes:
- Comprehensive metadata for all pages
- Structured data (JSON-LD) for better search engine understanding
- Sitemap generation
- Open Graph and Twitter Card support
- FAQ schema for rich snippets

## Contact Information

- **Email**: karthik.bacherao@gentic.in
- **Phone**: +91 80 47362840
- **Website**: https://askable.gentic.in

## Files Structure

### Core SEO Files

1. **`/apps/askable/src/lib/utils/seo.ts`**
   - Main SEO utility functions
   - `createAskablePageMetadata()` - Creates metadata for pages
   - `getAskableOrganizationSchema()` - Organization structured data
   - `getAskableSoftwareApplicationSchema()` - Software application schema

2. **`/apps/askable/src/app/page-metadata.ts`**
   - Pre-defined metadata for key pages
   - Homepage, BFSI, E-commerce, Travel, Real Estate pages

3. **`/apps/askable/src/app/sitemap.ts`**
   - Dynamic sitemap generation
   - Includes all public pages with priorities and change frequencies

4. **`/apps/askable/src/components/StructuredData.tsx`**
   - Renders JSON-LD structured data
   - Includes Organization and SoftwareApplication schemas

### Page Layouts

Industry pages have dedicated layout files that export metadata:
- `/apps/askable/src/app/industries/bfsi/layout.tsx`
- `/apps/askable/src/app/industries/ecommerce/layout.tsx`
- `/apps/askable/src/app/industries/travel/layout.tsx`
- `/apps/askable/src/app/industries/realestate/layout.tsx`

## Usage

### Adding Metadata to a New Page

```typescript
import type { Metadata } from 'next';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'Your Page Title',
  description: 'Your page description that is descriptive and meaningful to customers.',
  pathName: '/your-page-path',
}, {
  faq: [
    {
      question: 'Common question?',
      answer: 'Helpful answer that provides value.',
    },
  ],
  imageList: ['/your-page-image.svg'],
}).metadata;
```

### Adding FAQ Schema

FAQ schema helps with rich snippets in search results:

```typescript
const { metadata, jsonLd } = createAskablePageMetadata({
  title: 'Page Title',
  description: 'Page description',
  pathName: '/page-path',
}, {
  faq: [
    {
      question: 'What is Askable?',
      answer: 'Askable is an intelligent AI voice agent platform...',
    },
  ],
});
```

## Sitemap

The sitemap is automatically generated at `/sitemap.xml` and includes:

- **Homepage** (priority: 1.0, frequency: weekly)
- **Industry Pages** (priority: 0.9, frequency: monthly)
  - BFSI
  - E-commerce
  - Travel
  - Real Estate
- **Customer Demo Pages** (priority: 0.7, frequency: monthly)
  - All customer demo pages

## Structured Data

The website includes the following structured data schemas:

1. **Organization Schema**
   - Company name, logo, contact information
   - Multiple contact points (Support, Sales)

2. **SoftwareApplication Schema**
   - Application details, features, ratings
   - Pricing information

3. **WebSite Schema**
   - Site search functionality

4. **FAQPage Schema** (on pages with FAQs)
   - Question and answer pairs for rich snippets

5. **BreadcrumbList Schema**
   - Automatic breadcrumb generation from URL paths

## Best Practices

1. **Page Titles**: Should be descriptive and include relevant keywords
2. **Descriptions**: Should be 150-160 characters, compelling, and include a call-to-action
3. **Keywords**: Focus on customer intent and business value
4. **FAQs**: Include common questions that customers and businesses would search for
5. **Images**: Use high-quality images with proper alt text for Open Graph

## Testing

To verify SEO implementation:

1. **Google Rich Results Test**: https://search.google.com/test/rich-results
2. **Schema.org Validator**: https://validator.schema.org/
3. **Facebook Sharing Debugger**: https://developers.facebook.com/tools/debug/
4. **Twitter Card Validator**: https://cards-dev.twitter.com/validator

## Maintenance

- Update sitemap when adding new pages
- Review and update metadata quarterly
- Monitor search console for issues
- Keep FAQ content relevant and up-to-date
