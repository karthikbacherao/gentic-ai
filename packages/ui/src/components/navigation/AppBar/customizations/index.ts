import { Theme } from '@mui/material/styles';

export interface AppBarCustomization {
  background: string;
  boxShadow: string;
  menuButton: any;
}

export interface AppBarCustomizationsType {
  common: AppBarCustomization;
  regular: AppBarCustomization;
  transparent: AppBarCustomization;
  elevated: AppBarCustomization;
  classic: AppBarCustomization;
  modern: AppBarCustomization;
  bootstrap: AppBarCustomization;
  grayscale: AppBarCustomization;
}

export const AppBarCustomizations: AppBarCustomizationsType = {
  common: {
    background: '#fff',
    boxShadow: 'none',
    menuButton: {},
  },
  regular: {
    background: '#fff',
    boxShadow: 'none',
    menuButton: {
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
  transparent: {
    background: 'transparent',
    boxShadow: 'none',
    menuButton: {
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
  elevated: {
    background: '#fff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    menuButton: {
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
  classic: {
    background: '#1976d2',
    boxShadow: '0 2px 4px rgba(25, 118, 210, 0.2)',
    menuButton: {
      color: '#ffffff',
      borderColor: '#ffffff',
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
  modern: {
    background: '#000000',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    menuButton: {
      color: '#ffffff',
      borderColor: '#ffffff',
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
  bootstrap: {
    background: '#0d6efd',
    boxShadow: '0 2px 4px rgba(13, 110, 253, 0.2)',
    menuButton: {
      color: '#ffffff',
      borderColor: '#ffffff',
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
  grayscale: {
    background: '#424242',
    boxShadow: '0 2px 4px rgba(66, 66, 66, 0.2)',
    menuButton: {
      color: '#ffffff',
      borderColor: '#ffffff',
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
}; 