/**
 * Customer Deployment Configuration
 * 
 * This file contains a list of customer deployments to test.
 * Each deployment includes:
 * - url: The customer website URL where the Askable widget is deployed
 * - description: Description of the website/business for generating relevant questions
 * - siteId: Optional site ID if different from default
 */

export interface CustomerDeployment {
  url: string;
  description: string;
  siteId?: string;
  name?: string; // Customer/website name for logging
  /** If true, do not fail the test when connection fails due to recording unsupported (e.g. NotSupportedError in iframe/cross-origin). */
  skipIfRecordingUnsupported?: boolean;
}

/* {
    url: 'https://thementorsweb.com',
    description: `Discover the World Through Language. Join over 40,000 students who have transformed their lives by learning new languages with India's premier language education platform.`,
    name: 'The Mentors Web',
  }, */
export const CUSTOMER_DEPLOYMENTS: CustomerDeployment[] = [ 
	{
    url: 'https://askable.gentic.in',
    description: 'Askable is an AI-powered customer support and sales assistant platform. It helps businesses provide instant, intelligent responses to customer inquiries 24/7 using voice AI technology.',
    name: 'Askable Homepage',
  },
/*
	{
    url: 'https://www.gentic.in',
    description: 'Gentic provides workforce automation and management software solutions for businesses, enhancing productivity and operational efficiency through smart scheduling, reporting, and analytics tools.',
    name: 'Gentic Homepage',
    skipIfRecordingUnsupported: true, // Widget can hit NotSupportedError when starting recording (e.g. context/iframe)
  },
 {
    url: 'https://vvgc.org',
    description: 'vvgc.org serves as the digital home for the Vaidica Vidhya Ganapathi Center, a spiritual hub with locations in San Martin and San Jose, California, dedicated to preserving Vedic traditions and Sanatana Dharma. The site provides devotees with essential information regarding daily temple timings, pooja services, and community initiatives like their Goshala and the Maha Prasadam (Anna Dhanam) program.',
    name: 'Vaidica Vidhya Ganapathi Center',
  },
	{
    url: 'https://www.gentic.in',
    description: 'Gentic provides workforce automation and management software solutions for businesses, enhancing productivity and operational efficiency through smart scheduling, reporting, and analytics tools.',
    name: 'Gentic Homepage',
    skipIfRecordingUnsupported: true, // Widget can hit NotSupportedError when starting recording (e.g. context/iframe)
  },
*/
  // Add more customer deployments here
  // Example:
  // {
  //   url: 'https://example-customer.com',
  //   description: 'E-commerce website selling electronics and gadgets. Focuses on customer support, product recommendations, and order tracking.',
  //   name: 'Example Electronics Store',
  // },
];
