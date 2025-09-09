/*
 * Usage Example
 * const pageInfo = {
 *   title: 'Artificial Intelligence, Machine Learning, AI Agents and Workflows',
 *   description: 'Integrate AI into your business workflows with Gentic. Build AI/ML Agentic Workflows powered by our foundational agents, build knowledgeable agents to automate your business and process workflows.',
 *   pathName: '/',
 * };
 * 
 * const options = {
 *   settings: {
 *     websiteUrl: 'https://gentic.in',
 *     websiteName: 'Gentic',
 *   },
 *   seoContact: {
 *     contactNumber: '+1-800-555-1234',
 *     contactEmail: 'support@gentic.in',
 *   },
 *   articles: [
 *     { title: 'How AI is Changing Workflows', datePublished: '2025-01-01', author: 'John Doe' },
 *   ],
 *   faq: [
 *     { question: 'What is Gentic?', answer: 'Gentic is a platform for building AI-powered workflows.' },
 *   ],
 *   imageList: [
 *     '/homepage.png',
 *     '/feature-image.png',
 *   ],
 *   twitterCard: {
 *     cardType: 'summary_large_image',
 *     site: '@GenticOfficial',
 *     image: '/twitter-image.png',
 *   },
 *   corporateContact: [
 *     {
 *       telephone: '+1-800-555-1234',
 *       contactType: 'Customer Support',
 *       areaServed: 'US',
 *     },
 *   ],
 *   organization: {
 *     name: 'Gentic',
 *     logo: '/logo.png',
 *   },
 *   siteLogo: '/site-logo.png',
 * };
 * 
 * const { metadata, jsonLd } = createPageMetaData(pageInfo, options);
 */
export default function generatePageMetaData(pageInfo, options = {}) {
  const { title, description, pathName } = pageInfo;
  const {
    settings, 
		softwareApplication = {},
    imageList = ['/homepage.png'],
    twitterCard = null,
    articles = [],
    faq = [],
    additionalSchemas = [],
  } = options;

	const {
		seoContact,
    enableSiteLinkSearch = false,
    siteLogo = '/gentic-logo.png',
    organization = {
			name: 'Gentic',
			logo: '/gentic-logo.png',
		},
    corporateContact = null,
	} = settings;

  if (!settings || !settings.websiteUrl || !settings.websiteName) {
    throw new Error('Settings with websiteUrl and websiteName are required.');
  }

  // Generate breadcrumbs automatically from pathName
  const generateBreadcrumbs = (pathName) => {
    const segments = pathName.split('/').filter(Boolean);
    return segments.map((segment, index) => {
      const name = segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const item = `${settings.websiteUrl}/${segments.slice(0, index + 1).join('/')}`;
      return {
        "@type": "ListItem",
        position: index + 2,
        name,
        item,
      };
    });
  };

  const metadata = {
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: `${settings.websiteUrl}${pathName}`,
      title: `${settings.websiteName}: ${title}`,
      description,
      siteName: settings.websiteName,
      images: imageList.map((image) => ({
        url: image,
        width: 800,
        height: 600,
        alt: `${settings.websiteName} - Open Graph Image`,
      })),
    },
    title: `${settings.websiteName}: ${title}`,
    //title,
    description,
    titleTemplate: `${settings.websiteName}: %s`,
		alternates: {
    	canonical: `${settings.websiteUrl}${pathName}`,
		}
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": pathName === "/" ? "WebPage" : "WebPage", // just use Webpage for now. Add WebSite type later if required
    url: `${settings.websiteUrl}${pathName}`,
    name: title,
    description,
    softwareApplication: options.softwareApplication ? {
			 "@type": "SoftwareApplication",
			 ...options.softwareApplication,
			 operatingSystem: 'All',
    	 url: `${settings.websiteUrl}${pathName}`,
		} : undefined,
    contactPoint: options.contactPoint ? {
			"@type": "ContactPoint",
			...options.contactPoint,
		} : undefined,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${settings.websiteUrl}`,
        },
        ...generateBreadcrumbs(pathName),
      ],
    },
    article: articles.map((article, index) => ({
      "@type": "Article",
      headline: article.title,
			description: article.description,
      datePublished: article.datePublished,
			dateModified: article.dateUpdated,
			url: `${settings.websiteUrl}${pathName}`,
			keywords: article.tags,
			image: {
				"@type": "ImageObject",
				"url": `${settings.websiteUrl}${article.image}`,
				"width": "800",
				"height": "400",
			},
      author: {
        "@type": "Person",
        name: article.author,
				url: `${settings.websiteUrl}`,
      },
			"publisher": {
    		"@type": "Organization",
    		"name": organization.name,
    		"logo": {
    		  "@type": "ImageObject",
    		  "url": `${settings.websiteUrl}${organization.logo}`,
    		  "width": "120",
    		  "height": "40"
    		},
			},
      position: index + 1,
    })),
    faq: faq.length > 0 ? {
      "@type": "FAQPage",
      mainEntity: faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    } : undefined,
    siteSearch: enableSiteLinkSearch ? {
      "@type": "WebSite",
      url: settings.websiteUrl,
      potentialAction: {
        "@type": "SearchAction",
        target: `${settings.websiteUrl}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    } : undefined,
    corporateContact: corporateContact ? {
      "@type": "Organization",
      contactPoint: corporateContact.map((contact) => ({
        "@type": "ContactPoint",
        ...contact,
      })),
    } : undefined,
    organization: organization ? {
      "@type": "Organization",
      name: organization.name,
      logo: `${settings.websiteUrl}${organization.logo}`,
      url: settings.websiteUrl,
    } : undefined,
    siteLogo: siteLogo ? {
      "@type": "ImageObject",
      url: `${settings.websiteUrl}${siteLogo}`,
    } : undefined,
    ...additionalSchemas.reduce((acc, schema) => ({ ...acc, ...schema }), {}),
  };

  if (twitterCard) {
    metadata.twitter = {
      card: twitterCard.cardType || 'summary_large_image',
      title,
      description,
      image: twitterCard.image || imageList[0],
      site: twitterCard.site || `@${settings.websiteName}`,
    };
  }

  return { metadata, jsonLd };
}
