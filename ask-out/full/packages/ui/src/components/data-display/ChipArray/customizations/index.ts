import { Theme } from '@mui/material/styles';

export interface ChipArrayCustomization {
  container: any;
  chip: any;
}

export interface ChipArrayCustomizationsType {
  common: ChipArrayCustomization;
  standard: ChipArrayCustomization;
  outlined: ChipArrayCustomization;
  filled: ChipArrayCustomization;
  elevated: ChipArrayCustomization;
  classic: ChipArrayCustomization;
  modern: ChipArrayCustomization;
  bootstrap: ChipArrayCustomization;
  grayscale: ChipArrayCustomization;
}

export const ChipArrayCustomizations: ChipArrayCustomizationsType = {
  common: {
    container: {},
    chip: {
      backgroundColor: '#e0e0e0',
      borderColor: '#e0e0e0',
      border: 'none',
      color: '#333',
    },
  },
  standard: {
    container: {},
    chip: {
      backgroundColor: '#e0e0e0',
      borderColor: '#e0e0e0',
      border: 'none',
      color: '#333',
    },
  },
  outlined: {
    container: {},
    chip: {
      backgroundColor: 'transparent',
      borderColor: '#1976d2',
      border: '1px solid #1976d2',
      color: '#1976d2',
    },
  },
  filled: {
    container: {},
    chip: {
      backgroundColor: '#1976d2',
      borderColor: '#1976d2',
      border: 'none',
      color: '#fff',
    },
  },
  elevated: {
    container: {},
    chip: {
      backgroundColor: '#fff',
      borderColor: '#e0e0e0',
      border: '1px solid #e0e0e0',
      color: '#333',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
  },
  classic: {
    container: {},
    chip: {
      backgroundColor: '#e3f2fd',
      borderColor: '#1976d2',
      border: '1px solid #1976d2',
      color: '#1976d2',
    },
  },
  modern: {
    container: {},
    chip: {
      backgroundColor: '#f5f5f5',
      borderColor: '#000',
      border: '1px solid #000',
      color: '#000',
    },
  },
  bootstrap: {
    container: {},
    chip: {
      backgroundColor: '#e7f3ff',
      borderColor: '#0d6efd',
      border: '1px solid #0d6efd',
      color: '#0d6efd',
    },
  },
  grayscale: {
    container: {},
    chip: {
      backgroundColor: '#f5f5f5',
      borderColor: '#424242',
      border: '1px solid #424242',
      color: '#424242',
    },
  },
}; 