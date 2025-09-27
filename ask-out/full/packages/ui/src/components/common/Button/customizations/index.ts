import { Theme } from '@mui/material/styles';

export interface ButtonCustomization {
  button: any;
  shadow: string;
}

export interface ButtonCustomizationsType {
  common: ButtonCustomization;
  classic: ButtonCustomization;
  modern: ButtonCustomization;
  bootstrap: ButtonCustomization;
  grayscale: ButtonCustomization;
}

export const ButtonCustomizations: ButtonCustomizationsType = {
  common: {
    button: {
      textTransform: 'none',
    },
    shadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  classic: {
    button: {
      textTransform: 'none',
      borderRadius: '4px',
    },
    shadow: '0 2px 4px rgba(25, 118, 210, 0.2)',
  },
  modern: {
    button: {
      textTransform: 'none',
      borderRadius: '8px',
      fontWeight: 500,
    },
    shadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
  },
  bootstrap: {
    button: {
      textTransform: 'none',
      borderRadius: '0.25rem',
      fontWeight: 400,
    },
    shadow: '0 2px 4px rgba(13, 110, 253, 0.2)',
  },
  grayscale: {
    button: {
      textTransform: 'none',
      borderRadius: '4px',
      fontWeight: 500,
    },
    shadow: '0 2px 4px rgba(66, 66, 66, 0.2)',
  },
}; 