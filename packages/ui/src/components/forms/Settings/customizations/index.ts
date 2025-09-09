import { Theme } from '@mui/material/styles';

export interface SettingsCustomization {
  card: any;
  cardContent: any;
  title: any;
  subtitle: any;
  form: any;
  textField: any;
  formControl: any;
  select: any;
  helperText: any;
  actions: any;
  saveButton: any;
  resetButton: any;
  alert: any;
}

export interface SettingsCustomizationsType {
  common: SettingsCustomization;
  standard: SettingsCustomization;
  compact: SettingsCustomization;
  elevated: SettingsCustomization;
  minimal: SettingsCustomization;
  classic: SettingsCustomization;
  modern: SettingsCustomization;
  bootstrap: SettingsCustomization;
  grayscale: SettingsCustomization;
}

export const SettingsCustomizations: SettingsCustomizationsType = {
  common: {
    card: {
      elevation: 1,
    },
    cardContent: {
      p: 3,
    },
    title: {},
    subtitle: {},
    form: {},
    textField: {},
    formControl: {},
    select: {},
    helperText: {},
    actions: {},
    saveButton: {},
    resetButton: {},
    alert: {},
  },
  standard: {
    card: {
      elevation: 2,
      borderRadius: 8,
    },
    cardContent: {
      p: 4,
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
      color: 'text.primary',
    },
    subtitle: {
      color: 'text.secondary',
      mb: 3,
      fontSize: '1rem',
    },
    form: {
      mt: 2,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '8px',
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '8px',
      },
    },
    select: {},
    helperText: {
      fontSize: '0.875rem',
    },
    actions: {
      mt: 4,
      display: 'flex',
      gap: 2,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '25px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
    },
    resetButton: {
      borderRadius: '25px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
    },
    alert: {
      borderRadius: '8px',
    },
  },
  compact: {
    card: {
      elevation: 1,
      borderRadius: 6,
    },
    cardContent: {
      p: 2,
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: 600,
      mb: 1.5,
      color: 'text.primary',
    },
    subtitle: {
      color: 'text.secondary',
      mb: 2,
      fontSize: '0.875rem',
    },
    form: {
      mt: 1.5,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '6px',
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '6px',
      },
    },
    select: {},
    helperText: {
      fontSize: '0.75rem',
    },
    actions: {
      mt: 3,
      display: 'flex',
      gap: 1.5,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '20px',
      px: 3,
      py: 1,
      fontSize: '0.875rem',
    },
    resetButton: {
      borderRadius: '20px',
      px: 3,
      py: 1,
      fontSize: '0.875rem',
    },
    alert: {
      borderRadius: '6px',
    },
  },
  elevated: {
    card: {
      elevation: 4,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
    },
    cardContent: {
      p: 5,
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 3,
      color: 'text.primary',
    },
    subtitle: {
      color: 'text.secondary',
      mb: 4,
      fontSize: '1.125rem',
      lineHeight: 1.6,
    },
    form: {
      mt: 3,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
      },
    },
    select: {},
    helperText: {
      fontSize: '1rem',
    },
    actions: {
      mt: 5,
      display: 'flex',
      gap: 3,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '30px',
      px: 6,
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
    },
    resetButton: {
      borderRadius: '30px',
      px: 6,
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
    },
    alert: {
      borderRadius: '12px',
    },
  },
  minimal: {
    card: {
      elevation: 0,
      borderRadius: 4,
      border: '1px solid #e0e0e0',
    },
    cardContent: {
      p: 2,
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: 500,
      mb: 1,
      color: 'text.primary',
    },
    subtitle: {
      color: 'text.secondary',
      mb: 1.5,
      fontSize: '0.75rem',
    },
    form: {
      mt: 1,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
      },
    },
    select: {},
    helperText: {
      fontSize: '0.75rem',
    },
    actions: {
      mt: 2,
      display: 'flex',
      gap: 1,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '4px',
      px: 2,
      py: 0.5,
      fontSize: '0.75rem',
    },
    resetButton: {
      borderRadius: '4px',
      px: 2,
      py: 0.5,
      fontSize: '0.75rem',
    },
    alert: {
      borderRadius: '4px',
    },
  },
  classic: {
    card: {
      elevation: 2,
      borderRadius: 4,
      border: '1px solid #1976d2',
    },
    cardContent: {
      p: 4,
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
      color: '#1976d2',
    },
    subtitle: {
      color: '#1976d2',
      mb: 3,
      fontSize: '1rem',
    },
    form: {
      mt: 2,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#1976d2',
        },
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#1976d2',
        },
      },
    },
    select: {},
    helperText: {
      fontSize: '0.875rem',
      color: '#1976d2',
    },
    actions: {
      mt: 4,
      display: 'flex',
      gap: 2,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '4px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      bgcolor: '#1976d2',
    },
    resetButton: {
      borderRadius: '4px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      borderColor: '#1976d2',
      color: '#1976d2',
    },
    alert: {
      borderRadius: '4px',
    },
  },
  modern: {
    card: {
      elevation: 4,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    cardContent: {
      p: 5,
    },
    title: {
      fontSize: '2.5rem',
      fontWeight: 800,
      mb: 3,
      color: '#000',
    },
    subtitle: {
      color: '#000',
      mb: 4,
      fontSize: '1.125rem',
      lineHeight: 1.6,
    },
    form: {
      mt: 3,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#000',
        },
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#000',
        },
      },
    },
    select: {},
    helperText: {
      fontSize: '1rem',
      color: '#000',
    },
    actions: {
      mt: 5,
      display: 'flex',
      gap: 3,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '30px',
      px: 6,
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
      bgcolor: '#000',
    },
    resetButton: {
      borderRadius: '30px',
      px: 6,
      py: 2,
      fontSize: '1.125rem',
      fontWeight: 600,
      borderColor: '#000',
      color: '#000',
    },
    alert: {
      borderRadius: '12px',
    },
  },
  bootstrap: {
    card: {
      elevation: 2,
      borderRadius: '0.375rem',
      border: '1px solid #0d6efd',
    },
    cardContent: {
      p: 4,
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
      color: '#0d6efd',
    },
    subtitle: {
      color: '#0d6efd',
      mb: 3,
      fontSize: '1rem',
    },
    form: {
      mt: 2,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '0.375rem',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#0d6efd',
        },
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '0.375rem',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#0d6efd',
        },
      },
    },
    select: {},
    helperText: {
      fontSize: '0.875rem',
      color: '#0d6efd',
    },
    actions: {
      mt: 4,
      display: 'flex',
      gap: 2,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '0.375rem',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      bgcolor: '#0d6efd',
    },
    resetButton: {
      borderRadius: '0.375rem',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      borderColor: '#0d6efd',
      color: '#0d6efd',
    },
    alert: {
      borderRadius: '0.375rem',
    },
  },
  grayscale: {
    card: {
      elevation: 2,
      borderRadius: 4,
      border: '1px solid #424242',
    },
    cardContent: {
      p: 4,
    },
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 2,
      color: '#424242',
    },
    subtitle: {
      color: '#424242',
      mb: 3,
      fontSize: '1rem',
    },
    form: {
      mt: 2,
    },
    textField: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#424242',
        },
      },
    },
    formControl: {
      '& .MuiOutlinedInput-root': {
        borderRadius: '4px',
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#424242',
        },
      },
    },
    select: {},
    helperText: {
      fontSize: '0.875rem',
      color: '#424242',
    },
    actions: {
      mt: 4,
      display: 'flex',
      gap: 2,
      justifyContent: 'flex-end',
    },
    saveButton: {
      borderRadius: '4px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      bgcolor: '#424242',
    },
    resetButton: {
      borderRadius: '4px',
      px: 4,
      py: 1.5,
      fontWeight: 600,
      borderColor: '#424242',
      color: '#424242',
    },
    alert: {
      borderRadius: '4px',
    },
  },
}; 