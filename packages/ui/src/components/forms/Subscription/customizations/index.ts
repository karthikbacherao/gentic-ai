import { Theme } from '@mui/material/styles';

export interface SubscriptionCustomization {
  heroContainer: any;
  title: any;
  description: any;
  tiersContainer: any;
  card: any;
  cardHeader: any;
  cardTitle: any;
  cardSubheader: any;
  starIcon: any;
  cardContent: any;
  priceContainer: any;
  price: any;
  period: any;
  featuresList: any;
  featureItem: any;
  cardActions: any;
  subscribeButton: any;
}

export interface SubscriptionCustomizationsType {
  common: SubscriptionCustomization;
  standard: SubscriptionCustomization;
  compact: SubscriptionCustomization;
  elevated: SubscriptionCustomization;
  minimal: SubscriptionCustomization;
  classic: SubscriptionCustomization;
  modern: SubscriptionCustomization;
  bootstrap: SubscriptionCustomization;
  grayscale: SubscriptionCustomization;
}

export const SubscriptionCustomizations: SubscriptionCustomizationsType = {
  common: {
    heroContainer: {
      pt: 4,
      pb: 6,
    },
    title: {
      color: 'text.primary',
    },
    description: {
      p: 1,
      m: 1,
      color: 'text.secondary',
    },
    tiersContainer: {},
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
    },
    cardHeader: {
      backgroundColor: '#4791db',
      color: 'white',
    },
    cardTitle: {
      color: 'white',
    },
    cardSubheader: {
      color: 'white',
    },
    starIcon: {
      color: 'white',
    },
    cardContent: {
      flexGrow: 1,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 2,
    },
    price: {
      color: 'text.primary',
    },
    period: {
      color: 'text.secondary',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {},
    cardActions: {},
    subscribeButton: {},
  },
  standard: {
    heroContainer: {
      pt: 6,
      pb: 8,
    },
    title: {
      color: 'text.primary',
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
    },
    description: {
      p: 2,
      m: 2,
      color: 'text.secondary',
      fontSize: '1.25rem',
      lineHeight: 1.6,
    },
    tiersContainer: {
      py: 4,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 8,
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s ease-in-out',
      '&:hover': {
        transform: 'translateY(-4px)',
      },
    },
    cardHeader: {
      backgroundColor: '#4791db',
      color: 'white',
      borderRadius: '8px 8px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 600,
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
    },
    starIcon: {
      color: 'white',
      fontSize: '1.5rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 3,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 3,
    },
    price: {
      color: 'text.primary',
      fontSize: '2.5rem',
      fontWeight: 700,
    },
    period: {
      color: 'text.secondary',
      fontSize: '1.125rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 1,
      fontSize: '1rem',
    },
    cardActions: {
      p: 3,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '25px',
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
    },
  },
  compact: {
    heroContainer: {
      pt: 3,
      pb: 4,
    },
    title: {
      color: 'text.primary',
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
    },
    description: {
      p: 1,
      m: 1,
      color: 'text.secondary',
      fontSize: '1rem',
      lineHeight: 1.5,
    },
    tiersContainer: {
      py: 2,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 6,
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    cardHeader: {
      backgroundColor: '#4791db',
      color: 'white',
      borderRadius: '6px 6px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
      fontSize: '0.875rem',
    },
    starIcon: {
      color: 'white',
      fontSize: '1.25rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 2,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 2,
    },
    price: {
      color: 'text.primary',
      fontSize: '2rem',
      fontWeight: 600,
    },
    period: {
      color: 'text.secondary',
      fontSize: '1rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 0.5,
      fontSize: '0.875rem',
    },
    cardActions: {
      p: 2,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '20px',
      py: 1,
      fontSize: '0.875rem',
    },
  },
  elevated: {
    heroContainer: {
      pt: 8,
      pb: 10,
    },
    title: {
      color: 'text.primary',
      fontSize: '3rem',
      fontWeight: 800,
      mb: 4,
    },
    description: {
      p: 3,
      m: 3,
      color: 'text.secondary',
      fontSize: '1.5rem',
      lineHeight: 1.7,
    },
    tiersContainer: {
      py: 6,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      transition: 'all 0.3s ease-in-out',
      '&:hover': {
        transform: 'translateY(-8px)',
        boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
      },
    },
    cardHeader: {
      backgroundColor: '#4791db',
      color: 'white',
      borderRadius: '12px 12px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 700,
      fontSize: '1.75rem',
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
      fontSize: '1.125rem',
    },
    starIcon: {
      color: 'white',
      fontSize: '2rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 4,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 4,
    },
    price: {
      color: 'text.primary',
      fontSize: '3rem',
      fontWeight: 800,
    },
    period: {
      color: 'text.secondary',
      fontSize: '1.5rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 2,
      fontSize: '1.125rem',
    },
    cardActions: {
      p: 4,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '30px',
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
    },
  },
  minimal: {
    heroContainer: {
      pt: 2,
      pb: 3,
    },
    title: {
      color: 'text.primary',
      fontSize: '1.5rem',
      fontWeight: 500,
      mb: 1,
    },
    description: {
      p: 0.5,
      m: 0.5,
      color: 'text.secondary',
      fontSize: '0.875rem',
      lineHeight: 1.4,
    },
    tiersContainer: {
      py: 2,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 4,
      boxShadow: 'none',
      border: '1px solid #e0e0e0',
    },
    cardHeader: {
      backgroundColor: '#4791db',
      color: 'white',
      borderRadius: '4px 4px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 500,
      fontSize: '1rem',
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
      fontSize: '0.75rem',
    },
    starIcon: {
      color: 'white',
      fontSize: '1rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 1.5,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 1.5,
    },
    price: {
      color: 'text.primary',
      fontSize: '1.5rem',
      fontWeight: 500,
    },
    period: {
      color: 'text.secondary',
      fontSize: '0.875rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 0.25,
      fontSize: '0.75rem',
    },
    cardActions: {
      p: 1.5,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '4px',
      py: 0.5,
      fontSize: '0.75rem',
    },
  },
  classic: {
    heroContainer: {
      pt: 6,
      pb: 8,
    },
    title: {
      color: '#1976d2',
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
    },
    description: {
      p: 2,
      m: 2,
      color: '#1976d2',
      fontSize: '1.25rem',
      lineHeight: 1.6,
    },
    tiersContainer: {
      py: 4,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 4,
      boxShadow: '0 4px 12px rgba(25, 118, 210, 0.1)',
      border: '1px solid #1976d2',
    },
    cardHeader: {
      backgroundColor: '#1976d2',
      color: 'white',
      borderRadius: '4px 4px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 600,
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
    },
    starIcon: {
      color: 'white',
      fontSize: '1.5rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 3,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 3,
    },
    price: {
      color: '#1976d2',
      fontSize: '2.5rem',
      fontWeight: 700,
    },
    period: {
      color: '#1976d2',
      fontSize: '1.125rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 1,
      fontSize: '1rem',
      color: '#1976d2',
    },
    cardActions: {
      p: 3,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '4px',
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
      bgcolor: '#1976d2',
    },
  },
  modern: {
    heroContainer: {
      pt: 8,
      pb: 10,
    },
    title: {
      color: '#000',
      fontSize: '3rem',
      fontWeight: 800,
      mb: 4,
    },
    description: {
      p: 3,
      m: 3,
      color: '#000',
      fontSize: '1.5rem',
      lineHeight: 1.7,
    },
    tiersContainer: {
      py: 6,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      transition: 'all 0.3s ease-in-out',
      '&:hover': {
        transform: 'translateY(-8px)',
        boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
      },
    },
    cardHeader: {
      backgroundColor: '#000',
      color: 'white',
      borderRadius: '12px 12px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 800,
      fontSize: '1.75rem',
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
      fontSize: '1.125rem',
    },
    starIcon: {
      color: 'white',
      fontSize: '2rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 4,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 4,
    },
    price: {
      color: '#000',
      fontSize: '3rem',
      fontWeight: 800,
    },
    period: {
      color: '#000',
      fontSize: '1.5rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 2,
      fontSize: '1.125rem',
      color: '#000',
    },
    cardActions: {
      p: 4,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '30px',
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
      bgcolor: '#000',
    },
  },
  bootstrap: {
    heroContainer: {
      pt: 6,
      pb: 8,
    },
    title: {
      color: '#0d6efd',
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
    },
    description: {
      p: 2,
      m: 2,
      color: '#0d6efd',
      fontSize: '1.25rem',
      lineHeight: 1.6,
    },
    tiersContainer: {
      py: 4,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: '0.375rem',
      boxShadow: '0 4px 12px rgba(13, 110, 253, 0.1)',
      border: '1px solid #0d6efd',
    },
    cardHeader: {
      backgroundColor: '#0d6efd',
      color: 'white',
      borderRadius: '0.375rem 0.375rem 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 600,
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
    },
    starIcon: {
      color: 'white',
      fontSize: '1.5rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 3,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 3,
    },
    price: {
      color: '#0d6efd',
      fontSize: '2.5rem',
      fontWeight: 700,
    },
    period: {
      color: '#0d6efd',
      fontSize: '1.125rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 1,
      fontSize: '1rem',
      color: '#0d6efd',
    },
    cardActions: {
      p: 3,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '0.375rem',
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
      bgcolor: '#0d6efd',
    },
  },
  grayscale: {
    heroContainer: {
      pt: 6,
      pb: 8,
    },
    title: {
      color: '#424242',
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
    },
    description: {
      p: 2,
      m: 2,
      color: '#424242',
      fontSize: '1.25rem',
      lineHeight: 1.6,
    },
    tiersContainer: {
      py: 4,
    },
    card: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 4,
      boxShadow: '0 4px 12px rgba(66, 66, 66, 0.1)',
      border: '1px solid #424242',
    },
    cardHeader: {
      backgroundColor: '#424242',
      color: 'white',
      borderRadius: '4px 4px 0 0',
    },
    cardTitle: {
      color: 'white',
      fontWeight: 600,
    },
    cardSubheader: {
      color: 'white',
      opacity: 0.9,
    },
    starIcon: {
      color: 'white',
      fontSize: '1.5rem',
    },
    cardContent: {
      flexGrow: 1,
      p: 3,
    },
    priceContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      mb: 3,
    },
    price: {
      color: '#424242',
      fontSize: '2.5rem',
      fontWeight: 700,
    },
    period: {
      color: '#424242',
      fontSize: '1.125rem',
    },
    featuresList: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    featureItem: {
      mb: 1,
      fontSize: '1rem',
      color: '#424242',
    },
    cardActions: {
      p: 3,
      pt: 0,
    },
    subscribeButton: {
      borderRadius: '4px',
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
      bgcolor: '#424242',
    },
  },
}; 