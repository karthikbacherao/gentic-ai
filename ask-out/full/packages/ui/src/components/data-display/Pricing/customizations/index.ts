import { Theme } from '@mui/material/styles';

export interface PricingCustomization {
  header: any;
  title: any;
  description: any;
  description2: any;
  actions: any;
  primaryButton: any;
  secondaryButton: any;
  subtext: any;
  tiersContainer: any;
  tier: any;
  popularBadge: {
    container: any;
    text: any;
  };
  tierHeader: any;
  tierTitle: any;
  tierPrice: any;
  tierDescription: any;
  tierButton: any;
  featuresContainer: any;
  feature: any;
  featureIcon: any;
  featureText: any;
}

export interface PricingCustomizationsType {
  common: PricingCustomization;
  standard: PricingCustomization;
  compact: PricingCustomization;
  elevated: PricingCustomization;
  minimal: PricingCustomization;
  classic: PricingCustomization;
  modern: PricingCustomization;
  bootstrap: PricingCustomization;
  grayscale: PricingCustomization;
}

export const PricingCustomizations: PricingCustomizationsType = {
  common: {
    header: {
      textAlign: 'center',
      py: 2,
      bgcolor: 'white',
    },
    title: {},
    description: {},
    description2: {
      whiteSpace: 'pre-line',
    },
    actions: {},
    primaryButton: {
      m: 1,
    },
    secondaryButton: {
      m: 1,
    },
    subtext: {
      marginTop: 2,
    },
    tiersContainer: {
      py: 5,
      px: 2,
    },
    tier: {
      p: 3,
      borderRadius: 5,
      textAlign: 'center',
      bgcolor: 'white',
    },
    popularBadge: {
      container: {
        mb: 2,
      },
      text: {
        color: 'white',
        bgcolor: 'primary.main',
        px: 2,
        py: 0.5,
        borderRadius: 1,
      },
    },
    tierHeader: {
      bgcolor: '#e3f2fd',
      color: 'white',
      py: 2,
      px: 1,
      borderRadius: '20px 20px 0 0',
    },
    tierTitle: {
      fontWeight: 600,
    },
    tierPrice: {
      color: '#1976d2',
    },
    tierDescription: {
      mt: 1,
    },
    tierButton: {
      mt: 2,
    },
    featuresContainer: {
      mt: 3,
    },
    feature: {
      mb: 1,
    },
    featureIcon: {},
    featureText: {},
  },
  standard: {
    header: {
      textAlign: 'center',
      py: 4,
      bgcolor: 'white',
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
    },
    description: {
      fontSize: '1.25rem',
      color: '#666',
      mb: 2,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#666',
      fontSize: '1rem',
    },
    actions: {
      mt: 3,
    },
    primaryButton: {
      m: 1,
      borderRadius: '25px',
      px: 4,
    },
    secondaryButton: {
      m: 1,
      borderRadius: '25px',
      px: 4,
    },
    subtext: {
      marginTop: 3,
      color: '#999',
    },
    tiersContainer: {
      py: 6,
      px: 3,
    },
    tier: {
      p: 4,
      borderRadius: 8,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 2,
    },
    popularBadge: {
      container: {
        mb: 2,
      },
      text: {
        color: 'white',
        bgcolor: 'primary.main',
        px: 3,
        py: 1,
        borderRadius: 2,
        fontWeight: 600,
      },
    },
    tierHeader: {
      bgcolor: '#e3f2fd',
      color: 'white',
      py: 3,
      px: 2,
      borderRadius: '8px 8px 0 0',
    },
    tierTitle: {
      fontWeight: 700,
      fontSize: '1.5rem',
    },
    tierPrice: {
      color: '#1976d2',
      fontSize: '2rem',
      fontWeight: 700,
    },
    tierDescription: {
      mt: 2,
      fontSize: '1rem',
    },
    tierButton: {
      mt: 3,
      borderRadius: '25px',
      px: 4,
    },
    featuresContainer: {
      mt: 4,
      px: 2,
    },
    feature: {
      mb: 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1,
      color: '#4caf50',
    },
    featureText: {
      fontSize: '1rem',
    },
  },
  compact: {
    header: {
      textAlign: 'center',
      py: 2,
      bgcolor: 'white',
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
    },
    description: {
      fontSize: '1.125rem',
      color: '#666',
      mb: 1,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#666',
      fontSize: '0.875rem',
    },
    actions: {
      mt: 2,
    },
    primaryButton: {
      m: 0.5,
      borderRadius: '20px',
      px: 3,
    },
    secondaryButton: {
      m: 0.5,
      borderRadius: '20px',
      px: 3,
    },
    subtext: {
      marginTop: 2,
      color: '#999',
      fontSize: '0.75rem',
    },
    tiersContainer: {
      py: 3,
      px: 2,
    },
    tier: {
      p: 2,
      borderRadius: 6,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 1,
    },
    popularBadge: {
      container: {
        mb: 1,
      },
      text: {
        color: 'white',
        bgcolor: 'primary.main',
        px: 2,
        py: 0.5,
        borderRadius: 1,
        fontSize: '0.75rem',
      },
    },
    tierHeader: {
      bgcolor: '#e3f2fd',
      color: 'white',
      py: 2,
      px: 1,
      borderRadius: '6px 6px 0 0',
    },
    tierTitle: {
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    tierPrice: {
      color: '#1976d2',
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    tierDescription: {
      mt: 1,
      fontSize: '0.875rem',
    },
    tierButton: {
      mt: 2,
      borderRadius: '20px',
      px: 3,
    },
    featuresContainer: {
      mt: 2,
      px: 1,
    },
    feature: {
      mb: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 0.5,
      color: '#4caf50',
      fontSize: '1rem',
    },
    featureText: {
      fontSize: '0.875rem',
    },
  },
  elevated: {
    header: {
      textAlign: 'center',
      py: 6,
      bgcolor: 'white',
    },
    title: {
      fontSize: '3rem',
      fontWeight: 800,
      mb: 4,
    },
    description: {
      fontSize: '1.5rem',
      color: '#666',
      mb: 3,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#666',
      fontSize: '1.125rem',
    },
    actions: {
      mt: 4,
    },
    primaryButton: {
      m: 1,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
    },
    secondaryButton: {
      m: 1,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
    },
    subtext: {
      marginTop: 4,
      color: '#999',
      fontSize: '0.875rem',
    },
    tiersContainer: {
      py: 8,
      px: 4,
    },
    tier: {
      p: 5,
      borderRadius: 12,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 4,
      boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
    },
    popularBadge: {
      container: {
        mb: 3,
      },
      text: {
        color: 'white',
        bgcolor: 'primary.main',
        px: 4,
        py: 1.5,
        borderRadius: 3,
        fontWeight: 700,
        fontSize: '0.875rem',
      },
    },
    tierHeader: {
      bgcolor: '#e3f2fd',
      color: 'white',
      py: 4,
      px: 3,
      borderRadius: '12px 12px 0 0',
    },
    tierTitle: {
      fontWeight: 800,
      fontSize: '1.75rem',
    },
    tierPrice: {
      color: '#1976d2',
      fontSize: '2.5rem',
      fontWeight: 800,
    },
    tierDescription: {
      mt: 3,
      fontSize: '1.125rem',
    },
    tierButton: {
      mt: 4,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
    },
    featuresContainer: {
      mt: 5,
      px: 3,
    },
    feature: {
      mb: 3,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1.5,
      color: '#4caf50',
      fontSize: '1.25rem',
    },
    featureText: {
      fontSize: '1.125rem',
    },
  },
  minimal: {
    header: {
      textAlign: 'center',
      py: 3,
      bgcolor: 'transparent',
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
    },
    description: {
      fontSize: '1.125rem',
      color: '#666',
      mb: 1,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#666',
      fontSize: '0.875rem',
    },
    actions: {
      mt: 2,
    },
    primaryButton: {
      m: 0.5,
      borderRadius: '4px',
      px: 3,
    },
    secondaryButton: {
      m: 0.5,
      borderRadius: '4px',
      px: 3,
    },
    subtext: {
      marginTop: 2,
      color: '#999',
      fontSize: '0.75rem',
    },
    tiersContainer: {
      py: 3,
      px: 2,
    },
    tier: {
      p: 2,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 0,
      border: '1px solid #e0e0e0',
    },
    popularBadge: {
      container: {
        mb: 1,
      },
      text: {
        color: '#666',
        bgcolor: '#f5f5f5',
        px: 2,
        py: 0.5,
        borderRadius: 1,
        fontSize: '0.75rem',
      },
    },
    tierHeader: {
      bgcolor: '#f5f5f5',
      color: '#333',
      py: 2,
      px: 1,
      borderRadius: '4px 4px 0 0',
    },
    tierTitle: {
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    tierPrice: {
      color: '#333',
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    tierDescription: {
      mt: 1,
      fontSize: '0.875rem',
    },
    tierButton: {
      mt: 2,
      borderRadius: '4px',
      px: 3,
    },
    featuresContainer: {
      mt: 2,
      px: 1,
    },
    feature: {
      mb: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 0.5,
      color: '#666',
      fontSize: '1rem',
    },
    featureText: {
      fontSize: '0.875rem',
    },
  },
  classic: {
    header: {
      textAlign: 'center',
      py: 4,
      bgcolor: 'white',
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
      color: '#1976d2',
    },
    description: {
      fontSize: '1.25rem',
      color: '#1976d2',
      mb: 2,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#1976d2',
      fontSize: '1rem',
    },
    actions: {
      mt: 3,
    },
    primaryButton: {
      m: 1,
      borderRadius: '4px',
      px: 4,
      bgcolor: '#1976d2',
    },
    secondaryButton: {
      m: 1,
      borderRadius: '4px',
      px: 4,
      borderColor: '#1976d2',
      color: '#1976d2',
    },
    subtext: {
      marginTop: 3,
      color: '#1976d2',
    },
    tiersContainer: {
      py: 6,
      px: 3,
    },
    tier: {
      p: 4,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 2,
      border: '1px solid #1976d2',
    },
    popularBadge: {
      container: {
        mb: 2,
      },
      text: {
        color: 'white',
        bgcolor: '#1976d2',
        px: 3,
        py: 1,
        borderRadius: 2,
        fontWeight: 600,
      },
    },
    tierHeader: {
      bgcolor: '#e3f2fd',
      color: '#1976d2',
      py: 3,
      px: 2,
      borderRadius: '4px 4px 0 0',
    },
    tierTitle: {
      fontWeight: 700,
      fontSize: '1.5rem',
      color: '#1976d2',
    },
    tierPrice: {
      color: '#1976d2',
      fontSize: '2rem',
      fontWeight: 700,
    },
    tierDescription: {
      mt: 2,
      fontSize: '1rem',
      color: '#1976d2',
    },
    tierButton: {
      mt: 3,
      borderRadius: '4px',
      px: 4,
      bgcolor: '#1976d2',
    },
    featuresContainer: {
      mt: 4,
      px: 2,
    },
    feature: {
      mb: 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1,
      color: '#1976d2',
    },
    featureText: {
      fontSize: '1rem',
      color: '#1976d2',
    },
  },
  modern: {
    header: {
      textAlign: 'center',
      py: 6,
      bgcolor: 'white',
    },
    title: {
      fontSize: '3rem',
      fontWeight: 800,
      mb: 4,
      color: '#000',
    },
    description: {
      fontSize: '1.5rem',
      color: '#000',
      mb: 3,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#000',
      fontSize: '1.125rem',
    },
    actions: {
      mt: 4,
    },
    primaryButton: {
      m: 1,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
      bgcolor: '#000',
    },
    secondaryButton: {
      m: 1,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
      borderColor: '#000',
      color: '#000',
    },
    subtext: {
      marginTop: 4,
      color: '#666',
      fontSize: '0.875rem',
    },
    tiersContainer: {
      py: 8,
      px: 4,
    },
    tier: {
      p: 5,
      borderRadius: 12,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 4,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    popularBadge: {
      container: {
        mb: 3,
      },
      text: {
        color: 'white',
        bgcolor: '#000',
        px: 4,
        py: 1.5,
        borderRadius: 3,
        fontWeight: 700,
        fontSize: '0.875rem',
      },
    },
    tierHeader: {
      bgcolor: '#f5f5f5',
      color: '#000',
      py: 4,
      px: 3,
      borderRadius: '12px 12px 0 0',
    },
    tierTitle: {
      fontWeight: 800,
      fontSize: '1.75rem',
      color: '#000',
    },
    tierPrice: {
      color: '#000',
      fontSize: '2.5rem',
      fontWeight: 800,
    },
    tierDescription: {
      mt: 3,
      fontSize: '1.125rem',
      color: '#000',
    },
    tierButton: {
      mt: 4,
      borderRadius: '30px',
      px: 6,
      py: 1.5,
      fontSize: '1.125rem',
      bgcolor: '#000',
    },
    featuresContainer: {
      mt: 5,
      px: 3,
    },
    feature: {
      mb: 3,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1.5,
      color: '#000',
      fontSize: '1.25rem',
    },
    featureText: {
      fontSize: '1.125rem',
      color: '#000',
    },
  },
  bootstrap: {
    header: {
      textAlign: 'center',
      py: 4,
      bgcolor: 'white',
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
      color: '#0d6efd',
    },
    description: {
      fontSize: '1.25rem',
      color: '#0d6efd',
      mb: 2,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#0d6efd',
      fontSize: '1rem',
    },
    actions: {
      mt: 3,
    },
    primaryButton: {
      m: 1,
      borderRadius: '0.375rem',
      px: 4,
      bgcolor: '#0d6efd',
    },
    secondaryButton: {
      m: 1,
      borderRadius: '0.375rem',
      px: 4,
      borderColor: '#0d6efd',
      color: '#0d6efd',
    },
    subtext: {
      marginTop: 3,
      color: '#0d6efd',
    },
    tiersContainer: {
      py: 6,
      px: 3,
    },
    tier: {
      p: 4,
      borderRadius: '0.375rem',
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 2,
      border: '1px solid #0d6efd',
    },
    popularBadge: {
      container: {
        mb: 2,
      },
      text: {
        color: 'white',
        bgcolor: '#0d6efd',
        px: 3,
        py: 1,
        borderRadius: '0.375rem',
        fontWeight: 600,
      },
    },
    tierHeader: {
      bgcolor: '#e7f3ff',
      color: '#0d6efd',
      py: 3,
      px: 2,
      borderRadius: '0.375rem 0.375rem 0 0',
    },
    tierTitle: {
      fontWeight: 700,
      fontSize: '1.5rem',
      color: '#0d6efd',
    },
    tierPrice: {
      color: '#0d6efd',
      fontSize: '2rem',
      fontWeight: 700,
    },
    tierDescription: {
      mt: 2,
      fontSize: '1rem',
      color: '#0d6efd',
    },
    tierButton: {
      mt: 3,
      borderRadius: '0.375rem',
      px: 4,
      bgcolor: '#0d6efd',
    },
    featuresContainer: {
      mt: 4,
      px: 2,
    },
    feature: {
      mb: 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1,
      color: '#0d6efd',
    },
    featureText: {
      fontSize: '1rem',
      color: '#0d6efd',
    },
  },
  grayscale: {
    header: {
      textAlign: 'center',
      py: 4,
      bgcolor: 'white',
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
      color: '#424242',
    },
    description: {
      fontSize: '1.25rem',
      color: '#424242',
      mb: 2,
    },
    description2: {
      whiteSpace: 'pre-line',
      color: '#424242',
      fontSize: '1rem',
    },
    actions: {
      mt: 3,
    },
    primaryButton: {
      m: 1,
      borderRadius: '4px',
      px: 4,
      bgcolor: '#424242',
    },
    secondaryButton: {
      m: 1,
      borderRadius: '4px',
      px: 4,
      borderColor: '#424242',
      color: '#424242',
    },
    subtext: {
      marginTop: 3,
      color: '#424242',
    },
    tiersContainer: {
      py: 6,
      px: 3,
    },
    tier: {
      p: 4,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: 'white',
      elevation: 2,
      border: '1px solid #424242',
    },
    popularBadge: {
      container: {
        mb: 2,
      },
      text: {
        color: 'white',
        bgcolor: '#424242',
        px: 3,
        py: 1,
        borderRadius: 2,
        fontWeight: 600,
      },
    },
    tierHeader: {
      bgcolor: '#f5f5f5',
      color: '#424242',
      py: 3,
      px: 2,
      borderRadius: '4px 4px 0 0',
    },
    tierTitle: {
      fontWeight: 700,
      fontSize: '1.5rem',
      color: '#424242',
    },
    tierPrice: {
      color: '#424242',
      fontSize: '2rem',
      fontWeight: 700,
    },
    tierDescription: {
      mt: 2,
      fontSize: '1rem',
      color: '#424242',
    },
    tierButton: {
      mt: 3,
      borderRadius: '4px',
      px: 4,
      bgcolor: '#424242',
    },
    featuresContainer: {
      mt: 4,
      px: 2,
    },
    feature: {
      mb: 2,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureIcon: {
      mr: 1,
      color: '#424242',
    },
    featureText: {
      fontSize: '1rem',
      color: '#424242',
    },
  },
}; 