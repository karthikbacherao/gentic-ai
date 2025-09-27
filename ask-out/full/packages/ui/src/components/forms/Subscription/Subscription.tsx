'use client';
import React from 'react';
import { 
  Box, 
  Button, 
  Card, 
  CardActions, 
  CardContent, 
  CardHeader, 
  Typography, 
  Container, 
  Grid,
  BoxProps
} from '@mui/material';
import StarIcon from '@mui/icons-material/StarBorder';
import Link from 'next/link';
import { SubscriptionCustomizations } from './customizations';

export interface SubscriptionTier {
  title: string;
  subheader?: string;
  price: number;
  currency?: string;
  period?: string;
  description: string[];
  buttonText: string;
  buttonVariant?: 'contained' | 'outlined' | 'text';
  planID: string;
  popular?: boolean;
  disabled?: boolean;
  color?: any;
}

export interface SubscriptionProps {
  /**
   * The variant of the subscription component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the subscription section
   */
  title?: string;
  /**
   * The main description
   */
  description?: string;
  /**
   * The subscription tiers to display
   */
  tiers: SubscriptionTier[];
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
   * Callback when a subscription is selected
   */
  onSubscribe?: (tier: SubscriptionTier) => void;
  /**
   * Whether to use external checkout
   * @default false
   */
  useExternalCheckout?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  title: 'AI Sequences Plan',
  description: 'AI Sequences are predefined number of AI steps -- including assistance, tools, knowledge base lookups -- to perform an AI task.',
  showPopularBadges: true,
  centered: true,
  useExternalCheckout: false,
};

const SubscriptionTierCard: React.FC<{
  tier: SubscriptionTier;
  customizations: any;
  onSubscribe?: (tier: SubscriptionTier) => void;
  useExternalCheckout?: boolean;
}> = ({ tier, customizations, onSubscribe, useExternalCheckout }) => {
  const handleSubscribe = () => {
    if (onSubscribe) {
      onSubscribe(tier);
    } else if (useExternalCheckout) {
      // Handle external checkout logic here
      console.log('External checkout for:', tier.planID);
    }
  };

  return (
    <Card sx={customizations.card}>
      <CardHeader
        title={tier.title}
        subheader={tier.subheader}
        titleTypographyProps={{ 
          align: 'center',
          sx: customizations.cardTitle,
        }}
        action={tier.popular ? <StarIcon sx={customizations.starIcon} /> : null}
        subheaderTypographyProps={{
          align: 'center',
          sx: customizations.cardSubheader,
        }}
        sx={{
          ...customizations.cardHeader,
          backgroundColor: tier.color?.[500] || customizations.cardHeader.backgroundColor,
        }}
      />
      <CardContent sx={customizations.cardContent}>
        <Box sx={customizations.priceContainer}>
          <Typography component="h2" variant="h3" sx={customizations.price}>
            ${tier.price}
          </Typography>
          <Typography variant="h6" sx={customizations.period}>
            /{tier.period || 'mo'}
          </Typography>
        </Box>
        <Box component="ul" sx={customizations.featuresList}>
          {tier.description.map((line, index) => (
            <Typography
              component="li"
              variant="subtitle1"
              align="center"
              key={index}
              sx={customizations.featureItem}
            >
              {line}
            </Typography>
          ))}
        </Box>
      </CardContent>
      <CardActions sx={customizations.cardActions}>
        <Button 
          fullWidth 
          variant={tier.buttonVariant || 'contained'}
          onClick={handleSubscribe}
          disabled={tier.disabled}
          sx={customizations.subscribeButton}
        >
          {tier.buttonText}
        </Button>
      </CardActions>
    </Card>
  );
};

export const Subscription: React.FC<SubscriptionProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title = defaultProps.title,
    description = defaultProps.description,
    tiers,
    showPopularBadges = defaultProps.showPopularBadges,
    centered = defaultProps.centered,
    onSubscribe,
    useExternalCheckout = defaultProps.useExternalCheckout,
    containerSx,
  } = props;

  const customizations = SubscriptionCustomizations[variant] || SubscriptionCustomizations.common;

  return (
    <Box sx={containerSx}>
      {/* Hero unit */}
      <Container disableGutters maxWidth="md" component="main" sx={customizations.heroContainer}>
        <Typography
          component="h1"
          variant="h2"
          align={centered ? 'center' : 'left'}
          sx={customizations.title}
          gutterBottom
        >
          {title}
        </Typography>
        <Typography 
          variant="h5" 
          align={centered ? 'center' : 'left'} 
          component="p" 
          sx={customizations.description}
        >
          {description}
        </Typography>
      </Container>
      
      {/* Subscription Tiers */}
      <Container maxWidth="md" component="main" sx={customizations.tiersContainer}>
        <Grid container spacing={5} alignItems="flex-end">
          {tiers.map((tier) => (
            <Grid
              item
              key={tier.title}
              xs={12}
              sm={tier.title === 'Enterprise' ? 12 : 6}
              md={4}
            >
              <SubscriptionTierCard 
                tier={tier}
                customizations={customizations}
                onSubscribe={onSubscribe}
                useExternalCheckout={useExternalCheckout}
              />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

Subscription.defaultProps = defaultProps;

export default Subscription; 