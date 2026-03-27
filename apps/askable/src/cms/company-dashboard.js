// CMS config for Askable Internal Company Dashboard
// All visible content, navigation, workflow labels, and copy for this dashboard
// MUST be configured here so that non-engineering teams can adjust it without
// touching React components.
//
// Business context:
// - Product: Askable – voice-led agentic automation for sales, marketing and customer support.
// - Website: https://askable.gentic.in
// - Primary use of this dashboard: internal sales/marketing teams generating leads,
//   enriching them with the right contacts and triggering email workflows with Askable demos.

const companyDashboardConfig = {
  app: 'askable-internal-company-dashboard',
  navigation: [
    { label: 'Home', path: '/internal/company-dashboard', icon: 'home' },
    {
      label: 'Workflows',
      path: '/internal/company-dashboard/workflows',
      icon: 'workflow',
    },
  ],
  header: {
    title: 'Askable Internal Growth Dashboard',
    subtitle:
      'Generate targeted business leads, identify the right contacts, and trigger multi-step email workflows powered by Askable voice-led demos.',
    primaryCta: {
      label: 'Start Leads Generation',
      workflow: 'leads-generation',
    },
  },
  workflows: [
    {
      id: 'leads-generation',
      slug: 'leads-generation',
      title: 'Leads Generation',
      description:
        'Use natural language criteria to discover new businesses that are a good fit for Askable, enrich them with context, and save them into the leads database.',
      category: 'Leads',
      stepsSummary: [
        'Use AI search to identify matching businesses',
        'Parse and normalize results into structured leads',
        'Review and save selected businesses to the leads database',
      ],
      defaultCriteriaExamples: [
        'Identify 10 e-commerce businesses in automotive with revenues between 10 to 20 million USD',
        'List 15 fast-growing D2C brands in India with strong online presence and high customer support volume',
        'Find 20 multi-location retail or BFSI businesses that operate call centers in India',
      ],
    },
    {
      id: 'lead-enrichment',
      slug: 'lead-enrichment',
      title: 'Lead Enrichment',
      description:
        'Paste any details you have about a prospect or business and let Askable enrich it into structured lead and contact data, stored in the internal database and synced to HubSpot.',
      category: 'Enrichment',
      stepsSummary: [
        'Paste free-form details (email, website, notes, etc.)',
        'Use AI to enrich into business + contact records',
        'Save enrichment into internal DB and HubSpot CRM',
      ],
    },
    {
      id: 'lead-scoring',
      slug: 'lead-scoring',
      title: 'Lead Scoring',
      description:
        'Score and prioritize enriched leads based on fit, intent, and context so sales knows who to engage first.',
      category: 'Scoring',
      stepsSummary: [
        'Select leads from the internal database',
        'Use AI to assign scores and fit labels',
        'Review and pick the highest-priority leads for outreach',
      ],
    },
    {
      id: 'business-enrichment',
      slug: 'business-enrichment',
      title: 'Business Enrichment',
      description:
        'Deeply enrich target accounts with additional context like segments, markets, and signals that matter for outreach.',
      category: 'Enrichment',
      stepsSummary: [
        'Select businesses from the internal database',
        'Use AI to enrich account-level details',
        'Sync enriched data back into HubSpot and internal DB',
      ],
    },
    {
      id: 'email-lead',
      slug: 'email-lead',
      title: 'Email Leads',
      description:
        'For a selected list of contacts, generate highly personalized outreach emails that include an Askable demo and schedule follow-up automation via MailerLite.',
      category: 'Email',
      stepsSummary: [
        'Draft personalized outreach email per contact',
        'Attach Askable demo links generated via the demo system',
        'Trigger initial email and 3-day / 5-day MailerLite follow-up automation',
      ],
    },
    {
      id: 'add-leads-to-campaign',
      slug: 'add-leads-to-campaign',
      title: 'Add leads to campaign',
      description:
        'Enter whatever you know about a lead (name, email, phone, company, LinkedIn). We run lead enrichment, then you can add the enriched contact to Email, Telephony, or LinkedIn Lemlist campaigns.',
      category: 'Campaigns',
      stepsSummary: [
        'Paste lead details in one text field',
        'Run the same lead enrichment workflow used elsewhere',
        'Review enriched data and add to the right Lemlist campaign via Add to',
      ],
    },
  ],
  copy: {
    leadsGeneration: {
      criteriaLabel: 'Describe your ideal businesses',
      criteriaHelper:
        'Be specific about industry, geography, size (revenue or employees), and any signal that suggests high support or sales volume.',
      generatedLeadsTitle: 'Suggested Businesses',
      generatedLeadsSubtitle:
        'Review the AI-generated list, refine as needed, and choose which businesses to add to the internal leads database.',
    },
    peopleGeneration: {
      title: 'Key Contacts for Selected Businesses',
      subtitle:
        'Ask the model to identify decision-makers (e.g. Heads of Growth, Marketing, CX, Sales) at the selected businesses.',
    },
    emailWorkflow: {
      title: 'Email Selected Leads',
      subtitle:
        'Generate personalized email drafts introducing Askable and automatically trigger follow-ups with MailerLite.',
      businessContextSummary:
        'Askable is a voice-led agentic automation platform that deploys voice AI on web and phone. It converts visitors into leads, handles customer support, and runs sales workflows 24/7 in multiple Indian languages.',
      demoLinkDescription:
        'Emails should always include a personalized Askable demo link created using the internal demo creation endpoint.',
    },
    addLeadsToCampaign: {
      leadDetailsLabel: 'Lead details',
      leadDetailsHelper:
        'Include any of: full name, email, phone, company, LinkedIn URL. One block of text is fine.',
      enrichButton: 'Enrich lead',
      enrichingStatus: 'Enriching lead with AI…',
      enrichedSectionTitle: 'Enriched lead',
      addToLabel: 'Add to',
      addToEmail: 'Email campaign',
      addToTelephony: 'Telephony campaign',
      addToLinkedIn: 'LinkedIn campaign',
      addingStatus: 'Adding to campaign…',
      campaignConfiguredHint:
        'Campaign IDs are set via LEMLIST_CAMPAIGN_ID_EMAIL, LEMLIST_CAMPAIGN_ID_TELEPHONY, and LEMLIST_CAMPAIGN_ID_LINKEDIN on the server.',
    },
  },
};

export default companyDashboardConfig;

