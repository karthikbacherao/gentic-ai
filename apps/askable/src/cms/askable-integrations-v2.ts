export const askableIntegrationsV2Content = {
  title: 'Integrations by Industry',
  subtitle:
    'Connect Askable with the systems your teams already use. Select an industry and explore currently supported CRM and calendar integrations.',
  industries: [
    { id: 'ecommerce', label: 'E-commerce' },
    { id: 'saas-tech', label: 'SaaS & Tech' },
    { id: 'real-estate', label: 'Real Estate' },
    { id: 'bfsi', label: 'BFSI' },
  ],
  categories: [
    {
      id: 'crm',
      title: 'CRM Integrations',
      description: 'Sync leads, call summaries, and disposition data directly into your CRM workflows.',
      integrations: [
        { name: 'HubSpot', logoUrl: 'https://logo.clearbit.com/hubspot.com' },
        { name: 'Salesforce', logoUrl: 'https://logo.clearbit.com/salesforce.com' },
        { name: 'LeadSquared', logoUrl: 'https://logo.clearbit.com/leadsquared.com' },
        { name: 'Pipedrive', logoUrl: 'https://logo.clearbit.com/pipedrive.com' },
      ],
    },
    {
      id: 'calendar',
      title: 'Calendar Integrations',
      description: 'Automate scheduling, confirmations, and reminder flows using your shared calendars.',
      integrations: [
        { name: 'Google Calendar', logoUrl: 'https://logo.clearbit.com/google.com' },
        { name: 'Microsoft Outlook Calendar', logoUrl: 'https://logo.clearbit.com/microsoft.com' },
        { name: 'Calendly', logoUrl: 'https://logo.clearbit.com/calendly.com' },
        { name: 'Cal.com', logoUrl: 'https://logo.clearbit.com/cal.com' },
      ],
    },
  ],
} as const;

