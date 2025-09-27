'use client';
import React from 'react';
import { 
  Box, 
  Button, 
  Typography, 
  Container, 
  Grid, 
  Card, 
  CardContent, 
  Paper, 
  Avatar,
  BoxProps
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoIcon from '@mui/icons-material/Info';
import Link from 'next/link';
import { grey, blue, green, red, purple } from '@mui/material/colors';
import { PricingCustomizations } from './customizations';

export interface PricingFeature {
  icon?: 'check' | 'info' | 'warning';
  detail: string;
  disabled?: boolean;
}

export interface PricingTier {
  title: string;
  price: string;
  currency?: string;
  description: string;
  ctaText?: string;
  href: string;
  color?: any;
  features: PricingFeature[];
  recommended?: boolean;
  popular?: boolean;
  disabled?: boolean;
}

export interface PricingAction {
  title: string;
  href: string;
  variant?: 'contained' | 'outlined' | 'text';
}

export interface PricingProps {
  /**
   * The variant of the pricing component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the pricing section
   */
  title: string;
  /**
   * The main description
   */
  description: string;
  /**
   * Additional description text
   */
  description2?: string;
  /**
   * Subtext for legal information
   */
  subtext?: string;
  /**
   * The pricing tiers to display
   */
  tiers: PricingTier[];
  /**
   * Primary action button
   */
  primaryAction?: PricingAction;
  /**
   * Secondary action button
   */
  secondaryAction?: PricingAction;
  /**
   * Whether to show feature icons
   * @default true
   */
  showIcons?: boolean;
  /**
   * Whether to show popular badges
   * @default true
   */
  showPopularBadges?: boolean;
  /**
   * Whether to center the content
   * @default true
   */
  centered?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  showIcons: true,
  showPopularBadges: true,
  centered: true,
};

// Pricing Header Component
const PricingHeader: React.FC<{
  title: string;
  description: string;
  description2?: string;
  subtext?: string;
  primaryAction?: PricingAction;
  secondaryAction?: PricingAction;
  customizations: any;
}> = ({ title, description, description2, subtext, primaryAction, secondaryAction, customizations }) => (
  <Box sx={customizations.header}>
    <Container maxWidth="md">
      <Typography variant="h2" gutterBottom sx={customizations.title}>
        {title}
      </Typography>
      <Typography variant="h5" gutterBottom sx={customizations.description}>
        {description}
      </Typography>
      {description2 && (
        <Box maxWidth="md">
          <Typography variant="subtitle1" gutterBottom sx={customizations.description2}>
            {description2}
          </Typography>
        </Box>
      )}
      <Box sx={customizations.actions}>
        {primaryAction && (
          <Button 
            variant="contained" 
            color="primary" 
            size="large" 
            component={Link}
            href={primaryAction.href}
            sx={customizations.primaryButton}
          >
            {primaryAction.title}
          </Button>
        )}
        {secondaryAction && (
          <Button 
            variant="outlined" 
            color="primary" 
            size="large" 
            component={Link}
            href={secondaryAction.href}
            sx={customizations.secondaryButton}
          >
            {secondaryAction.title}
          </Button>
        )}
      </Box>
      {subtext && (
        <Box>
          <Typography variant="caption" sx={customizations.subtext}>
            {subtext}
          </Typography>
        </Box>
      )}
    </Container>
  </Box>
);

// Pricing Tiers Component
const PricingTiers: React.FC<{
  tiers: PricingTier[];
  showIcons: boolean;
  showPopularBadges: boolean;
  customizations: any;
}> = ({ tiers, showIcons, showPopularBadges, customizations }) => (
  <Box sx={customizations.tiersContainer}>
            <Grid container spacing={4} justifyContent="center">
          {tiers.map((tier, index) => (
            <Grid item key={index} xs={12} sm={6} md={4} component="div">
          <Paper
            elevation={customizations.tier.elevation}
            sx={{
              ...customizations.tier,
              border: tier.disabled ? '1px solid #e0e0e0' : `1px solid ${tier.color?.[100] || '#e0e0e0'}`,
              opacity: tier.disabled ? 0.6 : 1,
            }}
          >
            {showPopularBadges && tier.recommended && (
              <Box sx={customizations.popularBadge.container}>
                <Typography variant="caption" sx={customizations.popularBadge.text}>
                  Most Popular
                </Typography>
              </Box>
            )}
            <Box
              sx={{
                ...customizations.tierHeader,
                bgcolor: tier.disabled ? '#f5f5f5' : (tier.color?.[200] || '#f5f5f5'),
                color: tier.disabled ? '#666' : 'white',
              }}
            >
              <Typography variant="h5" sx={customizations.tierTitle} gutterBottom>
                {tier.title}
              </Typography>
              <Typography variant="h6" sx={customizations.tierPrice}>
                {tier.price} {tier.currency}
              </Typography>
              <Typography variant="body1" sx={customizations.tierDescription}>
                {tier.description}
              </Typography>
              <Button 
                variant="contained" 
                color="primary" 
                href={tier.href}
                component={Link}
                size="large" 
                disabled={tier.disabled}
                sx={customizations.tierButton}
              >
                {tier.ctaText || 'Choose Plan'}
              </Button>
            </Box>
            <Box sx={customizations.featuresContainer}>
              {tier.features.map((feature, i) => (
                <Box key={i} sx={customizations.feature}>
                  {showIcons && (
                    <Box sx={customizations.featureIcon}>
                      {feature.icon === 'check' && <CheckCircleIcon />}
                      {feature.icon === 'info' && <InfoIcon />}
                      {feature.icon === 'warning' && <InfoIcon />}
                    </Box>
                  )}
                  <Typography 
                    sx={{
                      ...customizations.featureText,
                      opacity: feature.disabled ? 0.5 : 1,
                    }} 
                    variant="h6"
                  >
                    {feature.detail}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      ))}
    </Grid>
  </Box>
);

export const Pricing: React.FC<PricingProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title,
    description,
    description2,
    subtext,
    tiers,
    primaryAction,
    secondaryAction,
    showIcons = defaultProps.showIcons,
    showPopularBadges = defaultProps.showPopularBadges,
    centered = defaultProps.centered,
    containerSx,
  } = props;

  const customizations = PricingCustomizations[variant] || PricingCustomizations.common;

  return (
    <Box sx={{ textAlign: centered ? 'center' : 'left', ...containerSx }}>
      <PricingHeader 
        title={title}
        description={description}
        description2={description2}
        subtext={subtext}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        customizations={customizations}
      />
      <PricingTiers 
        tiers={tiers}
        showIcons={showIcons}
        showPopularBadges={showPopularBadges}
        customizations={customizations}
      />
    </Box>
  );
};

Pricing.defaultProps = defaultProps;

export default Pricing; 