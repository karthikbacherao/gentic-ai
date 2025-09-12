// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Alert,
  AlertTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  Check,
  Close,
  Star,
  Payment,
  TrendingUp,
  Business,
  Person,
  BusinessCenter,
  Support,
} from '@mui/icons-material';

interface SubscriptionPlansProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface PlanFeature {
  name: string;
  basic: boolean | string;
  pro: boolean | string;
  enterprise: boolean | string;
}

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  period: string;
  description: string;
  features: string[];
  popular?: boolean;
  current?: boolean;
  buttonText: string;
  buttonVariant: 'contained' | 'outlined';
  icon: React.ReactNode;
}

const plans: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 19,
    currency: 'USD',
    period: 'month',
    description: 'Perfect for small businesses getting started',
    features: [
      '1,000 conversations/month',
      '2 AI agents',
      'Basic integrations',
      'Email support',
      '5GB storage',
      'Standard response time',
    ],
    buttonText: 'Get Started',
    buttonVariant: 'outlined',
    icon: <Person />,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 49,
    currency: 'USD',
    period: 'month',
    description: 'For growing teams and businesses',
    features: [
      '10,000 conversations/month',
      '10 AI agents',
      'Advanced integrations',
      'Priority email support',
      '25GB storage',
      'Faster response time',
      'Custom branding',
      'Analytics dashboard',
    ],
    popular: true,
    current: true,
    buttonText: 'Current Plan',
    buttonVariant: 'contained',
    icon: <Business />,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 199,
    currency: 'USD',
    period: 'month',
    description: 'For large organizations with advanced needs',
    features: [
      'Unlimited conversations',
      'Unlimited AI agents',
      'All integrations',
      'Phone & email support',
      'Unlimited storage',
      'Fastest response time',
      'Custom branding',
      'Advanced analytics',
      'SSO integration',
      'Custom contracts',
      'Dedicated account manager',
    ],
    buttonText: 'Contact Sales',
    buttonVariant: 'outlined',
    icon: <BusinessCenter />,
  },
];

const featureComparison: PlanFeature[] = [
  { name: 'Conversations per month', basic: '1,000', pro: '10,000', enterprise: 'Unlimited' },
  { name: 'AI Agents', basic: '2', pro: '10', enterprise: 'Unlimited' },
  { name: 'Storage', basic: '5GB', pro: '25GB', enterprise: 'Unlimited' },
  { name: 'Integrations', basic: 'Basic', pro: 'Advanced', enterprise: 'All' },
  { name: 'Custom Branding', basic: false, pro: true, enterprise: true },
  { name: 'Analytics Dashboard', basic: false, pro: true, enterprise: true },
  { name: 'SSO Integration', basic: false, pro: false, enterprise: true },
  { name: 'Dedicated Support', basic: false, pro: false, enterprise: true },
  { name: 'Custom Contracts', basic: false, pro: false, enterprise: true },
];

export default function SubscriptionPlans({ variant = 'standard' }: SubscriptionPlansProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;

  const renderFeatureValue = (value: boolean | string) => {
    if (typeof value === 'boolean') {
      return value ? <Check color="success" /> : <Close color="disabled" />;
    }
    return <Typography variant="body2">{value}</Typography>;
  };

  return (
    <Box sx={{ p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Subscription Plans
      </Typography>

      <Alert severity="info" sx={{ mb: spacing * 2 }}>
        <AlertTitle>Current Plan: Pro</AlertTitle>
        You're currently on the Pro plan. You can upgrade to Enterprise or downgrade to Basic at any time.
      </Alert>

      {/* Plan Cards */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: spacing, mb: spacing * 3 }}>
        {plans.map((plan) => (
          <Card 
            key={plan.id}
            sx={{ 
              flex: '1 1 300px',
              maxWidth: '400px',
              height: '100%',
              position: 'relative',
              ...(plan.popular && {
                border: 2,
                borderColor: 'primary.main',
              }),
              ...(plan.current && {
                bgcolor: 'action.hover',
              }),
            }}
          >
            {plan.popular && (
              <Chip
                icon={<Star />}
                label="Most Popular"
                color="primary"
                sx={{
                  position: 'absolute',
                  top: -12,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 1,
                }}
              />
            )}
            {plan.current && (
              <Chip
                label="Current Plan"
                color="success"
                sx={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  zIndex: 1,
                }}
              />
            )}
            <CardContent sx={{ pt: plan.popular ? 4 : 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  {plan.icon}
                </Avatar>
                <Box>
                  <Typography variant="h5" component="h2">
                    {plan.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {plan.description}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="h3" component="div" sx={{ fontWeight: 'bold' }}>
                  ${plan.price}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  per {plan.period}
                </Typography>
              </Box>

              <List dense sx={{ mb: 3 }}>
                {plan.features.map((feature, index) => (
                  <ListItem key={index} sx={{ px: 0 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <Check color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={feature}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
              </List>

              <Button
                variant={plan.buttonVariant}
                fullWidth
                size="large"
                disabled={plan.current}
                startIcon={plan.current ? undefined : <Payment />}
              >
                {plan.buttonText}
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Feature Comparison Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Feature Comparison
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Feature</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>Basic</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>Pro</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 'bold' }}>Enterprise</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {featureComparison.map((feature, index) => (
                  <TableRow key={index}>
                    <TableCell component="th" scope="row">
                      {feature.name}
                    </TableCell>
                    <TableCell align="center">
                      {renderFeatureValue(feature.basic)}
                    </TableCell>
                    <TableCell align="center">
                      {renderFeatureValue(feature.pro)}
                    </TableCell>
                    <TableCell align="center">
                      {renderFeatureValue(feature.enterprise)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Additional Information */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: spacing, mt: spacing * 2 }}>
        <Card sx={{ flex: '1 1 300px' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Need a Custom Plan?
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              For organizations with specific requirements, we offer custom pricing and features.
            </Typography>
            <Button variant="outlined" startIcon={<TrendingUp />}>
              Contact Sales Team
            </Button>
          </CardContent>
        </Card>
        <Card sx={{ flex: '1 1 300px' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Questions About Billing?
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Our support team is here to help with any billing or subscription questions.
            </Typography>
            <Button variant="outlined" startIcon={<Support />}>
              Contact Support
            </Button>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
} 