'use client';

import React from 'react';
import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
} from '@mui/material';
import {
  AccountBalance,
  ShoppingCart,
  Flight,
  Home,
  ArrowForward,
} from '@mui/icons-material';

export type IndustryItem = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  href: string;
};

const defaultIndustries: IndustryItem[] = [
  {
    id: 'bfsi',
    title: 'BFSI',
    subtitle: 'Banking, Financial Services & Insurance',
    description:
      'Deliver compliance-aware support, instant account and product information, and secure guidance. Reduce call center load and improve first-call resolution with an AI that knows your policies.',
    features: ['Compliance-aware responses', 'Secure financial guidance', '24/7 customer support', 'Reduced operational costs'],
    href: '/industries/bfsi',
  },
  {
    id: 'ecommerce',
    title: 'E-commerce',
    subtitle: 'Online Retail & Marketplaces',
    description:
      'Turn browsers into buyers with product Q&A, order tracking, and personalized recommendations. Recover abandoned carts and support in multiple languages across your catalog.',
    features: ['Product Q&A & recommendations', 'Order tracking support', 'Cart abandonment recovery', 'Multilingual shopping'],
    href: '/industries/ecommerce',
  },
  {
    id: 'travel',
    title: 'Travel & Tourism',
    subtitle: 'Hospitality & Travel Services',
    description:
      'Handle bookings, itineraries, and destination questions in real time. Offer instant support in your guests’ language and keep them informed with live updates.',
    features: ['Booking assistance', 'Travel recommendations', 'Multilingual support', 'Real-time updates'],
    href: '/industries/travel',
  },
  {
    id: 'realestate',
    title: 'Real Estate',
    subtitle: 'Property & Real Estate Services',
    description:
      'Qualify leads, share property details, and schedule site visits from the first conversation. Turn website traffic into qualified prospects with AI that knows your inventory.',
    features: ['Lead qualification', 'Property information', 'Viewing scheduling', 'Market insights'],
    href: '/industries/realestate',
  },
];

const iconMap: Record<string, React.ReactNode> = {
  bfsi: <AccountBalance sx={{ fontSize: '2.75rem', color: '#667eea' }} />,
  ecommerce: <ShoppingCart sx={{ fontSize: '2.75rem', color: '#764ba2' }} />,
  travel: <Flight sx={{ fontSize: '2.75rem', color: '#e57373' }} />,
  realestate: <Home sx={{ fontSize: '2.75rem', color: '#4caf50' }} />,
};

export default function IndustriesSection({
  industries = defaultIndustries,
  title = 'Industries We Serve',
  subtitle = 'Askable is built with industry-specific intelligence to deliver relevant, compliant, and effective solutions across key verticals.',
}: {
  industries?: IndustryItem[];
  title?: string;
  subtitle?: string;
}) {
  return (
    <Box
      id="industries"
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={2} textAlign="center" sx={{ mb: 6 }}>
          <Typography variant="h2" sx={{ fontWeight: 700, color: '#1a202c', fontSize: { xs: '2rem', md: '2.75rem' } }}>
            {title}
          </Typography>
          <Typography variant="h6" sx={{ color: '#4a5568', maxWidth: 640, mx: 'auto', lineHeight: 1.6 }}>
            {subtitle}
          </Typography>
        </Stack>
        <Grid container spacing={4}>
          {industries.map((industry) => (
            <Grid key={industry.id} size={{ xs: 12, md: 6 }}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(0,0,0,0.1)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ mb: 2 }}>{iconMap[industry.id] ?? null}</Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a202c', mb: 0.5 }}>
                    {industry.title}
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: '#667eea', fontWeight: 500, mb: 2 }}>
                    {industry.subtitle}
                  </Typography>
                  <Typography variant="body1" sx={{ color: '#4a5568', mb: 3, lineHeight: 1.6, flex: 1 }}>
                    {industry.description}
                  </Typography>
                  <Box component="ul" sx={{ pl: 2, m: 0, mb: 3 }}>
                    {industry.features.map((f, i) => (
                      <Typography key={i} component="li" variant="body2" sx={{ color: '#4a5568', mb: 0.5 }}>
                        {f}
                      </Typography>
                    ))}
                  </Box>
                  <Button
                    component={Link}
                    href={industry.href}
                    variant="contained"
                    endIcon={<ArrowForward />}
                    sx={{
                      alignSelf: 'flex-start',
                      borderRadius: 2,
                      px: 3,
                      py: 1,
                      fontWeight: 600,
                      textTransform: 'none',
                      background: 'linear-gradient(45deg, #667eea, #764ba2)',
                      '&:hover': { background: 'linear-gradient(45deg, #5a67d8, #6b46c1)' },
                    }}
                  >
                    Learn more
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
