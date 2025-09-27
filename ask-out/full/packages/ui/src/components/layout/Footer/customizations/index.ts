import { Theme } from '@mui/material/styles';

export interface FooterCustomization {
  background: string;
  boxShadow: string | number;
  typography?: any;
}

export interface FooterCustomizationsType {
  common: FooterCustomization;
  classic: FooterCustomization;
  transparent: FooterCustomization;
  modern: FooterCustomization;
  bootstrap: FooterCustomization;
  grayscale: FooterCustomization;
}

export const FooterCustomizations: FooterCustomizationsType = {
  common: {
    background: '#fff',
    boxShadow: 4,
    typography: {},
  },
  classic: {
    background: '#fff',
    boxShadow: 4,
    typography: {
      color: 'text.secondary',
    },
  },
  transparent: {
    background: 'transparent',
    boxShadow: 'none',
    typography: {
      color: 'text.secondary',
    },
  },
  modern: {
    background: '#fff',
    boxShadow: 'none',
    typography: {
      color: 'text.secondary',
    },
  },
  bootstrap: {
    background: '#f8f9fa',
    boxShadow: 1,
    typography: {
      color: '#6c757d',
    },
  },
  grayscale: {
    background: '#ffffff',
    boxShadow: 1,
    typography: {
      color: '#757575',
    },
  },
}; 