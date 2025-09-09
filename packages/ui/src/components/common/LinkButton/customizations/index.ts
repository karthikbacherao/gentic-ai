import { Theme } from '@mui/material/styles';

export interface LinkButtonCustomization {
  button: any;
  loader: {
    size: number;
    styles: any;
  };
}

export interface LinkButtonCustomizationsType {
  common: LinkButtonCustomization;
  standard: LinkButtonCustomization;
  compact: LinkButtonCustomization;
  elevated: LinkButtonCustomization;
  minimal: LinkButtonCustomization;
  classic: LinkButtonCustomization;
  modern: LinkButtonCustomization;
  bootstrap: LinkButtonCustomization;
  grayscale: LinkButtonCustomization;
}

export const LinkButtonCustomizations: LinkButtonCustomizationsType = {
  common: {
    button: {},
    loader: {
      size: 24,
      styles: {},
    },
  },
  standard: {
    button: {
      borderRadius: 8,
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
    loader: {
      size: 24,
      styles: {
        color: 'inherit',
      },
    },
  },
  compact: {
    button: {
      borderRadius: 6,
      fontWeight: 600,
      textTransform: 'none',
      fontSize: '0.875rem',
      padding: '6px 16px',
      transition: 'all 0.2s ease',
    },
    loader: {
      size: 20,
      styles: {
        color: 'inherit',
      },
    },
  },
  elevated: {
    button: {
      borderRadius: 12,
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '1rem',
      padding: '12px 24px',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
      },
    },
    loader: {
      size: 28,
      styles: {
        color: 'inherit',
      },
    },
  },
  minimal: {
    button: {
      borderRadius: 4,
      fontWeight: 400,
      textTransform: 'none',
      fontSize: '0.875rem',
      padding: '4px 12px',
      backgroundColor: 'transparent',
      '&:hover': {
        backgroundColor: 'rgba(0,0,0,0.04)',
      },
    },
    loader: {
      size: 18,
      styles: {
        color: 'inherit',
      },
    },
  },
  classic: {
    button: {
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
    loader: {
      size: 24,
      styles: {
        color: 'inherit',
      },
    },
  },
  modern: {
    button: {
      borderRadius: 12,
      fontWeight: 800,
      textTransform: 'none',
      fontSize: '1rem',
      padding: '12px 24px',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      },
    },
    loader: {
      size: 28,
      styles: {
        color: 'inherit',
      },
    },
  },
  bootstrap: {
    button: {
      borderRadius: '0.375rem',
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: '#0b5ed7',
      },
    },
    loader: {
      size: 24,
      styles: {
        color: 'inherit',
      },
    },
  },
  grayscale: {
    button: {
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: '#616161',
      },
    },
    loader: {
      size: 24,
      styles: {
        color: 'inherit',
      },
    },
  },
}; 