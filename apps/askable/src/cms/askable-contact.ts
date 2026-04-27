export const askableContactPageContent = {
  consultationForm: {
    title: 'AI Consultation Request',
    subtitle:
      'Prefer forms over calls? Share your context and our team will send a tailored plan with ROI and rollout recommendations.',
    fields: {
      fullNameLabel: 'Full name',
      workEmailLabel: 'Work email',
      companyWebsiteLabel: 'Company website',
      industryLabel: 'Industry',
      challengeLabel: 'My biggest challenge',
    },
    industries: [
      { label: 'BFSI', value: 'bfsi' },
      { label: 'Real Estate', value: 'real-estate' },
      { label: 'E-commerce', value: 'ecommerce' },
      { label: 'Travel', value: 'travel' },
      { label: 'SaaS / Technology', value: 'saas-tech' },
      { label: 'Other', value: 'other' },
    ],
    challenges: [
      { label: 'High support volume and response delays', value: 'support-volume' },
      { label: 'Lead qualification and conversion leakage', value: 'lead-qualification' },
      { label: 'Missed calls and after-hours coverage', value: 'missed-calls' },
      { label: 'Multilingual customer experience', value: 'multilingual' },
      { label: 'Compliance and data privacy concerns', value: 'compliance' },
      { label: 'Need ROI clarity before rollout', value: 'roi-clarity' },
    ],
    submitLabel: 'Request Consultation',
    successMessage: 'Consultation request submitted. Our team will reach out shortly.',
  },
} as const;

