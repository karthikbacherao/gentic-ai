// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  Avatar,
  Divider,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Payment,
  TrendingUp,
  TrendingDown,
  Warning,
  CheckCircle,
  Schedule,
  CreditCard,
  Receipt,
  BarChart,
} from '@mui/icons-material';
import StatCard from '../components/StatCard';
import { type ShellPageProps } from './shell-page-props';

interface BillingOverviewProps extends ShellPageProps {
  variant?: 'standard' | 'compact' | 'dense';
  totalCost?: number;
  totalTokens?: number;
  completedCount?: number;
  failedCount?: number;
  plansNote?: string;
}

interface SubscriptionStatus {
  plan: string;
  status: 'active' | 'trial' | 'expired' | 'cancelled';
  nextBillingDate: string;
  amount: number;
  currency: string;
  usagePercentage: number;
  limit: number;
  used: number;
}

interface UsageMetrics {
  conversations: number;
  apiCalls: number;
  storage: number;
  agents: number;
}

const mockSubscription: SubscriptionStatus = {
  plan: 'Pro',
  status: 'active',
  nextBillingDate: '2024-02-15',
  amount: 49.99,
  currency: 'USD',
  usagePercentage: 75,
  limit: 10000,
  used: 7500,
};

const mockUsage: UsageMetrics = {
  conversations: 1250,
  apiCalls: 8500,
  storage: 2.5,
  agents: 3,
};

export default function BillingOverview({
  variant = 'standard',
  title = 'Billing & Subscription',
  subtitle,
  basePath = '/billing',
  totalCost,
  totalTokens,
  completedCount,
  failedCount,
  plansNote,
}: BillingOverviewProps = {}) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'trial': return 'warning';
      case 'expired': return 'error';
      case 'cancelled': return 'default';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle />;
      case 'trial': return <Schedule />;
      case 'expired': return <Warning />;
      case 'cancelled': return <Warning />;
      default: return <Warning />;
    }
  };

  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const usageTokens = totalTokens ?? mockUsage.apiCalls;
  const meteredCost = totalCost ?? mockSubscription.amount;

  return (
    <Box sx={{ p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        {title}
      </Typography>
      {subtitle ? (
        <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 2 }}>
          {subtitle}
        </Typography>
      ) : null}
      {plansNote ? (
        <Alert severity="info" sx={{ mb: spacing * 2 }}>
          <AlertTitle>Usage billing</AlertTitle>
          {plansNote}
        </Alert>
      ) : null}

      {/* Current Subscription Status */}
      <Card sx={{ mb: spacing * 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
              <Payment />
            </Avatar>
            <Box>
              <Typography variant="h6">Current Plan</Typography>
              <Typography variant="body2" color="text.secondary">
                {mockSubscription.plan} Plan
              </Typography>
            </Box>
            <Box sx={{ ml: 'auto' }}>
              <Chip
                icon={getStatusIcon(mockSubscription.status)}
                label={mockSubscription.status.toUpperCase()}
                color={getStatusColor(mockSubscription.status) as any}
                variant="outlined"
              />
            </Box>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Monthly Cost
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                ${mockSubscription.amount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Next billing: {new Date(mockSubscription.nextBillingDate).toLocaleDateString()}
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Usage This Month
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" sx={{ mr: 1 }}>
                  {mockSubscription.used.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  / {mockSubscription.limit.toLocaleString()} conversations
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={mockSubscription.usagePercentage}
                sx={{ height: 8, borderRadius: 4 }}
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {mockSubscription.usagePercentage}% used
              </Typography>
            </Grid>
          </Grid>

          {mockSubscription.usagePercentage > 80 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              <AlertTitle>High Usage Alert</AlertTitle>
              You're approaching your monthly limit. Consider upgrading your plan to avoid service interruptions.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Usage Metrics */}
      <Grid container spacing={spacing}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Conversations"
            value={mockUsage.conversations.toLocaleString()}
            trend="up"
            trendValue="+15%"
            interval="vs last month"
            data={[1200, 1250, 1300, 1280, 1320, 1350, 1250]}
            icon={<BarChart />}
            color="primary.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="API Calls"
            value={mockUsage.apiCalls.toLocaleString()}
            trend="up"
            trendValue="+8%"
            interval="vs last month"
            data={[8000, 8200, 8400, 8300, 8600, 8800, 8500]}
            icon={<BarChart />}
            color="info.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Storage Used"
            value={`${mockUsage.storage} GB`}
            trend="neutral"
            trendValue="0%"
            interval="vs last month"
            data={[2.4, 2.5, 2.3, 2.6, 2.4, 2.7, 2.5]}
            icon={<BarChart />}
            color="success.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Agents"
            value={mockUsage.agents.toString()}
            trend="up"
            trendValue="+1"
            interval="vs last month"
            data={[2, 2, 3, 3, 3, 3, 3]}
            icon={<BarChart />}
            color="warning.main"
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Grid container spacing={spacing}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ bgcolor: 'success.main', mr: 2 }}>
                  <TrendingUp />
                </Avatar>
                <Typography variant="h6">Quick Actions</Typography>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<CreditCard />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Update Payment Method
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Receipt />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Download Invoice
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<BarChart />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  View Usage Details
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Payment />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Change Plan
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 