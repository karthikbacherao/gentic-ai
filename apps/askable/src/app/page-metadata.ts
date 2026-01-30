import type { Metadata } from 'next';
import { createAskablePageMetadata } from '@/lib/utils/seo';

/**
 * Homepage metadata
 */
export const homepageMetadata: Metadata = createAskablePageMetadata({
  title: 'Convert Your Website Into a Talking AI Agent',
  description: 'Add an intelligent AI voice channel to your website that understands your business, speaks multiple languages, and converts visitors into customers 24/7. Perfect for BFSI, E-commerce, Travel, and Real Estate industries.',
  pathName: '/',
}, {
  faq: [
    {
      question: 'What is Askable?',
      answer: 'Askable is an intelligent AI voice agent platform that converts your website into a talking AI channel. It understands your business, speaks multiple languages, and helps convert visitors into customers 24/7.',
    },
    {
      question: 'How does Askable work?',
      answer: 'Askable integrates seamlessly into your website, providing a voice AI assistant that can answer customer questions, provide product information, capture leads, and assist with sales - all in natural conversation.',
    },
    {
      question: 'What industries does Askable support?',
      answer: 'Askable is designed for BFSI (Banking, Financial Services & Insurance), E-commerce, Travel & Tourism, and Real Estate industries, with specialized solutions for each vertical.',
    },
    {
      question: 'Does Askable support multiple languages?',
      answer: 'Yes, Askable supports multiple languages including English, Hindi, Marathi, Tamil, Telugu, Bengali, Kannada, Malayalam, and more, making it perfect for businesses serving diverse customer bases.',
    },
    {
      question: 'How do I get started with Askable?',
      answer: 'Getting started is easy! Simply sign up for our waitlist, and our team will help you set up your AI voice agent. The setup process is quick and requires no complex integrations.',
    },
  ],
}).metadata;

/**
 * BFSI Industry metadata
 */
export const bfsiMetadata: Metadata = createAskablePageMetadata({
  title: 'AI Voice Assistant for Banking, Financial Services & Insurance',
  description: 'Transform customer service in BFSI with Askable\'s AI voice assistant. Automate compliance queries, provide secure financial guidance, reduce operational costs, and enhance customer experience 24/7.',
  pathName: '/industries/bfsi',
}, {
  faq: [
    {
      question: 'How can Askable help BFSI companies?',
      answer: 'Askable helps BFSI companies automate customer service, handle compliance queries, provide secure financial guidance, and reduce operational costs while maintaining regulatory compliance.',
    },
    {
      question: 'Is Askable secure for financial services?',
      answer: 'Yes, Askable is designed with security and compliance in mind, making it suitable for handling sensitive financial information and queries while maintaining data privacy.',
    },
    {
      question: 'Can Askable handle compliance-related questions?',
      answer: 'Yes, Askable can be configured to provide compliance-aware responses, helping BFSI companies ensure accurate information delivery while reducing support costs.',
    },
  ],
}).metadata;

/**
 * E-commerce Industry metadata
 */
export const ecommerceMetadata: Metadata = createAskablePageMetadata({
  title: 'AI Voice Assistant for E-commerce & Online Retail',
  description: 'Boost sales with Askable\'s AI voice assistant for e-commerce. Get intelligent product recommendations, order tracking support, cart abandonment recovery, and 24/7 customer assistance.',
  pathName: '/industries/ecommerce',
}, {
  faq: [
    {
      question: 'How can Askable help e-commerce businesses?',
      answer: 'Askable helps e-commerce businesses boost sales through intelligent product recommendations, order tracking support, cart abandonment recovery, and round-the-clock customer assistance.',
    },
    {
      question: 'Can Askable help with product recommendations?',
      answer: 'Yes, Askable understands your product catalog and can provide intelligent product recommendations based on customer needs and preferences, helping increase conversion rates.',
    },
    {
      question: 'Does Askable integrate with e-commerce platforms?',
      answer: 'Askable can integrate with your existing e-commerce platform to provide real-time order tracking, product information, and customer support capabilities.',
    },
  ],
}).metadata;

/**
 * Travel Industry metadata
 */
export const travelMetadata: Metadata = createAskablePageMetadata({
  title: 'AI Voice Assistant for Travel & Tourism',
  description: 'Provide instant travel assistance with Askable\'s AI voice agent. Get booking support, real-time updates, destination information, and multilingual customer service for your travel business.',
  pathName: '/industries/travel',
}, {
  faq: [
    {
      question: 'How can Askable help travel businesses?',
      answer: 'Askable helps travel businesses provide instant booking assistance, real-time travel updates, destination information, and multilingual customer support 24/7.',
    },
    {
      question: 'Can Askable handle booking inquiries?',
      answer: 'Yes, Askable can assist with booking inquiries, provide information about destinations, travel packages, and help customers with their travel planning needs.',
    },
    {
      question: 'Does Askable support multiple languages for international travel?',
      answer: 'Yes, Askable supports multiple languages, making it perfect for travel businesses serving international customers who speak different languages.',
    },
  ],
}).metadata;

/**
 * Real Estate Industry metadata
 */
export const realEstateMetadata: Metadata = createAskablePageMetadata({
  title: 'AI Voice Assistant for Real Estate',
  description: 'Qualify leads and automate property inquiries with Askable\'s AI voice assistant. Provide property information, schedule viewings, offer market insights, and convert more leads into customers.',
  pathName: '/industries/realestate',
}, {
  faq: [
    {
      question: 'How can Askable help real estate businesses?',
      answer: 'Askable helps real estate businesses qualify leads, provide property information, schedule viewings, offer market insights, and convert more website visitors into qualified leads.',
    },
    {
      question: 'Can Askable schedule property viewings?',
      answer: 'Yes, Askable can help schedule property viewings, collect lead information, and provide property details to potential buyers and renters.',
    },
    {
      question: 'Does Askable provide market insights?',
      answer: 'Yes, Askable can be configured with market data and insights to help answer customer questions about property values, market trends, and neighborhood information.',
    },
  ],
}).metadata;
