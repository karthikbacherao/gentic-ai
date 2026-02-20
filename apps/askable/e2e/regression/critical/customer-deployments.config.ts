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
}

export const CUSTOMER_DEPLOYMENTS: CustomerDeployment[] = [
  {
    url: 'http://localhost:3000',
    description: 'Askable is an AI-powered customer support and sales assistant platform. It helps businesses provide instant, intelligent responses to customer inquiries 24/7 using voice AI technology.',
    name: 'Askable Homepage',
  },
  {
    url: 'https://www.gentic.in',
    description: 'Gentic provides workforce automation and management software solutions for businesses, enhancing productivity and operational efficiency through smart scheduling, reporting, and analytics tools.',
    name: 'Gentic Homepage',
  },
  // Add more customer deployments here
  // Example:
  // {
  //   url: 'https://example-customer.com',
  //   description: 'E-commerce website selling electronics and gadgets. Focuses on customer support, product recommendations, and order tracking.',
  //   name: 'Example Electronics Store',
  // },
];
