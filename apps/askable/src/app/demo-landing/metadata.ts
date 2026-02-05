import type { Metadata } from 'next';
import { createAskablePageMetadata } from '@/lib/utils/seo';

const demoLandingSeo = createAskablePageMetadata(
  {
    title: 'Request a Demo | AI Voice Agents for Your Business',
    description:
      'See Askable in action. Deploy AI voice agents on your website in minutes. 24/7 customer engagement, multilingual support, and lead conversion for BFSI, E-commerce, Travel, and Real Estate. Request a personalized demo.',
    pathName: '/demo-landing',
  },
  {
    faq: [
      {
        question: 'What is Askable?',
        answer:
          'Askable is an AI voice agent platform that lets businesses deploy intelligent voice AI on their website and phone channels. It understands your content, speaks multiple languages, and helps convert visitors into customers 24/7.',
      },
      {
        question: 'How can my business benefit from Askable?',
        answer:
          'Businesses use Askable to engage visitors 24/7, answer questions in real time from your docs and products, qualify leads, support multiple languages, and reduce reliance on scripted bots—all with minimal setup.',
      },
      {
        question: 'Which industries does Askable serve?',
        answer:
          'Askable serves BFSI (Banking, Financial Services & Insurance), E-commerce, Travel & Tourism, and Real Estate with industry-specific use cases such as compliance-aware support, product Q&A, booking assistance, and lead qualification.',
      },
      {
        question: 'How are Askable agents different from chatbots?',
        answer:
          'Askable agents are trained on your content and understand context and intent, so they handle natural conversation, follow-ups, and edge cases. Traditional bots rely on fixed scripts and flows and break when users go off-script.',
      },
      {
        question: 'How do I request a demo?',
        answer:
          'Use the "Request a Demo" form on the demo landing page. Enter your name, email, and optional company details. Our team will reach out within one business day to schedule a personalized demo.',
      },
    ],
  }
);

/** Demo landing page metadata — SEO-rich for "Request a Demo" and Askable value prop. */
export const demoLandingMetadata: Metadata = demoLandingSeo.metadata;

/** JSON-LD for demo landing page (FAQ, breadcrumb, etc.) — use in StructuredData component. */
export const demoLandingJsonLd = demoLandingSeo.jsonLd;
