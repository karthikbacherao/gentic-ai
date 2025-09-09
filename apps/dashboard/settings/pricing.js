const pricingTitle = "Competitive Analysis Plan";
const pricingDescription = `
Run and schedule one or more task & workflows and stay on top of your tasks. 
Our base plan is completely free and include one task completion per week.

Try Now!
`;

const pricingTiers = [
  {
    title: 'For Individuals',
		planID: 'price_1OYw5fFNAlrAULSBvWfN689l',
    price: '9.99',
    description: [
      'One Task + Workflow',
      'Schedulable Tasks - Weekly',
			'Workflows Engine',
			'Help Center Access',
      'Email support',
    ],
    buttonText: 'Sign up now!',
    buttonVariant: 'outlined',
  },
  {
    title: 'Startups',
		planID: 'price_1OYw5zFNAlrAULSBKJe1IR4Q',
    subheader: 'Most popular',
    price: '29.99',
    description: [
      'Multiple Tasks + Workflows',
      'Schedulable Tasks',
			'Customizable Workflows',
      'Help center access',
      'Priority email support',
    ],
    buttonText: 'Get started',
    buttonVariant: 'contained',
  },
  {
    title: 'Enterprise',
    price: '99.99',
		planID: 'price_1OYwBjFNAlrAULSB3qIyEGMp',
    description: [
      'Unlimited Tasks + Workflows',
      'Schedulable Tasks - Weekly',
			'Customizable Workflows',
			'Integrations',
      'Help center access',
      'Phone & email support',
    ],
    buttonText: 'Sign Up',
    buttonVariant: 'outlined',
  },
];

export { pricingTitle, pricingDescription, pricingTiers }
