// Import necessary components and libraries
import { Box, Button, Typography, Container, Grid, Card, CardContent, Paper, Avatar } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoIcon from '@mui/icons-material/Info';
import Link from 'next/link';
import { grey, blue, green, red, purple } from '@mui/material/colors';
import settings from 'settings/config';

// Pricing Header Component
const PricingHeader = ({ title, description, description2, subtext, primaryAction, secondaryAction }) => (
    <Box textAlign="center" py={2} bgcolor="white">
				<Container maxWidth="md">
        <Typography variant="h2" gutterBottom>{title}</Typography>
        <Typography variant="h5" gutterBottom>
						{description}
        </Typography>
				<Box maxWidth="md">
        <Typography variant="subtitle1" gutterBottom sx={{ whiteSpace: 'pre-line' }} >
						{description2}
        </Typography>
				</Box>
        <Button variant="contained" color="primary" size="large" sx={{ m: 1 }}
						component={Link}
						href={primaryAction.href}>
						{primaryAction.title}
        </Button>
        <Button variant="outlined" color="primary" size="large" sx={{ m: 1 }}
						component={Link}
						href={secondaryAction.href}>
						{secondaryAction.title}
        </Button>
				<Box>
        <Typography variant="caption" gutterBottom sx={{ marginTop: 2 }} id="pricing-details">
						{subtext}
        </Typography>
				</Box>
				</Container>
    </Box>
);

// Pricing Tiers Component
const PricingTiers = ({ tiers }) => (
    <Box py={5} px={2}>
        <Grid container spacing={4} justifyContent="center">
            {tiers.map((tier, index) => (
                <Grid item key={index} xs={12} sm={6} md={4}>
                    <Paper
                        elevation={0}
                        sx={{
                            p: 3,
                            borderRadius: 5,
                            textAlign: 'center',
                            border: `1px solid ${tier.color[100]}`,
                            bgcolor: 'white',
                        }}
                    >
                        {tier.recommended && (
                            <Box sx={{ mb: 2 }}>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: 'white',
                                        bgcolor: 'primary.main',
                                        px: 2,
                                        py: 0.5,
                                        borderRadius: 1,
                                    }}
                                >
                                    Most Popular
                                </Typography>
                            </Box>
                        )}
                        <Box
                            sx={{
                                bgcolor: tier.color[200],
                                color: 'white',
                                py: 2,
                                px: 1,
                                borderRadius: '20px 20px 0 0',
                            }}
                        >
                            <Typography variant="h5" sx={{ fontWeight: 600 }} gutterBottom>
                                {tier.title}
                            </Typography>
                            <Typography variant="h6" sx={{ color: tier.color[900] }}>
                                {tier.price} {tier.currency}
                            </Typography>
                            <Typography variant="body1" sx={{ mt: 1 }}>
                                {tier.description}
                            </Typography>
                        <Button variant="contained" color="primary" 
																href={tier.href}
																component={Link}
																size="large" sx={{ mt: 2 }}>
                            {tier.ctaText || 'Choose Plan'}
                        </Button>
                        </Box>
                        <Box mt={3}>
                            {tier.features.map((feature, i) => (
                                    <Typography sx={{ mb: 1 }} variant="h6">{feature.detail}</Typography>
                            ))}
                        </Box>
                    </Paper>
                </Grid>
            ))}
        </Grid>
    </Box>
);

const defaultPricingPlan = {
	title: "AI Sequences Plan",
	description: "AI Sequences are predefined number of AI steps -- including assistance, tools, knowledge base lookups -- to perform an AI task. An example of a predefined sequence is assisting a customer with data from a custom Knowledge base and using other predefined tools to perform the task.",
	description2: "Choose a subscription plan that suits your needs. Transparent pricing, no hidden fees.",
	subtext: "All plans are subject to our terms. View our terms for details.",
	tiers: [
		{
            title: 'Basic',
            price: '$19',
            currency: 'USD',
            description: 'For small teams getting started.',
            ctaText: 'Get Basic',
            color: blue,
            features: [
                { icon: 'check', detail: '100 AI Sequences included' },
                { icon: 'check', detail: 'Email support' },
            ],
            recommended: false,
        },
        {
            title: 'Pro',
            price: '$49',
            currency: 'USD',
            description: 'For growing teams.',
            ctaText: 'Get Pro',
            color: blue,
            features: [
                { icon: 'check', detail: '2500 AI sequences included' },
                { icon: 'check', detail: 'Priority email support' },
            ],
            recommended: true,
        },
        {
            title: 'Enterprise',
            price: 'Custom',
            currency: '',
            description: 'For large organizations.',
            ctaText: 'Contact Us',
            color: blue,
            features: [
                { icon: 'check', detail: '100,000+ AI sequences' },
                { icon: 'check', detail: 'Phone & email support' },
            ],
            recommended: false,
        },
	],
	primaryButton: {
		title: 'Try Now',
		href: 'https://gentic.in/subscribe',
	},
	secondaryButton: {
		title: 'View Details',
		href: 'https://gentic.in/subscribe',
	},
};

// Main Subscription Page Component
export default function SubscriptionPage({ pricingPlan=defaultPricingPlan }) {

    return (
        <Box>
            <PricingHeader title={pricingPlan.title} 
													 description={pricingPlan.description} 
													 description2={pricingPlan.description2}
													 subtext={pricingPlan.subtext}
													 primaryAction={pricingPlan.primaryButton}
													 secondaryAction={pricingPlan.secondaryButton}
													/>
            <PricingTiers tiers={pricingPlan.tiers} />
        </Box>
    );
}

