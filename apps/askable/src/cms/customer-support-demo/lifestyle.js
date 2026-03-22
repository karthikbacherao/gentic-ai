module.exports = {
  app: 'customer-support-demo',
  brand: {
    name: 'Lifestyle',
    logoText: 'LS',
  },
  header: {
    subtitle: 'Retail Voice AI Demo for Lifestyle India',
  },
  theme: {
    pageBg: '#f6f7f9',
    accentColor: '#ff9800',
  },
  agents: {
    sizing: 'lifestyle-sizing-agent',
    customerSupport: 'lifestyle-customer-support',
    rewardsOutreach: 'lifestyle-rewards-outreach',
  },
  navigation: {
    tabs: [
      { id: 'size-fit', label: 'Size & Fit Guidance' },
      { id: 'wismo-refunds', label: 'WISMO & Support Dashboard' },
      { id: 'rewards-outreach', label: 'Rewards Outreach' },
    ],
  },
  scenarios: {
    'size-fit': {
      title: 'Pre-Purchase Size & Fit Assistant',
      problem:
        'Sizing uncertainty across Ginger, Code, and Melange products causes bracketing behavior where shoppers buy two sizes and return one.',
      value:
        'Askable ingests SKU-level sizing charts and product attributes to give nuanced fit guidance in natural conversation, helping reduce size-related returns by 10-15%.',
      data: {
        product: {
          imageUrl:
            'https://media.landmarkshops.in/cdn-cgi/image/h=1200,w=1200,q=85,fit=cover/lifestyle/1000016109764-Brown-Brown-1000016109764_03-2100.jpg',
          imageAlt: 'Ginger Satin Midi Dress in brown',
          name: 'Ginger Satin Midi Dress - Teal',
          price: 'INR 2,999',
          rating: '4.4 (1,126 ratings)',
          bullets: ['Regular fit shoulders', 'Satin blend', 'Machine wash'],
          sizes: ['S', 'M', 'L', 'XL'],
        },
        recommendation: 'Try M for standard fit. If layering a jacket, consider L.',
      },
    },
    'wismo-refunds': {
      title: 'WISMO & Refund Support Dashboard',
      problem:
        'Customers calling about delayed deliveries and refunds are often frustrated by generic wait-time responses from overloaded support teams.',
      value:
        'Askable detects frustration in real-time, validates order and refund status from backend systems, and responds empathetically while automating routine ticket resolution. Expected deflection: 60-70% of repetitive support tickets.',
      data: {
        profile: {
          name: 'Priya Menon',
          email: 'priya.menon@email.com',
          tier: 'Landmark Rewards Gold',
          wallet: 'INR 420 credits',
        },
        currentOrder: [
          { label: 'Order ID', value: 'LS-449102' },
          { label: 'Item', value: 'Code Tailored Blazer' },
          { label: 'Placed', value: '14 Mar 2026' },
          { label: 'Delivery ETA', value: 'Delayed, new ETA 26 Mar' },
          { label: 'Refund Status', value: 'Eligible if not delivered by 26 Mar' },
        ],
        recentOrders: [
          { id: 'LS-449102', date: '14 Mar', status: 'Delayed', total: 'INR 3,799' },
          { id: 'LS-448707', date: '10 Mar', status: 'Delivered', total: 'INR 1,299' },
          { id: 'LS-447990', date: '03 Mar', status: 'Refunded', total: 'INR 2,249' },
        ],
        statusSteps: [
          { label: 'Ordered', status: 'done' },
          { label: 'Packed', status: 'done' },
          { label: 'Shipped', status: 'done' },
          { label: 'Delayed', status: 'active' },
          { label: 'Out for delivery', status: 'pending' },
        ],
        tickets: [
          { id: 'CS-1204', subject: 'Where is my refund?', status: 'In Progress' },
          { id: 'CS-1191', subject: 'Size exchange query', status: 'Resolved' },
        ],
      },
    },
    'rewards-outreach': {
      title: 'Landmark Rewards Outreach',
      problem:
        'Lifestyle teams need to proactively drive store footfall, prevent loyalty point expiration, and convert campaigns into measurable visits.',
      value:
        'Askable can run outbound calls to Landmark Rewards members, personalize store offers, and capture intent data such as personal shopper bookings or confirmed visits through natural voice conversations.',
      data: {
        instructions: [
          'Enter a customer phone number in Indian format.',
          'System maps the number to the lifestyle-rewards-outreach agent.',
          'An outbound call is triggered immediately for this campaign.',
          'Use this for expiring points alerts and click-and-collect nudges.',
        ],
        samplePitch:
          'Hi [Name], you have 500 Landmark points expiring this week. End of Season Sale is live at your nearest Lifestyle store. Would you like me to book a personal shopper slot?',
      },
    },
  },
};
