// CMS config for Customer Service Demo (HappyInvestor.in)
// All visible content, navigation labels, and demo data for the /customer-service-demo
// page must be configured here so that non-engineering teams can adjust copy and
// tab structure without touching React components.

module.exports = {
  app: 'customer-service-demo',
  customerName: 'HappyInvestor.in',
  navigation: {
    tabs: [
      { id: 'overview', label: 'Onboarding' },
      { id: 'portfolio', label: 'Portfolio' },
      { id: 'performance', label: 'Performance' },
      { id: 'risk', label: 'Risk' },
      { id: 'transactions', label: 'Transactions' },
      { id: 'tickets', label: 'Tickets' },
    ],
  },
  header: {
    title: 'Customer Service Agent Demo',
    subtitle:
      'See how an AI customer service agent can use customer context and dashboard navigation to support HappyInvestor.in clients.',
  },
  onboardingAgentOverview: {
    title: 'HNI onboarding agent',
    subtitle:
      'Complete onboarding for a High Net Worth (HNI) individual using a voice-led form that fills structured details in real time.',
    widgetTitle: 'Voice-led onboarding',
    widgetHelperText:
      'Click to start the onboarding agent and speak your answers; the form below updates automatically.',
    formHelperText:
      'Answer these onboarding questions so your team and tools have clean, actionable context from the very first conversation.',
    widgetLabel: 'Start HNI onboarding',
    submitLabel: 'Submit HNI onboarding form',
    questions: [
      'Welcome to HappyInvestor. What are the top 2-3 financial goals you want us to prioritize in your first year with us?',
      'Could you share your current annual income range and average monthly surplus available for investing?',
      'What does your existing portfolio look like today across equity, debt, real estate, alternatives, and cash?',
      'Do you have any ongoing liabilities or major commitments (home loan, business obligations, education funding) we should factor into your plan?',
      'How comfortable are you with market fluctuations, and what level of temporary portfolio decline would still feel acceptable to you?',
      'What is your expected investment horizon for your key goals (under 3 years, 3-5 years, 5-10 years, or 10+ years)?',
      'Are there near-term liquidity needs or planned expenses where capital must be easily accessible?',
      //'Are there any tax, legal, or compliance considerations we should account for from day one (for example NRI status, FATCA, or family trust structures)?',
      //'Who should be included in important investment decisions and reviews (spouse, family office, CA, legal advisor)?',
      //'How would you like us to engage with you going forward in terms of channel and review frequency (monthly calls, quarterly reviews, WhatsApp/email updates)?',
    ],
  },
  users: [
    {
      id: 'karthik',
      name: 'Karthik',
      segment: 'High Net Worth Individual',
      riskProfile: 'Moderate',
      portfolioSummary: {
        totalValue: 12500000,
        currency: 'INR',
        oneMonthChangePct: 2.4,
        oneYearChangePct: 11.2,
        allocationByAssetClass: [
          { label: 'Equity', value: 55 },
          { label: 'Debt', value: 25 },
          { label: 'Alternatives', value: 10 },
          { label: 'Cash', value: 10 },
        ],
      },
      performanceSeries: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        values: [100, 102, 101, 104, 106, 107.5],
        benchmarkValues: [100, 101, 100.5, 102, 103, 103.8],
      },
      riskMetrics: {
        volatilityPct: 11.5,
        maxDrawdownPct: -7.2,
        valueAtRiskPct: -4.1,
      },
      transactions: [
        {
          date: '2026-03-10',
          type: 'Buy',
          instrument: 'Nifty 50 Index Fund',
          amount: 250000,
          status: 'Completed',
        },
        {
          date: '2026-03-02',
          type: 'Dividend',
          instrument: 'Corporate Bond Fund',
          amount: 18000,
          status: 'Credited',
        },
        {
          date: '2026-02-20',
          type: 'Sell',
          instrument: 'Midcap Equity Fund',
          amount: 150000,
          status: 'Completed',
        },
      ],
      tickets: [
        {
          id: 'HV-1021',
          subject: 'Clarification on lock-in period for ELSS funds',
          status: 'Open',
          lastUpdated: '2026-03-11',
          priority: 'Medium',
        },
        {
          id: 'HV-1004',
          subject: 'Change in SIP date for retirement plan',
          status: 'Resolved',
          lastUpdated: '2026-02-18',
          priority: 'Low',
        },
      ],
    },
    {
      id: 'aneesh',
      name: 'Aneesh',
      segment: 'Mass Affluent',
      riskProfile: 'Aggressive',
      portfolioSummary: {
        totalValue: 6200000,
        currency: 'INR',
        oneMonthChangePct: 3.8,
        oneYearChangePct: 15.4,
        allocationByAssetClass: [
          { label: 'Equity', value: 70 },
          { label: 'Debt', value: 10 },
          { label: 'Alternatives', value: 15 },
          { label: 'Cash', value: 5 },
        ],
      },
      performanceSeries: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        values: [100, 104, 103, 108, 112, 115],
        benchmarkValues: [100, 101, 100.5, 102, 103, 103.8],
      },
      riskMetrics: {
        volatilityPct: 16.9,
        maxDrawdownPct: -11.4,
        valueAtRiskPct: -6.3,
      },
      transactions: [
        {
          date: '2026-03-09',
          type: 'Buy',
          instrument: 'Emerging Markets ETF',
          amount: 175000,
          status: 'Completed',
        },
        {
          date: '2026-02-28',
          type: 'Switch',
          instrument: 'From Large Cap Fund to Flexi Cap Fund',
          amount: 200000,
          status: 'Completed',
        },
        {
          date: '2026-02-05',
          type: 'Withdrawal',
          instrument: 'Liquid Fund',
          amount: 80000,
          status: 'Completed',
        },
      ],
      tickets: [
        {
          id: 'HV-1032',
          subject: 'Question on capital gains tax for recent equity sale',
          status: 'In Progress',
          lastUpdated: '2026-03-12',
          priority: 'High',
        },
        {
          id: 'HV-0998',
          subject: 'Request for consolidated portfolio statement',
          status: 'Resolved',
          lastUpdated: '2026-01-30',
          priority: 'Low',
        },
      ],
    },
  ],
  copy: {
    questionPanel: {
      title: 'Ask the Customer Service Agent',
      helperText:
        'Select a demo customer, type a question, and see how the agent could answer while navigating to the most relevant dashboard tab.',
      examples: [
        'What is Karthik’s current portfolio allocation?',
        'Show Aneesh’s recent transactions.',
        'How risky is my portfolio compared to the benchmark?',
        'What is the status of my last support ticket?',
      ],
    },
  },
};

